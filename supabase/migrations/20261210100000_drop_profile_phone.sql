-- Drop the leftover profile phone. Since #139 the app no longer writes it: couriers
-- (Biteship) and Midtrans use the recipient phone on addresses, copied into each
-- order's shipping snapshot, and the privacy policy lists phone numbers only there.
-- Apply only after the app version that no longer selects profiles.phone is live:
-- older deployments read it on the admin order and chat pages.

-- admin_list_users returns phone; a changed result type needs drop + create.
drop function public.admin_list_users(text, public.user_role, int, int);

-- Also drops the column's CHECK constraint and its column privileges.
alter table public.profiles drop column phone;

-- Editable profile columns, restated without phone. Role stays out: it only
-- changes through admin_set_role().
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

create function public.admin_list_users(
  p_query text default null,
  p_role public.user_role default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  email text,
  full_name text,
  role public.user_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  order_count bigint,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_query text := nullif(trim(p_query), '');
begin
  perform private.assert_admin();

  return query
  with filtered as (
    select p.id, u.email::text, p.full_name, p.role, p.created_at, u.last_sign_in_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where (p_role is null or p.role = p_role)
      and (
        v_query is null
        or u.email ilike '%' || v_query || '%'
        or p.full_name ilike '%' || v_query || '%'
      )
  )
  select f.*,
         (select count(*) from public.orders o where o.profile_id = f.id),
         count(*) over ()
  from filtered f
  order by f.created_at desc
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0);
end;
$$;

revoke execute on function public.admin_list_users(text, public.user_role, int, int) from public, anon;
grant execute on function public.admin_list_users(text, public.user_role, int, int) to authenticated, service_role;
