-- Run through Lovable's migration tool. All fixtures roll back inside subtransactions.
-- Uses existing profiles, never creates or changes auth.users.
DO $$
DECLARE
  customer uuid;
  administrator uuid;
  request_id uuid := gen_random_uuid();
  other_request_id uuid := gen_random_uuid();
  customer_status text;
  visible_count integer;
BEGIN
  SELECT user_id INTO administrator FROM public.user_roles WHERE role = 'admin';
  SELECT id INTO customer FROM public.profiles
    WHERE id <> administrator ORDER BY id LIMIT 1;
  IF administrator IS NULL OR customer IS NULL THEN
    RAISE EXCEPTION 'Support regression tests require an administrator and customer profile';
  END IF;
  BEGIN
    INSERT INTO public.support_requests (id, user_id, subject, message, reply)
      VALUES (request_id, customer, 'Security test', 'Temporary support request', 'Private reply'),
             (other_request_id, administrator, 'Other owner', 'Temporary support request', 'Other private reply');
    FOREACH customer_status IN ARRAY ARRAY['active', 'suspended', 'pending', 'rejected', 'incomplete'] LOOP
      UPDATE public.profiles SET status = customer_status WHERE id = customer;
      PERFORM set_config('request.jwt.claim.sub', customer::text, true);
      PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', customer, 'role', 'authenticated')::text, true);
      SET LOCAL ROLE authenticated;
      SELECT count(*) INTO visible_count FROM public.support_requests WHERE id = request_id;
      IF visible_count <> (CASE WHEN customer_status IN ('active', 'suspended') THEN 1 ELSE 0 END) THEN
        RAISE EXCEPTION 'Unexpected support visibility for %: %', customer_status, visible_count;
      END IF;
      SELECT count(*) INTO visible_count FROM public.support_requests WHERE id = other_request_id;
      IF visible_count <> 0 THEN RAISE EXCEPTION 'Customer read another owner support request'; END IF;
      RESET ROLE;
    END LOOP;
    PERFORM set_config('request.jwt.claim.sub', administrator::text, true);
    PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', administrator, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO visible_count FROM public.support_requests WHERE id IN (request_id, other_request_id);
    IF visible_count <> 2 THEN RAISE EXCEPTION 'Administrator cannot read support requests'; END IF;
    RESET ROLE;
    RAISE SQLSTATE 'ZX001' USING MESSAGE = 'Rollback successful support tests';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    NULL;
  END;
END $$;

DO $$
DECLARE
  customer uuid;
  administrator uuid;
  sender_id uuid := gen_random_uuid();
  recipient_id uuid := gen_random_uuid();
  safe_recipient_id uuid := gen_random_uuid();
  tx_id uuid := gen_random_uuid();
  safe_tx_id uuid := gen_random_uuid();
  recipient_number text := 'TEST-' || gen_random_uuid()::text;
  safe_number text := 'TEST-' || gen_random_uuid()::text;
  rejected boolean := false;
BEGIN
  SELECT user_id INTO administrator FROM public.user_roles WHERE role = 'admin';
  SELECT id INTO customer FROM public.profiles
    WHERE id <> administrator ORDER BY id LIMIT 1;
  IF administrator IS NULL OR customer IS NULL THEN
    RAISE EXCEPTION 'Transfer regression tests require an administrator and customer profile';
  END IF;
  BEGIN
    UPDATE public.profiles SET status = 'active' WHERE id IN (customer, administrator);
    INSERT INTO public.accounts (id, user_id, account_number, balance_cents)
      VALUES (sender_id, customer, 'TEST-' || gen_random_uuid()::text, 1000),
             (recipient_id, administrator, recipient_number, 0),
             (safe_recipient_id, customer, safe_number, 0);
    INSERT INTO public.transactions (id, account_id, user_id, kind, amount_cents, counterparty)
      VALUES (tx_id, sender_id, customer, 'transfer_out', 100, recipient_number),
             (safe_tx_id, sender_id, customer, 'transfer_out', 100, safe_number);
    PERFORM set_config('request.jwt.claim.sub', administrator::text, true);
    PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', administrator, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    BEGIN
      PERFORM public.admin_review_transaction(tx_id, 'approve', NULL);
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'Another administrator must approve a transfer into your own account' THEN RAISE; END IF;
      rejected := true;
    END;
    IF NOT rejected THEN RAISE EXCEPTION 'Administrator approved a transfer paying themselves'; END IF;
    RESET ROLE;
    IF (SELECT balance_cents FROM public.accounts WHERE id = sender_id) <> 1000
      OR (SELECT balance_cents FROM public.accounts WHERE id = recipient_id) <> 0
      OR (SELECT status FROM public.transactions WHERE id = tx_id) <> 'pending'
      OR EXISTS (SELECT 1 FROM public.transactions WHERE account_id = recipient_id) THEN
      RAISE EXCEPTION 'Refused approval changed balances or transaction history';
    END IF;
    SET LOCAL ROLE authenticated;
    PERFORM public.admin_review_transaction(safe_tx_id, 'approve', NULL);
    PERFORM public.admin_review_transaction(tx_id, 'reject', 'Security test rejection');
    RESET ROLE;
    IF (SELECT balance_cents FROM public.accounts WHERE id = sender_id) <> 900
      OR (SELECT balance_cents FROM public.accounts WHERE id = safe_recipient_id) <> 100
      OR (SELECT status FROM public.transactions WHERE id = safe_tx_id) <> 'completed'
      OR (SELECT status FROM public.transactions WHERE id = tx_id) <> 'rejected'
      OR (SELECT count(*) FROM public.transactions WHERE account_id = safe_recipient_id AND kind = 'transfer_in') <> 1 THEN
      RAISE EXCEPTION 'Independent transfer approval or rejection stopped working';
    END IF;
    RAISE SQLSTATE 'ZX001' USING MESSAGE = 'Rollback successful transfer tests';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    NULL;
  END;
END $$;