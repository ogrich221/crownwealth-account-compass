-- 1. Remove the broad table-wide access and re-grant exactly what each table needs.
revoke all on all tables in schema public from anon, authenticated;

grant select, insert, delete on public.user_roles to authenticated;
grant select on public.audit_logs to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, country, date_of_birth, address, id_type) on public.profiles to authenticated;
grant select on public.accounts to authenticated;
grant update (status, account_type) on public.accounts to authenticated;
grant select on public.transactions to authenticated;
grant select, insert, update, delete on public.savings_goals to authenticated;
grant select, insert on public.card_requests to authenticated;
grant update (status) on public.card_requests to authenticated;
grant select, insert on public.support_requests to authenticated;
grant update (status, reply) on public.support_requests to authenticated;
grant select on public.pricing_plans, public.card_designs, public.articles, public.faqs, public.features, public.bill_categories, public.site_content to anon, authenticated;
grant select on public.site_stats to authenticated;
grant insert, update, delete on public.pricing_plans, public.card_designs, public.articles, public.faqs, public.features, public.bill_categories, public.site_stats, public.site_content to authenticated;

-- 2. Savings goals: only approved customers may add or change goals.
drop policy "Owners add goals" on public.savings_goals;
drop policy "Owners update goals" on public.savings_goals;
create policy "Active owners add goals" on public.savings_goals for insert to authenticated
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active'));
create policy "Active owners update goals" on public.savings_goals for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active'));

-- 3. An administrator cannot unfreeze their own account.
create or replace function public.guard_admin_own_account_limit()
returns trigger language plpgsql set search_path = public as $$
declare uid uuid := auth.uid(); old_limit bigint; new_limit bigint;
begin
  if uid is not null and new.user_id = uid then
    if new.status = 'active' and old.status is distinct from 'active' then
      raise exception 'Another administrator must reactivate your own account';
    end if;
    if new.account_type is distinct from old.account_type then
      select coalesce((select per_transaction_limit_cents from public.pricing_plans where name = old.account_type), 500000) into old_limit;
      select coalesce((select per_transaction_limit_cents from public.pricing_plans where name = new.account_type), 500000) into new_limit;
      if new_limit > old_limit then
        raise exception 'Another administrator must raise the transaction limit for your own account';
      end if;
    end if;
  end if;
  return new;
end $$;

-- 4. The administrator role only goes to a verified email that matches the profile.
create or replace function public.guard_verified_admin_grant()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'admin' and not exists (
    select 1 from auth.users u
    join public.profiles p on p.id = u.id
    where u.id = new.user_id
      and u.email_confirmed_at is not null
      and lower(p.email) = lower(u.email)
  ) then
    raise exception 'This person must verify their email address before becoming an administrator';
  end if;
  return new;
end $$;
revoke execute on function public.guard_verified_admin_grant() from public, anon, authenticated;
create trigger guard_verified_admin_grant before insert on public.user_roles
for each row execute function public.guard_verified_admin_grant();