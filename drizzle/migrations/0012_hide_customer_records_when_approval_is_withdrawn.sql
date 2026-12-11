CREATE OR REPLACE FUNCTION public.is_active_customer()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
$$;

CREATE OR REPLACE FUNCTION public.is_suspended_customer()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'suspended')
$$;

REVOKE ALL ON FUNCTION public.is_active_customer() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_suspended_customer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_customer() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_suspended_customer() TO authenticated, service_role;

ALTER POLICY "Own accounts or admin can read" ON public.accounts
  USING (
    ((user_id = (select auth.uid())) AND (select public.is_active_customer()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

ALTER POLICY "Own transactions or admin can read" ON public.transactions
  USING (
    ((user_id = (select auth.uid())) AND (select public.is_active_customer()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

ALTER POLICY "Own card requests or admin can read" ON public.card_requests
  USING (
    ((user_id = (select auth.uid())) AND (select public.is_active_customer()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

ALTER POLICY "Owners read goals" ON public.savings_goals
  USING ((user_id = (select auth.uid())) AND (select public.is_active_customer()));

ALTER POLICY "Owners delete goals" ON public.savings_goals
  USING ((user_id = (select auth.uid())) AND (select public.is_active_customer()));

ALTER POLICY "Active owners update goals" ON public.savings_goals
  USING ((user_id = (select auth.uid())) AND (select public.is_active_customer()));

ALTER POLICY "Own support requests or admin can read" ON public.support_requests
  USING (
    ((user_id = (select auth.uid())) AND NOT (select public.is_suspended_customer()))
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );