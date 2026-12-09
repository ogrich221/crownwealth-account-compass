create or replace function public.admin_list_content(_table text)
returns jsonb language plpgsql stable security invoker set search_path = public as $$
declare res jsonb;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'Administrators only'; end if;
  case _table
    when 'pricing_plans' then select coalesce(jsonb_agg(to_jsonb(t) order by t.sort, t.created_at), '[]'::jsonb) into res from public.pricing_plans t;
    when 'card_designs' then select coalesce(jsonb_agg(to_jsonb(t) order by t.sort, t.created_at), '[]'::jsonb) into res from public.card_designs t;
    when 'faqs' then select coalesce(jsonb_agg(to_jsonb(t) order by t.sort, t.created_at), '[]'::jsonb) into res from public.faqs t;
    when 'features' then select coalesce(jsonb_agg(to_jsonb(t) order by t.sort, t.created_at), '[]'::jsonb) into res from public.features t;
    when 'bill_categories' then select coalesce(jsonb_agg(to_jsonb(t) order by t.sort, t.created_at), '[]'::jsonb) into res from public.bill_categories t;
    when 'site_stats' then select coalesce(jsonb_agg(to_jsonb(t) order by t.sort, t.created_at), '[]'::jsonb) into res from public.site_stats t;
    when 'articles' then select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into res from public.articles t;
    when 'site_content' then select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into res from public.site_content t;
    else raise exception 'Unknown content type';
  end case;
  return res;
end $$;
revoke execute on function public.admin_list_content(text) from public, anon;
grant execute on function public.admin_list_content(text) to authenticated;