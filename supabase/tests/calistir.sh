#!/usr/bin/env bash
# Geçici bir yerel Postgres açar, şemayı kurar, erişim testlerini çalıştırır. Canlı sisteme bağlanmaz.
set -euo pipefail
cd "$(dirname "$0")/../.."
bin=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true)
[ -n "$bin" ] && PATH="$bin:$PATH"
d=$(mktemp -d); trap 'pg_ctl -D "$d/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$d"' EXIT
initdb -D "$d/db" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
pg_ctl -D "$d/db" -o "-k $d -c listen_addresses=''" -l "$d/log" -w start >/dev/null
run() { psql -X -q -h "$d" -U postgres -v ON_ERROR_STOP=1 "$@"; }
# Supabase'in hazır verdiği roller ve auth şemasının en küçük karşılığı
run <<'SQL'
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
SQL
for f in supabase/migrations/*.sql; do run -1 -f "$f"; done
run -o /dev/null -f supabase/tests/erisim.sql
