-- Whether an email already has an account (case-insensitive). Used by the forgot-password
-- action to tell users their email isn't registered. Service role only: exposing it to
-- anon would let anyone enumerate accounts in bulk.
create function public.email_registered(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users where lower(email) = lower(trim(p_email))
  )
$$;

revoke all on function public.email_registered(text) from public, anon, authenticated;
grant execute on function public.email_registered(text) to service_role;
