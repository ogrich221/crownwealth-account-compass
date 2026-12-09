drop policy "Anyone can read" on public.site_stats;
revoke select on public.site_stats from anon;
create policy "Signed-in users can read statistics"
on public.site_stats for select to authenticated
using ((select auth.uid()) is not null);