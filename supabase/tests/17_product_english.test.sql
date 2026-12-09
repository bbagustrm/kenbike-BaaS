-- English product name/description: the admin RPCs store them, payloads without the
-- English keys keep the stored values, and the table checks reject bad shapes.

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000e7', 'enadmin@test.local', 'authenticated', 'authenticated');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000e7';

create temp table _ctx (key text primary key, id uuid) on commit drop;
grant all on _ctx to public;
create function pg_temp.ctx(p_key text) returns uuid language sql as $$ select id from _ctx where key = p_key $$;

-- Product without options, one variant (enough for sync_product_variants).
create function pg_temp.payload(p_extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'category_id', pg_temp.fixture_category(),
    'name', 'Botol Uji Bahasa',
    'slug', 'botol-uji-bahasa',
    'options', '[]'::jsonb,
    'variants', jsonb_build_array(jsonb_build_object(
      'sku', 'UJI-EN-1', 'price', 50000, 'weight_gram', 100,
      'length_cm', 10, 'width_cm', 10, 'height_cm', 25, 'options', '{}'::jsonb))
  ) || p_extra
$$;
create function pg_temp.product() returns public.products language sql security definer as $$
  select * from public.products where id = pg_temp.ctx('p')
$$;

select pg_temp.login('00000000-0000-0000-0000-0000000000e7');
set local role authenticated;
insert into _ctx select 'p', public.admin_create_product(pg_temp.payload(jsonb_build_object(
  'name_en', '  Test Bottle  ',
  'description_en', 'Leak-proof bottle',
  'description_doc_en', '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb)));
reset role;

select pg_temp.eq('create: nama English di-trim', (pg_temp.product()).name_en, 'Test Bottle');
select pg_temp.eq('create: teks deskripsi English tersimpan',
  (pg_temp.product()).description_en, 'Leak-proof bottle');
select pg_temp.eq('create: dokumen English tersimpan',
  (pg_temp.product()).description_doc_en ->> 'type', 'doc');

set local role anon;
select pg_temp.eq('anon bisa membaca nama English produk aktif',
  (select name_en from public.products where id = pg_temp.ctx('p')), 'Test Bottle');
reset role;

-- Existing variants need their id so they are not treated as new.
create function pg_temp.update_payload(p_extra jsonb) returns jsonb language sql security definer as $$
  select pg_temp.payload(p_extra) || jsonb_build_object('variants', jsonb_build_array(jsonb_build_object(
    'id', v.id, 'sku', 'UJI-EN-1', 'price', 50000, 'weight_gram', 100,
    'length_cm', 10, 'width_cm', 10, 'height_cm', 25, 'options', '{}'::jsonb)))
  from public.product_variants v where v.product_id = pg_temp.ctx('p')
$$;

set local role authenticated;
select pg_temp.lives('update tanpa kunci English',
  format($$ select public.admin_update_product(%L, %L) $$, pg_temp.ctx('p'), pg_temp.update_payload('{}')));
reset role;
select pg_temp.eq('update tanpa kunci: nama English dipertahankan',
  (pg_temp.product()).name_en, 'Test Bottle');
select pg_temp.eq('update tanpa kunci: dokumen English dipertahankan',
  (pg_temp.product()).description_doc_en ->> 'type', 'doc');

set local role authenticated;
select pg_temp.lives('update yang mengosongkan versi English',
  format($$ select public.admin_update_product(%L, %L) $$, pg_temp.ctx('p'), pg_temp.update_payload(
    '{"name_en": "", "description_en": null, "description_doc_en": null}')));
reset role;
select pg_temp.check('update kosong: semua kolom English jadi NULL',
  (pg_temp.product()).name_en is null
  and (pg_temp.product()).description_en is null
  and (pg_temp.product()).description_doc_en is null);

select pg_temp.throws('nama English lebih dari 200 karakter ditolak',
  format($$ update public.products set name_en = repeat('x', 201) where id = %L $$, pg_temp.ctx('p')),
  '23514');
select pg_temp.throws('dokumen English yang bukan doc ditolak',
  format($$ update public.products set description_doc_en = '{"type":"paragraph"}' where id = %L $$,
         pg_temp.ctx('p')),
  '23514');

-- Storefront listing: shows the English name and searches both languages.
update public.products set name_en = 'Language Test Bottle' where id = pg_temp.ctx('p');
select pg_temp.eq('product_listings menampilkan name_en',
  (select name_en from public.product_listings where slug = 'botol-uji-bahasa'), 'Language Test Bottle');
select pg_temp.check('search_name memuat nama kedua bahasa',
  (select search_name ilike '%Botol Uji%' and search_name ilike '%Language Test%'
   from public.product_listings where slug = 'botol-uji-bahasa'));
