-- Assertion helpers for database tests (used by scripts/db-test.mjs).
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
