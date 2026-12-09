create or replace function public.admin_delete_content(_table text, _id uuid)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  case _table
    when 'pricing_plans' then delete from public.pricing_plans where id = _id;
    when 'card_designs' then delete from public.card_designs where id = _id;
    when 'articles' then delete from public.articles where id = _id;
    when 'faqs' then delete from public.faqs where id = _id;
    when 'features' then delete from public.features where id = _id;
    when 'bill_categories' then delete from public.bill_categories where id = _id;
    when 'site_stats' then delete from public.site_stats where id = _id;
    when 'site_content' then delete from public.site_content where id = _id;
    else raise exception 'Unknown content type';
  end case;
end $$;
revoke execute on function public.admin_delete_content(text, uuid) from public, anon;
grant execute on function public.admin_delete_content(text, uuid) to authenticated;

create or replace function public.admin_save_content(_table text, _data jsonb, _id uuid default null)
returns void language plpgsql security invoker set search_path = public as $$
declare d jsonb;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  if _id is null then
    d := (_data - 'id' - 'created_at') || jsonb_build_object('id', gen_random_uuid(), 'created_at', now());
    case _table
      when 'pricing_plans' then insert into public.pricing_plans select * from jsonb_populate_record(null::public.pricing_plans, d);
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
      when 'pricing_plans' then
        update public.pricing_plans t set (name, monthly_fee_cents, transfer_fee, card_fee, benefits, limits, eligibility, per_transaction_limit_cents, highlighted, sort)
          = (select r.name, r.monthly_fee_cents, r.transfer_fee, r.card_fee, r.benefits, r.limits, r.eligibility, r.per_transaction_limit_cents, r.highlighted, r.sort from jsonb_populate_record(t, d) r)
          where t.id = _id;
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
end $$;
revoke execute on function public.admin_save_content(text, jsonb, uuid) from public, anon;
grant execute on function public.admin_save_content(text, jsonb, uuid) to authenticated;

drop policy "Anyone can read" on public.site_content;
create policy "Visitors read public homepage text" on public.site_content for select to anon
  using (key in ('hero_headline', 'hero_description', 'promo_banner'));
create policy "Signed-in read public homepage text, admins all" on public.site_content for select to authenticated
  using (key in ('hero_headline', 'hero_description', 'promo_banner') or (select public.has_role((select auth.uid()), 'admin')));