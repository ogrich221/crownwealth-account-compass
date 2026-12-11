ALTER TABLE public.transactions ADD COLUMN wire_details jsonb;
GRANT SELECT (wire_details) ON public.transactions TO authenticated;

ALTER TABLE public.transactions DROP CONSTRAINT transactions_kind_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_kind_check
  CHECK (kind = ANY (ARRAY['deposit','withdrawal','transfer_out','transfer_in','wire_out']));
ALTER TABLE public.transactions ADD CONSTRAINT transactions_wire_needs_bank_address
  CHECK (kind <> 'wire_out' OR (wire_details IS NOT NULL AND length(trim(coalesce(wire_details->>'bank_address', ''))) >= 10));

CREATE OR REPLACE FUNCTION public._held_cents(_account uuid)
 RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select coalesce(sum(amount_cents), 0)::bigint from public.transactions
  where account_id = _account and kind in ('withdrawal','transfer_out','wire_out') and status in ('pending','flagged')
$function$;

CREATE OR REPLACE FUNCTION public.request_wire_transfer(
  _amount_cents bigint, _description text, _pin text,
  _recipient_name text, _bank_name text, _bank_address text, _swift text, _account text, _country text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  acct public.accounts; lim bigint; pin_err text; tx uuid;
  descr text := left(coalesce(_description, ''), 140);
  r_name text := trim(coalesce(_recipient_name, ''));
  b_name text := trim(coalesce(_bank_name, ''));
  b_addr text := trim(coalesce(_bank_address, ''));
  swift text := upper(regexp_replace(coalesce(_swift, ''), '\s', '', 'g'));
  acc text := upper(regexp_replace(coalesce(_account, ''), '\s', '', 'g'));
  ctry text := trim(coalesce(_country, ''));
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if public.has_role(uid, 'admin') then
    raise exception 'Administrator accounts cannot submit customer transactions';
  end if;
  if not exists (select 1 from public.profiles where id = uid and status = 'active') then
    raise exception 'Your account is not active'; end if;
  if _amount_cents is null or _amount_cents <= 0 then raise exception 'Enter an amount greater than zero'; end if;
  if length(b_addr) < 10 or length(b_addr) > 200 then raise exception 'Enter the recipient bank''s full address'; end if;
  if length(r_name) < 3 or length(r_name) > 100 then raise exception 'Enter the recipient''s full name'; end if;
  if length(b_name) < 2 or length(b_name) > 100 then raise exception 'Enter the recipient bank''s name'; end if;
  if swift !~ '^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$' then raise exception 'Enter a valid SWIFT/BIC code'; end if;
  if acc !~ '^[A-Z0-9]{5,34}$' then raise exception 'Enter a valid account number or IBAN'; end if;
  if length(ctry) < 2 or length(ctry) > 60 then raise exception 'Enter the recipient bank''s country'; end if;
  pin_err := public._check_pin(uid, _pin);
  if pin_err is not null then return jsonb_build_object('ok', false, 'error', pin_err); end if;
  select * into acct from public.accounts where user_id = uid order by created_at limit 1 for update;
  if not found or acct.status <> 'active' then raise exception 'Your account is not available'; end if;
  select coalesce((select per_transaction_limit_cents from public.pricing_plans where name = acct.account_type), 500000) into lim;
  if _amount_cents > lim then raise exception 'Amount is above your per-transaction limit'; end if;
  if acct.balance_cents - public._held_cents(acct.id) < _amount_cents then
    raise exception 'Not enough available balance'; end if;

  insert into public.transactions (account_id, user_id, kind, amount_cents, status, description, counterparty, wire_details)
    values (acct.id, uid, 'wire_out', _amount_cents, 'pending', descr, left(r_name || ' · ' || b_name, 200),
      jsonb_build_object('recipient_name', r_name, 'bank_name', b_name, 'bank_address', b_addr,
                         'swift', swift, 'account', acc, 'country', ctry))
    returning id into tx;
  return jsonb_build_object('ok', true, 'id', tx, 'status', 'pending');
end $function$;
REVOKE ALL ON FUNCTION public.request_wire_transfer(bigint, text, text, text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_wire_transfer(bigint, text, text, text, text, text, text, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_review_transaction(_id uuid, _action text, _note text DEFAULT NULL::text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); t public.transactions; acct public.accounts; dest public.accounts;
begin
  if uid is null or not public.has_role(uid, 'admin') then raise exception 'Administrators only'; end if;
  if _action not in ('approve','reject','flag') then raise exception 'Unknown action'; end if;
  select * into t from public.transactions where id = _id for update;
  if not found then raise exception 'Transaction not found'; end if;
  if t.status not in ('pending','flagged') then raise exception 'This transaction was already reviewed'; end if;
  if _action = 'approve' and t.user_id = uid then
    raise exception 'Another administrator must approve your own transaction';
  end if;
  if _action = 'flag' then
    update public.transactions set status = 'flagged', admin_note = _note where id = _id;
    return;
  end if;
  if _action = 'approve' then
    select * into acct from public.accounts where id = t.account_id for update;
    if t.kind = 'deposit' then
      update public.accounts set balance_cents = balance_cents + t.amount_cents where id = acct.id;
    elsif t.kind in ('withdrawal', 'wire_out') then
      if acct.balance_cents < t.amount_cents then raise exception 'Balance is too low to approve'; end if;
      update public.accounts set balance_cents = balance_cents - t.amount_cents where id = acct.id;
    elsif t.kind = 'transfer_out' then
      if acct.balance_cents < t.amount_cents then raise exception 'Balance is too low to approve'; end if;
      select * into dest from public.accounts where account_number = t.counterparty for update;
      if not found then raise exception 'Recipient account not found'; end if;
      update public.accounts set balance_cents = balance_cents - t.amount_cents where id = acct.id;
      update public.accounts set balance_cents = balance_cents + t.amount_cents where id = dest.id;
      insert into public.transactions (account_id, user_id, kind, amount_cents, status, description, counterparty, reviewed_by, reviewed_at)
        values (dest.id, dest.user_id, 'transfer_in', t.amount_cents, 'completed', t.description, acct.account_number, uid, now());
    end if;
  end if;
  update public.transactions
    set status = case when _action = 'approve' then 'completed' else 'rejected' end,
        admin_note = _note, reviewed_by = uid, reviewed_at = now()
    where id = _id;
end $function$;