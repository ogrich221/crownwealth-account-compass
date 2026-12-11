CREATE OR REPLACE FUNCTION public.can_view_banking()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status in ('active','suspended'))
$$;
REVOKE ALL ON FUNCTION public.can_view_banking() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_banking() TO authenticated, service_role;

ALTER POLICY "Own accounts or admin can read" ON public.accounts
  USING (
    ((user_id = (select auth.uid())) AND (select public.can_view_banking()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );
ALTER POLICY "Own transactions or admin can read" ON public.transactions
  USING (
    ((user_id = (select auth.uid())) AND (select public.can_view_banking()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );
ALTER POLICY "Own card requests or admin can read" ON public.card_requests
  USING (
    ((user_id = (select auth.uid())) AND (select public.can_view_banking()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );
ALTER POLICY "Owners read goals" ON public.savings_goals
  USING ((user_id = (select auth.uid())) AND (select public.can_view_banking()));
ALTER POLICY "Own support requests or admin can read" ON public.support_requests
  USING (
    (user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );
DROP FUNCTION public.is_suspended_customer();

CREATE OR REPLACE FUNCTION public.guard_suspended_account_credit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
begin
  if new.balance_cents > old.balance_cents
     and exists (select 1 from public.profiles p where p.id = new.user_id and p.status = 'suspended') then
    raise exception 'This account cannot receive money right now';
  end if;
  return new;
end $$;
REVOKE ALL ON FUNCTION public.guard_suspended_account_credit() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER guard_suspended_account_credit
  BEFORE UPDATE OF balance_cents ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.guard_suspended_account_credit();