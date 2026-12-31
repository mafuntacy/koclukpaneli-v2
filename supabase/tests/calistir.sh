#!/usr/bin/env bash
# Geçici bir yerel Postgres açar, şemayı kurar, erişim ve veri taşıma testlerini çalıştırır. Canlı sisteme bağlanmaz.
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

SQL
kur() {
run -d "$1" <<'SQL'
create schema auth; create table auth.users (id uuid primary key, instance_id uuid, aud text, role text, email text unique,
  encrypted_password text, email_confirmed_at timestamptz, last_sign_in_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz,
  updated_at timestamptz, phone text, phone_confirmed_at timestamptz, deleted_at timestamptz, confirmation_token text, recovery_token text, email_change text, email_change_token_new text);
create table auth.identities (id uuid primary key, provider_id text, user_id uuid references auth.users(id) on delete cascade, identity_data jsonb, provider text,
  last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
create schema storage; grant usage on schema storage to authenticated;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security; grant all on storage.objects to authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
SQL
for f in supabase/migrations/*.sql; do run -d "$1" -1 -f "$f"; done
}
kur postgres
run -o /dev/null -f supabase/tests/erisim.sql
run -c 'create database tasima'
kur tasima
run -d tasima -f scripts/tasima/test/ornek.sql
run -d tasima -f scripts/tasima/aktar.sql
run -d tasima -f scripts/tasima/test/dogrula.sql
kok=$PWD; cd "$d"
run -d tasima -f "$kok/scripts/tasima/disa.sql"
run -c 'create database hedef'
cd "$kok"; kur hedef; cd "$d"
run -d hedef -c "insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000ff', 'Ayni@example.com'); insert into public.coaches (user_id, display_name) values ('00000000-0000-0000-0000-0000000000ff', 'Yeni Koç'); insert into public.students (coach_id, full_name, exam_type) values ('00000000-0000-0000-0000-0000000000ff', 'Elle Eklenen', 'YDT')"
run -d hedef -f "$kok/scripts/tasima/yukle.sql"
if run -d hedef -f "$kok/scripts/tasima/yukle.sql" 2>/dev/null; then echo "BAŞARISIZ: ikinci yükleme durmadı"; exit 1; fi
[ "$(run -d hedef -At -c "select (select count(*) from auth.users) || '/' || (select count(*) from auth.identities)")" = "6/1" ] || { echo "BAŞARISIZ: çakışan hesap"; exit 1; }
[ "$(run -d hedef -At -c "select count(*) from public.students where legacy_id is null and full_name = 'Elle Eklenen'")" = "1" ] || { echo "BAŞARISIZ: elle eklenen öğrenci"; exit 1; }
echo "YÜKLEME TESTİ GEÇTİ"
