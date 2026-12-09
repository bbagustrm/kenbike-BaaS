-- English product name and description for the English storefront. Both are optional:
-- the storefront falls back to the Indonesian text while they are empty.
alter table public.products
  add column name_en text check (name_en is null or char_length(name_en) between 1 and 200),
  -- Plain text of description_doc_en, for meta descriptions and JSON-LD (like `description`).
  add column description_en text,
  add column description_doc_en jsonb
    check (
      description_doc_en is null
      or (jsonb_typeof(description_doc_en) = 'object'
          and description_doc_en ->> 'type' = 'doc'
          and pg_column_size(description_doc_en) <= 262144)
    );

-- Admin RPCs: store the English fields. On update, a payload without an English key keeps
-- the stored value, so clients that predate these fields can't wipe them.
create or replace function public.admin_create_product(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product_id uuid;
begin
  perform private.assert_admin();

  insert into public.products
    (category_id, name, slug, description, description_doc,
     name_en, description_en, description_doc_en,
     is_active, is_preorder, preorder_days)
  values (
    (payload ->> 'category_id')::uuid,
    trim(payload ->> 'name'),
    trim(payload ->> 'slug'),
    payload ->> 'description',
    nullif(payload -> 'description_doc', 'null'::jsonb),
    nullif(trim(payload ->> 'name_en'), ''),
    payload ->> 'description_en',
    nullif(payload -> 'description_doc_en', 'null'::jsonb),
    coalesce((payload ->> 'is_active')::boolean, true),
    coalesce((payload ->> 'is_preorder')::boolean, false),
    (payload ->> 'preorder_days')::int
  )
  returning id into v_product_id;

  perform private.sync_product_variants(v_product_id, payload);
  return v_product_id;
end;
$$;

create or replace function public.admin_update_product(p_product_id uuid, payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  update public.products
  set category_id = (payload ->> 'category_id')::uuid,
      name = trim(payload ->> 'name'),
      slug = trim(payload ->> 'slug'),
      description = payload ->> 'description',
      description_doc = case
        when payload ? 'description_doc' then nullif(payload -> 'description_doc', 'null'::jsonb)
        else description_doc
      end,
      name_en = case
        when payload ? 'name_en' then nullif(trim(payload ->> 'name_en'), '')
        else name_en
      end,
      description_en = case
        when payload ? 'description_en' then payload ->> 'description_en'
        else description_en
      end,
      description_doc_en = case
        when payload ? 'description_doc_en' then nullif(payload -> 'description_doc_en', 'null'::jsonb)
        else description_doc_en
      end,
      is_active = coalesce((payload ->> 'is_active')::boolean, true),
      is_preorder = coalesce((payload ->> 'is_preorder')::boolean, false),
      preorder_days = (payload ->> 'preorder_days')::int
  where id = p_product_id;
  if not found then
    raise exception 'product_not_found' using errcode = 'P0002';
  end if;

  perform private.sync_product_variants(p_product_id, payload);
end;
$$;
