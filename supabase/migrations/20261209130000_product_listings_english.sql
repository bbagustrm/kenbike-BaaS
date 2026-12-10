-- English storefront: the listing view exposes name_en, and search_name lets one ilike
-- match a product in either language. Columns are appended, so existing selects keep working.
create or replace view public.product_listings
with (security_invoker = true)
as
select
  p.id,
  p.slug,
  p.name,
  p.category_id,
  p.created_at,
  min(v.price) as price_min,
  max(v.price) as price_max,
  (
    select pi.storage_path
    from public.product_images pi
    where pi.product_id = p.id
    order by (pi.variant_id is not null), pi.sort_order, pi.created_at
    limit 1
  ) as image_path,
  p.is_preorder,
  p.preorder_days,
  p.rating_avg,
  p.rating_count,
  p.name_en,
  concat_ws(' ', p.name, p.name_en) as search_name
from public.products p
join public.product_variants v on v.product_id = p.id and v.is_active
where p.is_active
group by p.id;

grant select on public.product_listings to anon, authenticated, service_role;
