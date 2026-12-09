-- Admin chooses which categories appear in the navbar (next to "Semua Produk"),
-- ordered by sort_order. Seed with the links that used to be hardcoded.
alter table public.categories
  add column show_in_nav boolean not null default false;

update public.categories
set show_in_nav = true
where parent_id is null and slug in ('sepeda', 'sparepart', 'aksesoris');
