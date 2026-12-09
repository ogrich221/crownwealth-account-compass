create extension if not exists pgcrypto with schema extensions;

-- ROLES
create type public.app_role as enum ('admin', 'moderator', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Own roles or admin can read roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can grant roles" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove roles" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- AUDIT LOG
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "Admins can read audit logs" on public.audit_logs for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.log_admin_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  det jsonb;
  rid text;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, n.value), '{}'::jsonb) into det
      from jsonb_each(to_jsonb(new)) n
      where n.value is distinct from (to_jsonb(old) -> n.key) and n.key <> 'body';
    if det = '{}'::jsonb then return new; end if;
    rid := to_jsonb(new) ->> 'id';
  elsif tg_op = 'INSERT' then
    det := to_jsonb(new) - 'body'; rid := to_jsonb(new) ->> 'id';
  else
    det := to_jsonb(old) - 'body'; rid := to_jsonb(old) ->> 'id';
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
    values (uid, lower(tg_op), tg_table_name, rid, det);
  return coalesce(new, old);
end $$;
revoke execute on function public.log_admin_change() from public, anon, authenticated;

create trigger audit_user_roles after insert or delete on public.user_roles
  for each row execute function public.log_admin_change();

-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  country text,
  date_of_birth date,
  address text,
  id_type text,
  has_pin boolean not null default false,
  status text not null default 'incomplete' check (status in ('incomplete','pending','active','rejected','suspended')),
  created_at timestamptz not null default now()
);
create index profiles_status_idx on public.profiles (status);
grant select on public.profiles to authenticated;
grant update (full_name, phone, country, date_of_birth, address, id_type) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Own profile or admin can read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Own profile or admin can update" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create trigger audit_profiles after update on public.profiles
  for each row execute function public.log_admin_change();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, country)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'country'
  ) on conflict (id) do nothing;
  return new;
exception when others then
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- PIN (hash only, unreadable by app users)
create table public.user_pins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  pin_hash text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
grant all on public.user_pins to service_role;
alter table public.user_pins enable row level security;

create or replace function public.set_pin(_pin text, _current_pin text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid(); existing public.user_pins;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if _pin is null or _pin !~ '^[0-9]{4,6}$' then raise exception 'PIN must be 4 to 6 digits'; end if;
  select * into existing from public.user_pins where user_id = uid;
  if found then
    if existing.locked_until is not null and existing.locked_until > now() then
      return jsonb_build_object('ok', false, 'error', 'PIN is locked. Try again in 15 minutes.');
    end if;
    if _current_pin is null or existing.pin_hash <> crypt(_current_pin, existing.pin_hash) then
      update public.user_pins set failed_attempts = failed_attempts + 1,
        locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
        where user_id = uid;
      return jsonb_build_object('ok', false, 'error', 'Current PIN is incorrect');
    end if;
    update public.user_pins set pin_hash = crypt(_pin, gen_salt('bf', 10)), failed_attempts = 0, locked_until = null, updated_at = now() where user_id = uid;
  else
    insert into public.user_pins (user_id, pin_hash) values (uid, crypt(_pin, gen_salt('bf', 10)));
  end if;
  update public.profiles set has_pin = true where id = uid;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.set_pin(text, text) from public, anon;
grant execute on function public.set_pin(text, text) to authenticated;

-- returns null when the PIN is right, otherwise the reason
create or replace function public._check_pin(_uid uuid, _pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare p public.user_pins;
begin
  select * into p from public.user_pins where user_id = _uid for update;
  if not found then return 'Set a transaction PIN first'; end if;
  if p.locked_until is not null and p.locked_until > now() then
    return 'PIN is locked. Try again in 15 minutes.';
  end if;
  if _pin is not null and p.pin_hash = crypt(_pin, p.pin_hash) then
    update public.user_pins set failed_attempts = 0, locked_until = null where user_id = _uid;
    return null;
  end if;
  update public.user_pins set failed_attempts = failed_attempts + 1,
    locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
    where user_id = _uid;
  return 'Incorrect PIN';
end $$;
revoke execute on function public._check_pin(uuid, text) from public, anon, authenticated;

create or replace function public.submit_application()
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  select * into p from public.profiles where id = uid;
  if not found then raise exception 'Profile not found'; end if;
  if p.status <> 'incomplete' then return; end if;
  if coalesce(p.full_name,'') = '' or coalesce(p.phone,'') = '' or coalesce(p.country,'') = '' then
    raise exception 'Complete your profile first'; end if;
  if not p.has_pin then raise exception 'Create your PIN first'; end if;
  if p.date_of_birth is null or coalesce(p.address,'') = '' or coalesce(p.id_type,'') = '' then
    raise exception 'Complete identity details first'; end if;
  update public.profiles set status = 'pending' where id = uid;
end $$;
revoke execute on function public.submit_application() from public, anon;
grant execute on function public.submit_application() to authenticated;

-- PRICING PLANS (also account types)
create table public.pricing_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  monthly_fee_cents int not null default 0,
  transfer_fee text not null default '',
  card_fee text not null default '',
  benefits text[] not null default '{}',
  limits text not null default '',
  eligibility text not null default '',
  per_transaction_limit_cents bigint not null default 500000,
  highlighted boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ACCOUNTS
create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_number text not null unique,
  account_type text not null default 'Everyday Account',
  balance_cents bigint not null default 0 check (balance_cents >= 0),
  currency text not null default 'USD',
  status text not null default 'active' check (status in ('active','frozen')),
  created_at timestamptz not null default now()
);
create index accounts_user_idx on public.accounts (user_id);
grant select on public.accounts to authenticated;
grant update (status, account_type) on public.accounts to authenticated;
grant all on public.accounts to service_role;
alter table public.accounts enable row level security;
create policy "Own accounts or admin can read" on public.accounts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update account settings" on public.accounts for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger audit_accounts after update on public.accounts
  for each row execute function public.log_admin_change();

-- TRANSACTIONS
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('deposit','withdrawal','transfer_out','transfer_in')),
  amount_cents bigint not null check (amount_cents > 0),
  status text not null default 'pending' check (status in ('pending','completed','rejected','flagged')),
  description text not null default '',
  counterparty text,
  admin_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index transactions_user_idx on public.transactions (user_id, created_at desc);
create index transactions_account_idx on public.transactions (account_id);
create index transactions_status_idx on public.transactions (status, created_at desc);
grant select on public.transactions to authenticated;
grant all on public.transactions to service_role;
alter table public.transactions enable row level security;
create policy "Own transactions or admin can read" on public.transactions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create trigger audit_transactions after update on public.transactions
  for each row execute function public.log_admin_change();

create or replace function public._held_cents(_account uuid)
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount_cents), 0)::bigint from public.transactions
  where account_id = _account and kind in ('withdrawal','transfer_out') and status in ('pending','flagged')
$$;
revoke execute on function public._held_cents(uuid) from public, anon, authenticated;

create or replace function public.request_transaction(_kind text, _amount_cents bigint, _description text, _counterparty text, _pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  acct public.accounts; dest public.accounts;
  lim bigint; pin_err text; tx uuid; descr text := left(coalesce(_description, ''), 140);
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if not exists (select 1 from public.profiles where id = uid and status = 'active') then
    raise exception 'Your account is not active'; end if;
  if _kind not in ('deposit','withdrawal','transfer') then raise exception 'Unknown transaction type'; end if;
  if _amount_cents is null or _amount_cents <= 0 then raise exception 'Enter an amount greater than zero'; end if;
  pin_err := public._check_pin(uid, _pin);
  if pin_err is not null then return jsonb_build_object('ok', false, 'error', pin_err); end if;
  select * into acct from public.accounts where user_id = uid order by created_at limit 1 for update;
  if not found or acct.status <> 'active' then raise exception 'Your account is not available'; end if;
  select coalesce((select per_transaction_limit_cents from public.pricing_plans where name = acct.account_type), 500000) into lim;
  if _amount_cents > lim then raise exception 'Amount is above your per-transaction limit'; end if;

  if _kind = 'deposit' then
    insert into public.transactions (account_id, user_id, kind, amount_cents, status, description)
      values (acct.id, uid, 'deposit', _amount_cents, 'pending', descr) returning id into tx;
    return jsonb_build_object('ok', true, 'id', tx, 'status', 'pending');
  end if;

  if acct.balance_cents - public._held_cents(acct.id) < _amount_cents then
    raise exception 'Not enough available balance'; end if;

  if _kind = 'withdrawal' then
    insert into public.transactions (account_id, user_id, kind, amount_cents, status, description, counterparty)
      values (acct.id, uid, 'withdrawal', _amount_cents, 'pending', descr, left(_counterparty, 80)) returning id into tx;
    return jsonb_build_object('ok', true, 'id', tx, 'status', 'pending');
  end if;

  select * into dest from public.accounts where account_number = upper(trim(coalesce(_counterparty, '')));
  if not found or dest.status <> 'active' then raise exception 'Recipient account not found'; end if;
  if dest.id = acct.id then raise exception 'You cannot transfer to the same account'; end if;

  if _amount_cents >= 100000 then
    insert into public.transactions (account_id, user_id, kind, amount_cents, status, description, counterparty)
      values (acct.id, uid, 'transfer_out', _amount_cents, 'flagged', descr, dest.account_number) returning id into tx;
    return jsonb_build_object('ok', true, 'id', tx, 'status', 'flagged');
  end if;

  update public.accounts set balance_cents = balance_cents - _amount_cents where id = acct.id;
  update public.accounts set balance_cents = balance_cents + _amount_cents where id = dest.id;
  insert into public.transactions (account_id, user_id, kind, amount_cents, status, description, counterparty)
    values (acct.id, uid, 'transfer_out', _amount_cents, 'completed', descr, dest.account_number) returning id into tx;
  insert into public.transactions (account_id, user_id, kind, amount_cents, status, description, counterparty)
    values (dest.id, dest.user_id, 'transfer_in', _amount_cents, 'completed', descr, acct.account_number);
  return jsonb_build_object('ok', true, 'id', tx, 'status', 'completed');
end $$;
revoke execute on function public.request_transaction(text, bigint, text, text, text) from public, anon;
grant execute on function public.request_transaction(text, bigint, text, text, text) to authenticated;

create or replace function public.admin_review_transaction(_id uuid, _action text, _note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t public.transactions; acct public.accounts; dest public.accounts;
begin
  if uid is null or not public.has_role(uid, 'admin') then raise exception 'Administrators only'; end if;
  if _action not in ('approve','reject','flag') then raise exception 'Unknown action'; end if;
  select * into t from public.transactions where id = _id for update;
  if not found then raise exception 'Transaction not found'; end if;
  if t.status not in ('pending','flagged') then raise exception 'This transaction was already reviewed'; end if;
  if _action = 'flag' then
    update public.transactions set status = 'flagged', admin_note = _note where id = _id;
    return;
  end if;
  if _action = 'approve' then
    select * into acct from public.accounts where id = t.account_id for update;
    if t.kind = 'deposit' then
      update public.accounts set balance_cents = balance_cents + t.amount_cents where id = acct.id;
    elsif t.kind = 'withdrawal' then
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
end $$;
revoke execute on function public.admin_review_transaction(uuid, text, text) from public, anon;
grant execute on function public.admin_review_transaction(uuid, text, text) to authenticated;

create or replace function public.admin_set_customer_status(_user_id uuid, _status text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); num text;
begin
  if uid is null or not public.has_role(uid, 'admin') then raise exception 'Administrators only'; end if;
  if _status not in ('pending','active','rejected','suspended') then raise exception 'Unknown status'; end if;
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

-- SAVINGS GOALS
create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  target_cents bigint not null check (target_cents > 0),
  saved_cents bigint not null default 0 check (saved_cents >= 0),
  created_at timestamptz not null default now()
);
create index savings_goals_user_idx on public.savings_goals (user_id, created_at desc);
grant select, insert, update, delete on public.savings_goals to authenticated;
grant all on public.savings_goals to service_role;
alter table public.savings_goals enable row level security;
create policy "Owners read goals" on public.savings_goals for select to authenticated using (user_id = (select auth.uid()));
create policy "Owners add goals" on public.savings_goals for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Owners update goals" on public.savings_goals for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Owners delete goals" on public.savings_goals for delete to authenticated using (user_id = (select auth.uid()));

-- CARD DESIGNS + REQUESTS
create table public.card_designs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  style text not null default 'classic',
  tagline text not null default '',
  features text[] not null default '{}',
  enabled boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.card_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  design text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index card_requests_user_idx on public.card_requests (user_id, created_at desc);
grant select, insert on public.card_requests to authenticated;
grant update (status) on public.card_requests to authenticated;
grant all on public.card_requests to service_role;
alter table public.card_requests enable row level security;
create policy "Own card requests or admin can read" on public.card_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Active customers request cards" on public.card_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active'));
create policy "Admins decide card requests" on public.card_requests for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger audit_card_requests after update on public.card_requests
  for each row execute function public.log_admin_change();

-- SUPPORT
create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','answered','closed')),
  reply text,
  created_at timestamptz not null default now()
);
create index support_requests_user_idx on public.support_requests (user_id, created_at desc);
grant select, insert on public.support_requests to authenticated;
grant update (status, reply) on public.support_requests to authenticated;
grant all on public.support_requests to service_role;
alter table public.support_requests enable row level security;
create policy "Own support requests or admin can read" on public.support_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Customers open support requests" on public.support_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open' and reply is null);
create policy "Admins answer support requests" on public.support_requests for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create trigger audit_support_requests after update on public.support_requests
  for each row execute function public.log_admin_change();

-- WEBSITE CONTENT
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '',
  excerpt text not null default '',
  body text not null default '',
  image_url text,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.features (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  icon text not null default 'sparkles',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.bill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text not null default 'receipt',
  field_label text not null default 'Account or reference number',
  enabled boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.site_stats (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text,
  note text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.site_content (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value text not null default '',
  created_at timestamptz not null default now()
);

grant select on public.pricing_plans, public.card_designs, public.articles, public.faqs, public.features, public.bill_categories, public.site_stats, public.site_content to anon, authenticated;
grant insert, update, delete on public.pricing_plans, public.card_designs, public.articles, public.faqs, public.features, public.bill_categories, public.site_stats, public.site_content to authenticated;
grant all on public.pricing_plans, public.card_designs, public.articles, public.faqs, public.features, public.bill_categories, public.site_stats, public.site_content to service_role;

do $$
declare t text;
begin
  foreach t in array array['pricing_plans','card_designs','articles','faqs','features','bill_categories','site_stats','site_content'] loop
    execute format('alter table public.%I enable row level security', t);
    if t = 'articles' then
      execute 'create policy "Visitors read published articles" on public.articles for select to anon using (published)';
      execute 'create policy "Signed-in read published, admins all" on public.articles for select to authenticated using (published or (select public.has_role((select auth.uid()), ''admin'')))';
    else
      execute format('create policy "Anyone can read" on public.%I for select to anon, authenticated using (true)', t);
    end if;
    execute format('create policy "Admins insert" on public.%I for insert to authenticated with check ((select public.has_role((select auth.uid()), ''admin'')))', t);
    execute format('create policy "Admins update" on public.%I for update to authenticated using ((select public.has_role((select auth.uid()), ''admin''))) with check ((select public.has_role((select auth.uid()), ''admin'')))', t);
    execute format('create policy "Admins delete" on public.%I for delete to authenticated using ((select public.has_role((select auth.uid()), ''admin'')))', t);
    execute format('create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.log_admin_change()', t, t);
  end loop;
end $$;

-- generic admin content editor
create or replace function public.admin_list_content(_table text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _table not in ('pricing_plans','card_designs','articles','faqs','features','bill_categories','site_stats','site_content') then
    raise exception 'Unknown content type'; end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(t) order by %s), ''[]''::jsonb) from public.%I t',
    case when _table in ('articles','site_content') then 't.created_at desc' else 't.sort, t.created_at' end, _table) into res;
  return res;
end $$;
revoke execute on function public.admin_list_content(text) from public, anon;
grant execute on function public.admin_list_content(text) to authenticated;

create or replace function public.admin_save_content(_table text, _id uuid, _data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare cols text;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _table not in ('pricing_plans','card_designs','articles','faqs','features','bill_categories','site_stats','site_content') then
    raise exception 'Unknown content type'; end if;
  if _id is null then
    execute format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1)', _table, _table)
      using (_data - 'id' - 'created_at') || jsonb_build_object('id', gen_random_uuid(), 'created_at', now());
  else
    select string_agg(quote_ident(c.column_name), ', ') into cols from information_schema.columns c
      where c.table_schema = 'public' and c.table_name = _table
        and c.column_name not in ('id','created_at') and _data ? c.column_name;
    if cols is null then return; end if;
    execute format('update public.%I t set (%s) = (select %s from jsonb_populate_record(t, $1)) where t.id = $2', _table, cols, cols)
      using _data, _id;
  end if;
end $$;
revoke execute on function public.admin_save_content(text, uuid, jsonb) from public, anon;
grant execute on function public.admin_save_content(text, uuid, jsonb) to authenticated;

create or replace function public.admin_delete_content(_table text, _id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _table not in ('pricing_plans','card_designs','articles','faqs','features','bill_categories','site_stats','site_content') then
    raise exception 'Unknown content type'; end if;
  execute format('delete from public.%I where id = $1', _table) using _id;
end $$;
revoke execute on function public.admin_delete_content(text, uuid) from public, anon;
grant execute on function public.admin_delete_content(text, uuid) to authenticated;

-- SEED CONTENT
insert into public.site_content (key, value) values
  ('hero_headline', 'Banking That Moves As Fast As You Do.'),
  ('hero_description', 'Smart, secure, and beautifully simple banking designed around your everyday life. Experience complete financial freedom with Crownwealth Bank.'),
  ('promo_banner', '');

insert into public.site_stats (label, value, note, sort) values
  ('Customers', null, 'Figure to be confirmed by Crownwealth Bank', 1),
  ('Customer satisfaction', null, 'Figure to be confirmed by Crownwealth Bank', 2),
  ('Supported countries', null, 'Figure to be confirmed by Crownwealth Bank', 3),
  ('Account protection', null, 'Protection details to be confirmed by Crownwealth Bank', 4);

insert into public.pricing_plans (name, monthly_fee_cents, transfer_fee, card_fee, benefits, limits, eligibility, per_transaction_limit_cents, highlighted, sort) values
  ('Everyday Account', 0, 'Free between Crownwealth accounts', 'Free virtual Classic card',
    array['No hidden account fees','Spending notifications','Savings goals','Online and mobile banking'],
    'Up to $2,500 per transaction', 'Adults with verified identity', 250000, false, 1),
  ('Premium Account', 900, 'Free between Crownwealth accounts', 'Premium card included',
    array['Everything in Everyday','Priority customer support','Higher limits','Premium card design'],
    'Up to $10,000 per transaction', 'Verified identity and approved application', 1000000, true, 2),
  ('Elite Account', 2500, 'Free between Crownwealth accounts', 'Black or Elite card included',
    array['Everything in Premium','Dedicated relationship manager','Highest limits','Elite card designs'],
    'Up to $50,000 per transaction', 'By application and approval', 5000000, false, 3);

insert into public.card_designs (name, style, tagline, features, sort) values
  ('Crownwealth Classic Card', 'classic', 'Everyday spending, beautifully simple.', array['Virtual card on approval','Spending notifications','Freeze from your dashboard'], 1),
  ('Crownwealth Premium Card', 'premium', 'More room for the way you live.', array['Virtual and physical card','Higher limits','Priority support'], 2),
  ('Crownwealth Black Card', 'black', 'Understated. Unmistakable.', array['Metal-style design','Highest limits','Relationship manager'], 3),
  ('Crownwealth Elite Card', 'elite', 'Our most distinguished card.', array['By invitation and approval','Elite account benefits','Concierge-style support'], 4);

insert into public.features (title, description, icon, sort) values
  ('Digital banking', 'Run your account from any phone, tablet or computer.', 'smartphone', 1),
  ('Savings management', 'Set goals and watch your progress toward each one.', 'piggy-bank', 2),
  ('Instant notifications', 'Know about every transaction on your account.', 'bell', 3),
  ('Secure transfers', 'Every transfer is confirmed with your private PIN.', 'shield-check', 4),
  ('Virtual debit cards', 'Choose a card design and request it in a tap.', 'credit-card', 5),
  ('International payments', 'Built to send and receive across borders.', 'globe', 6),
  ('Account monitoring', 'Large or unusual transfers are held for review.', 'eye', 7),
  ('Financial tools', 'See income and spending at a glance each month.', 'bar-chart', 8);

insert into public.faqs (question, answer, sort) values
  ('How do I open an account?', 'Choose Open an Account, then complete four steps: create your profile, secure your PIN, verify your identity and start banking once your application is approved.', 1),
  ('Do I need a PIN to send money?', 'Yes. Every deposit request, withdrawal and transfer must be confirmed with your private transaction PIN. Five wrong attempts lock the PIN for 15 minutes.', 2),
  ('What are the fees?', 'All fees are listed in the pricing section before you sign up. The Everyday Account has no monthly maintenance fee.', 3),
  ('Can I trade gold and cryptocurrency?', 'You can follow market prices today. Buying and selling will open once a licensed trading partner is connected.', 4),
  ('Can I install the banking application?', 'Crownwealth Bank works in any modern browser. App store versions will be listed here once they are published.', 5),
  ('How do I contact customer support?', 'Sign in and open Support in your dashboard to send a request, or ask the assistant on this page.', 6),
  ('How do I reset my password?', 'On the sign-in page choose Forgot password and follow the link we email to you.', 7),
  ('How do I request a bank card?', 'Once your account is active, open Cards in your dashboard, pick a design and send your request.', 8);

insert into public.bill_categories (name, icon, field_label, sort) values
  ('Airtime','phone','Phone number',1),('Mobile data','wifi','Phone number',2),('Electricity','zap','Meter number',3),
  ('Water','droplets','Customer number',4),('Internet','router','Account number',5),('Television','tv','Smartcard number',6),
  ('Education','graduation-cap','Student or invoice number',7),('Gas','flame','Customer number',8),('Insurance','umbrella','Policy number',9),
  ('Rent','home','Tenant reference',10),('Taxes','landmark','Tax reference number',11),('Mobile services','smartphone','Phone number',12),
  ('Streaming','play','Account email',13),('Transport','bus','Card or ticket number',14),('Flights','plane','Booking reference',15),
  ('Hotels','bed','Booking reference',16),('Healthcare','heart-pulse','Patient or invoice number',17),('Loans','banknote','Loan account number',18),
  ('Credit cards','credit-card','Card account number',19),('Charity','hand-heart','Donation reference',20),('Government fees','building','Reference number',21),
  ('Waste and sanitation','trash','Customer number',22),('Other bills','receipt','Reference number',23);

insert into public.articles (title, category, excerpt, body) values
  ('Five habits that make saving automatic', 'Savings tips', 'Small routines that help your balance grow without thinking about it.', 'Start with a goal you can name, pay yourself first on payday, round up everyday spending, review subscriptions every quarter and celebrate each milestone you reach.'),
  ('How to read a market chart', 'Investment information', 'A plain-language guide to prices, trends and what a percentage change means.', 'A chart shows how a price moved over time. Look at the period first, then the direction, then how sharply it moved. Past movement never guarantees future results.'),
  ('Keeping your PIN and password safe', 'Digital security', 'Simple steps that stop the most common account takeovers.', 'Never share your PIN, use a password you use nowhere else, and be wary of messages that rush you. Crownwealth Bank will never ask for your PIN by email or phone.'),
  ('Planning a monthly budget that lasts', 'Financial planning', 'A budget works when it reflects how you really live.', 'List what comes in, group what goes out into needs, wants and goals, and adjust after one month of real numbers rather than aiming for a perfect first draft.'),
  ('Understanding fees before you sign up', 'Financial education', 'What to look for when comparing bank accounts.', 'Compare monthly maintenance fees, transfer fees, card fees and limits side by side. Clear pricing means you should be able to find every one of them before opening an account.'),
  ('What is new at Crownwealth Bank', 'Banking updates', 'Product news and improvements from our team.', 'We publish product updates here as new features become available to customers.');
