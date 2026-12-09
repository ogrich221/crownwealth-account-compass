drop function public.admin_save_content(text, uuid, jsonb);
create or replace function public.admin_save_content(_table text, _data jsonb, _id uuid default null)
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
revoke execute on function public.admin_save_content(text, jsonb, uuid) from public, anon;
grant execute on function public.admin_save_content(text, jsonb, uuid) to authenticated;