ALTER POLICY "Own support requests or admin can read" ON public.support_requests
  USING (
    ((user_id = (select auth.uid())) AND (select public.can_view_banking()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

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
      if dest.user_id = uid then
        raise exception 'Another administrator must approve a transfer into your own account';
      end if;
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