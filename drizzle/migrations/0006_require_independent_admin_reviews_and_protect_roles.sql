create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is not null and auth.uid() = _user_id then
      exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
    else false
  end
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.admin_set_customer_status(_user_id uuid, _status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare uid uuid := auth.uid(); num text;
begin
  if uid is null or not public.has_role(uid, 'admin') then raise exception 'Administrators only'; end if;
  if _status not in ('pending','active','rejected','suspended') then raise exception 'Unknown status'; end if;
  if _user_id = uid and _status = 'active' then
    raise exception 'Another administrator must approve your own application';
  end if;
  update public.profiles set status = _status where id = _user_id;
  if not found then raise exception 'Customer not found'; end if;
  if _status = 'active' and not exists (select 1 from public.accounts where user_id = _user_id) then
    loop
      num := 'CW' || lpad((floor(random() * 10000000000))::bigint::text, 10, '0');
      exit when not exists (select 1 from public.accounts where account_number = num);
    end loop;
    insert into public.accounts (user_id, account_number) values (_user_id, num);
  end if;
end $$;
revoke execute on function public.admin_set_customer_status(uuid, text) from public, anon;
grant execute on function public.admin_set_customer_status(uuid, text) to authenticated;

create or replace function public.guard_independent_customer_activation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() = new.id and new.status = 'active' and old.status is distinct from 'active' then
    raise exception 'Another administrator must approve your own application';
  end if;
  return new;
end $$;
create trigger guard_independent_customer_activation
before update on public.profiles
for each row execute function public.guard_independent_customer_activation();

drop policy "Admins decide card requests" on public.card_requests;
create policy "Admins decide other customers card requests"
on public.card_requests for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check (
  (select public.has_role((select auth.uid()), 'admin'))
  and (status <> 'approved' or user_id <> (select auth.uid()))
);

create or replace function public.guard_admin_own_pricing_limit()
returns trigger
language plpgsql
set search_path = public
as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not public.has_role(uid, 'admin') then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then
    if exists (select 1 from public.accounts where user_id = uid and account_type = old.name) then
      raise exception 'Another administrator must remove the pricing plan for your own account';
    end if;
    return old;
  end if;
  if exists (select 1 from public.accounts where user_id = uid and account_type = old.name)
    and (new.name is distinct from old.name or new.per_transaction_limit_cents > old.per_transaction_limit_cents) then
    raise exception 'Another administrator must raise the transaction limit for your own account';
  end if;
  return new;
end $$;
create trigger guard_admin_own_pricing_limit
before update or delete on public.pricing_plans
for each row execute function public.guard_admin_own_pricing_limit();

create or replace function public.guard_admin_own_account_limit()
returns trigger
language plpgsql
set search_path = public
as $$
declare uid uuid := auth.uid(); old_limit bigint; new_limit bigint;
begin
  if uid is not null and new.user_id = uid and public.has_role(uid, 'admin')
    and new.account_type is distinct from old.account_type then
    select coalesce((select per_transaction_limit_cents from public.pricing_plans where name = old.account_type), 500000) into old_limit;
    select coalesce((select per_transaction_limit_cents from public.pricing_plans where name = new.account_type), 500000) into new_limit;
    if new_limit > old_limit then
      raise exception 'Another administrator must raise the transaction limit for your own account';
    end if;
  end if;
  return new;
end $$;
create trigger guard_admin_own_account_limit
before update on public.accounts
for each row execute function public.guard_admin_own_account_limit();