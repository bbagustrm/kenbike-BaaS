-- email_registered: service role only, case-insensitive.

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'terdaftar@test.local', 'authenticated', 'authenticated', '{}');

set local role anon;
select pg_temp.throws('anon cannot call email_registered',
  $$ select public.email_registered('terdaftar@test.local') $$, '42501');
reset role;

select pg_temp.login('00000000-0000-0000-0000-0000000000e1');
set local role authenticated;
select pg_temp.throws('authenticated cannot call email_registered',
  $$ select public.email_registered('terdaftar@test.local') $$, '42501');
reset role;

set local role service_role;
select pg_temp.check('registered email: true', public.email_registered('terdaftar@test.local'));
select pg_temp.check('case and spaces ignored', public.email_registered('  Terdaftar@TEST.local '));
select pg_temp.check('unknown email: false', not public.email_registered('belum@test.local'));
select pg_temp.check('null: false', not coalesce(public.email_registered(null), false));
reset role;
