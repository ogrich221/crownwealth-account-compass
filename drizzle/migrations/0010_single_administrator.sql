create unique index user_roles_single_admin on public.user_roles (role) where role = 'admin';
drop policy "Admins can grant roles" on public.user_roles;
drop policy "Admins can remove roles" on public.user_roles;
revoke insert, update, delete on public.user_roles from authenticated;
comment on table public.user_roles is 'Single administrator: at most one admin row, assigned from the backend only.';