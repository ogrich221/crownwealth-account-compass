-- 1. Ensure pricing plan names are unique so no duplicate row can shadow an existing limit
CREATE UNIQUE INDEX IF NOT EXISTS pricing_plans_name_unique
  ON public.pricing_plans (name);

-- 2. Extend the pricing-plan self-limit guard to cover INSERT as well as UPDATE and DELETE,
--    and validate both OLD and NEW plan names plus positive limits
CREATE OR REPLACE FUNCTION public.guard_admin_own_pricing_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid();
begin
  if tg_op in ('INSERT', 'UPDATE') then
    if new.per_transaction_limit_cents is null or new.per_transaction_limit_cents <= 0 then
      raise exception 'Per-transaction limit must be greater than zero';
    end if;
  end if;

  if uid is null or not public.has_role(uid, 'admin') then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    if exists (select 1 from public.accounts where user_id = uid and account_type = new.name) then
      raise exception 'Another administrator must set the pricing plan for your own account';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if exists (select 1 from public.accounts where user_id = uid and account_type = old.name) then
      raise exception 'Another administrator must remove the pricing plan for your own account';
    end if;
    return old;
  end if;

  if (
    exists (select 1 from public.accounts where user_id = uid and account_type = old.name)
    or exists (select 1 from public.accounts where user_id = uid and account_type = new.name)
  ) and (
    new.name is distinct from old.name
    or new.per_transaction_limit_cents > old.per_transaction_limit_cents
  ) then
    raise exception 'Another administrator must raise the transaction limit for your own account';
  end if;
  return new;
end $function$;

DROP TRIGGER IF EXISTS guard_admin_own_pricing_limit ON public.pricing_plans;
CREATE TRIGGER guard_admin_own_pricing_limit
  BEFORE INSERT OR UPDATE OR DELETE ON public.pricing_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_admin_own_pricing_limit();

-- 3. Remove client-side and RPC write access to pricing_plans (website management is not exposed in the app)
REVOKE INSERT, UPDATE, DELETE ON public.pricing_plans FROM anon, authenticated;
DROP POLICY IF EXISTS "Admins insert" ON public.pricing_plans;
DROP POLICY IF EXISTS "Admins update" ON public.pricing_plans;
DROP POLICY IF EXISTS "Admins delete" ON public.pricing_plans;

CREATE OR REPLACE FUNCTION public.admin_save_content(_table text, _data jsonb, _id uuid DEFAULT NULL::uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare d jsonb;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _table = 'pricing_plans' then
    raise exception 'Pricing plans cannot be modified from the application';
  end if;
  if _id is null then
    d := (_data - 'id' - 'created_at') || jsonb_build_object('id', gen_random_uuid(), 'created_at', now());
    case _table
      when 'card_designs' then insert into public.card_designs select * from jsonb_populate_record(null::public.card_designs, d);
      when 'articles' then insert into public.articles select * from jsonb_populate_record(null::public.articles, d);
      when 'faqs' then insert into public.faqs select * from jsonb_populate_record(null::public.faqs, d);
      when 'features' then insert into public.features select * from jsonb_populate_record(null::public.features, d);
      when 'bill_categories' then insert into public.bill_categories select * from jsonb_populate_record(null::public.bill_categories, d);
      when 'site_stats' then insert into public.site_stats select * from jsonb_populate_record(null::public.site_stats, d);
      when 'site_content' then insert into public.site_content select * from jsonb_populate_record(null::public.site_content, d);
      else raise exception 'Unknown content type';
    end case;
  else
    d := _data - 'id' - 'created_at';
    case _table
      when 'card_designs' then
        update public.card_designs t set (name, style, tagline, features, enabled, sort)
          = (select r.name, r.style, r.tagline, r.features, r.enabled, r.sort from jsonb_populate_record(t, d) r) where t.id = _id;
      when 'articles' then
        update public.articles t set (title, category, excerpt, body, image_url, published)
          = (select r.title, r.category, r.excerpt, r.body, r.image_url, r.published from jsonb_populate_record(t, d) r) where t.id = _id;
      when 'faqs' then
        update public.faqs t set (question, answer, sort)
          = (select r.question, r.answer, r.sort from jsonb_populate_record(t, d) r) where t.id = _id;
      when 'features' then
        update public.features t set (title, description, icon, sort)
          = (select r.title, r.description, r.icon, r.sort from jsonb_populate_record(t, d) r) where t.id = _id;
      when 'bill_categories' then
        update public.bill_categories t set (name, icon, field_label, enabled, sort)
          = (select r.name, r.icon, r.field_label, r.enabled, r.sort from jsonb_populate_record(t, d) r) where t.id = _id;
      when 'site_stats' then
        update public.site_stats t set (label, value, note, sort)
          = (select r.label, r.value, r.note, r.sort from jsonb_populate_record(t, d) r) where t.id = _id;
      when 'site_content' then
        update public.site_content t set (key, value)
          = (select r.key, r.value from jsonb_populate_record(t, d) r) where t.id = _id;
      else raise exception 'Unknown content type';
    end case;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.admin_delete_content(_table text, _id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _table = 'pricing_plans' then
    raise exception 'Pricing plans cannot be modified from the application';
  end if;
  case _table
    when 'card_designs' then delete from public.card_designs where id = _id;
    when 'articles' then delete from public.articles where id = _id;
    when 'faqs' then delete from public.faqs where id = _id;
    when 'features' then delete from public.features where id = _id;
    when 'bill_categories' then delete from public.bill_categories where id = _id;
    when 'site_stats' then delete from public.site_stats where id = _id;
    when 'site_content' then delete from public.site_content where id = _id;
    else raise exception 'Unknown content type';
  end case;
end $function$;

-- 4. Require any account plan change to reference an existing pricing plan
CREATE OR REPLACE FUNCTION public.guard_admin_own_account_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); old_limit bigint; new_limit bigint;
begin
  if new.account_type is distinct from old.account_type then
    if not exists (select 1 from public.pricing_plans where name = new.account_type) then
      raise exception 'Unknown pricing plan';
    end if;
  end if;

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
end $function$;

-- 5. Enforce staff-only administrator rule in request_transaction
CREATE OR REPLACE FUNCTION public.request_transaction(_kind text, _amount_cents bigint, _description text, _counterparty text, _pin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  acct public.accounts; dest public.accounts;
  lim bigint; pin_err text; tx uuid; descr text := left(coalesce(_description, ''), 140);
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if public.has_role(uid, 'admin') then
    raise exception 'Administrator accounts cannot submit customer transactions';
  end if;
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
end $function$;