drop policy "Signed-in users can read statistics" on public.site_stats;
create policy "Administrators can read statistics"
on public.site_stats for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));