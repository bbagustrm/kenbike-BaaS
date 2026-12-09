-- Assertion helpers and catalog fixtures for database tests (used by scripts/db-test.mjs).
-- The runner wraps each test file in BEGIN ... ROLLBACK, so no data is left
-- behind in the database.
--
-- Results go to the _results temp table; the runner reads the final SELECT.
-- Helpers live in pg_temp so any role in the session can call them.

create temp table _results (
  n serial primary key,
  ok boolean not null,
  name text not null,
  detail text
) on commit drop;

create function pg_temp._rec(p_name text, p_ok boolean, p_detail text default null)
returns void
language sql
security definer
as $$
  insert into _results (ok, name, detail) values (coalesce(p_ok, false), p_name, p_detail)
$$;

create function pg_temp.check(p_name text, p_condition boolean)
returns void
language sql
as $$
  select pg_temp._rec(p_name, p_condition, case when p_condition then null else 'kondisi false/null' end)
$$;

create function pg_temp.eq(p_name text, p_got anyelement, p_expected anyelement)
returns void
language sql
as $$
  select pg_temp._rec(
    p_name,
    p_got is not distinct from p_expected,
    format('dapat %s, harap %s', coalesce(p_got::text, 'NULL'), coalesce(p_expected::text, 'NULL'))
  )
$$;

-- Runs SQL as the current role; passes if it fails with the expected SQLSTATE.
-- p_message (optional) is matched as a substring of the error message.
create function pg_temp.throws(p_name text, p_sql text, p_code text, p_message text default null)
returns void
language plpgsql
as $$
begin
  execute p_sql;
  perform pg_temp._rec(p_name, false, 'tidak ada error');
exception when others then
  perform pg_temp._rec(
    p_name,
    sqlstate = p_code and (p_message is null or position(p_message in sqlerrm) > 0),
    sqlstate || ': ' || sqlerrm
  );
end;
$$;

create function pg_temp.lives(p_name text, p_sql text)
returns void
language plpgsql
as $$
begin
  execute p_sql;
  perform pg_temp._rec(p_name, true);
exception when others then
  perform pg_temp._rec(p_name, false, sqlstate || ': ' || sqlerrm);
end;
$$;

-- Sets the JWT claims for auth.uid(); null = anon. Switch roles with SET LOCAL ROLE.
create function pg_temp.login(p_uid uuid)
returns void
language sql
as $$
  select set_config(
    'request.jwt.claims',
    case when p_uid is null then '{"role":"anon"}'
         else json_build_object('sub', p_uid, 'role', 'authenticated')::text end,
    true
  )
$$;

-- ------------------------------------------------------------
-- Catalog fixtures: tests build their own products instead of relying on seed or
-- real data in the dev DB. SECURITY DEFINER so they also work after SET LOCAL ROLE
-- (e.g. inside an admin payload).
-- ------------------------------------------------------------

-- Shared throwaway category, created on first use.
create function pg_temp.fixture_category()
returns uuid
language plpgsql
security definer
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.categories where slug = 'kategori-uji';
  if v_id is null then
    insert into public.categories (name, slug) values ('Kategori Uji', 'kategori-uji')
    returning id into v_id;
  end if;
  return v_id;
end;
$$;

-- Active product with one variant, built through sync_product_variants like
-- admin_create_product does (the initial stock is logged too). The slug is
-- lower(p_sku), so use letters, digits and dashes. p_label adds an "Ukuran" option,
-- which orders snapshot as the variant label. Returns the variant id.
create function pg_temp.fixture_variant(
  p_sku text,
  p_price bigint default 100000,
  p_weight_gram int default 1000,
  p_stock int default 10,
  p_label text default null,
  p_product_name text default null
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_product_id uuid;
begin
  insert into public.products (category_id, name, slug)
  values (pg_temp.fixture_category(), coalesce(p_product_name, 'Produk Uji ' || p_sku), lower(p_sku))
  returning id into v_product_id;

  perform private.sync_product_variants(v_product_id, jsonb_build_object(
    'options', case when p_label is null then '[]'::jsonb
                    else jsonb_build_array(jsonb_build_object('name', 'Ukuran', 'values', jsonb_build_array(p_label))) end,
    'variants', jsonb_build_array(jsonb_build_object(
      'sku', p_sku, 'price', p_price, 'weight_gram', p_weight_gram,
      'length_cm', 10, 'width_cm', 10, 'height_cm', 10, 'initial_stock', p_stock,
      'options', case when p_label is null then '{}'::jsonb
                      else jsonb_build_object('Ukuran', p_label) end))));

  return (select id from public.product_variants where product_id = v_product_id);
end;
$$;
