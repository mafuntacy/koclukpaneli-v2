-- Telefona ve e-postaya bildirim teslimi, hazır plan ve toplu deneme kaydı, öğrenci dosyaları.

-- Bildirim teslimi -------------------------------------------------------

alter table public.notifications add column delivered_at timestamptz, add column emailed_at timestamptz;
-- Bu özellikten önceki bildirimler sonradan toplu gönderilmesin.
update public.notifications set delivered_at = now();
create index on public.notifications (created_at) where delivered_at is null;

-- Adres yalnızca bilinen tarayıcı bildirim hizmetlerinden olabilir: sunucu buraya istek gönderir.
create table public.push_subscriptions (
  endpoint text primary key check (length(endpoint) < 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);

create table public.notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email boolean not null default true
);

-- Tek satır. Anahtarları gönderim işlevi üretir; tarayıcıdan okunamaz.
create table public.delivery_config (
  id boolean primary key default true check (id),
  function_url text,
  site_url text,
  token text not null default gen_random_uuid()::text || gen_random_uuid()::text,
  vapid jsonb,
  email_ready boolean not null default false
);
insert into public.delivery_config default values;

-- Öğrenci dosyaları ------------------------------------------------------

create table public.student_files (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 150),
  path text not null unique,
  size integer not null check (size > 0),
  created_at timestamptz not null default now(),
  check (split_part(path, '/', 1) = student_id::text)
);
create index on public.student_files (student_id, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['push_subscriptions', 'notification_settings', 'delivery_config', 'student_files'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
grant select, delete on public.push_subscriptions to authenticated;
create policy "kendi cihazlari" on public.push_subscriptions for all to authenticated using (user_id = (select auth.uid()));
grant select, insert, update on public.notification_settings to authenticated;
create policy "kendi ayari" on public.notification_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, delete on public.student_files to authenticated;
create policy "ogrenci okur" on public.student_files for select to authenticated using (public.is_own_student(student_id));
create policy "koc yonetir" on public.student_files for all to authenticated
  using (public.can_manage_student(student_id)) with check (public.can_manage_student(student_id));

-- Dosya yolu "<öğrenci kimliği>/<dosya>" biçimindedir.
create function public.file_student(_path text) returns uuid
language sql immutable set search_path = '' as $$
  select case when _path ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[^/]+$' then split_part(_path, '/', 1)::uuid end
$$;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ogrenci-dosyalari', 'ogrenci-dosyalari', false, 20971520, array['application/pdf']);
create policy "ogrenci dosyasi okunur" on storage.objects for select to authenticated
  using (bucket_id = 'ogrenci-dosyalari' and (public.is_own_student(public.file_student(name)) or public.can_manage_student(public.file_student(name))));
create policy "koc dosya yukler" on storage.objects for insert to authenticated
  with check (bucket_id = 'ogrenci-dosyalari' and public.can_manage_student(public.file_student(name)));
create policy "koc dosya siler" on storage.objects for delete to authenticated
  using (bucket_id = 'ogrenci-dosyalari' and public.can_manage_student(public.file_student(name)));

create function public.notify_on_file() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    perform public.notify_user((select user_id from public.students where id = new.student_id), 'dosya', 'Koçun yeni dosya ekledi', new.title, '/ogrenci?sekme=dosyalar', 'dosya:' || new.id);
  end if;
  return null;
end $$;
create trigger bildirim after insert on public.student_files for each row execute function public.notify_on_file();

-- İşlevler ---------------------------------------------------------------

-- Aynı tarayıcıda başka hesapla girilirse cihaz yeni hesaba geçer.
create function public.save_push_subscription(_endpoint text, _p256dh text, _auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Giriş yapmalısın.'; end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth) values (_endpoint, (select auth.uid()), _p256dh, _auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
end $$;

create function public.notification_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('push_key', c.vapid->>'publicKey', 'email_ready', c.email_ready,
    'email', coalesce((select s.email from public.notification_settings s where s.user_id = (select auth.uid())), true))
  from public.delivery_config c where (select auth.uid()) is not null
$$;

create function public.send_test_notification() returns void
language sql security definer set search_path = '' as $$
  select public.notify_user((select auth.uid()), 'deneme-bildirimi', 'Bildirimler çalışıyor', 'Bu bir deneme bildirimidir.', '/', 'deneme-bildirimi:' || date_trunc('minute', now()))
$$;

-- Bekleyenleri kişi başına toplar ve gönderildi sayar; aynı bildirim iki kez gitmez. Yalnızca gönderim işlevi çağırır.
create function public.claim_deliveries() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare sonuc jsonb;
begin
  with kisiler as (
    select user_id from public.notifications where delivered_at is null and created_at > now() - interval '1 day'
    group by user_id order by min(created_at) limit 40
  ), secilen as (
    select n.id from public.notifications n join kisiler k using (user_id) where n.delivered_at is null for update of n skip locked
  ), alinan as (
    update public.notifications n set delivered_at = now() from secilen s where n.id = s.id
    returning n.id, n.user_id, n.kind, n.title, n.body, n.link, n.read_at, n.created_at
  )
  select jsonb_agg(jsonb_build_object('user_id', g.user_id, 'items', g.items,
    'email', case when u.email_confirmed_at is not null and coalesce(a.email, true) then u.email end,
    'devices', coalesce((select jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'keys', jsonb_build_object('p256dh', p.p256dh, 'auth', p.auth)))
      from public.push_subscriptions p where p.user_id = g.user_id), '[]')))
  into sonuc
  from (select user_id, jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'title', title, 'body', body, 'link', link) order by created_at, id) as items
    from alinan where read_at is null group by user_id) g
  join auth.users u on u.id = g.user_id
  left join public.notification_settings a on a.user_id = g.user_id;
  -- Gmail günde en çok 500 ileti gönderir; şifre yenileme iletilerine de yer kalmalı.
  return jsonb_build_object('people', coalesce(sonuc, '[]'), 'site_url', (select site_url from public.delivery_config),
    'mail_left', greatest(0, 350 - (select count(distinct (user_id, emailed_at)) from public.notifications where emailed_at > now() - interval '1 day')));
end $$;

create function public.trigger_delivery() returns void
language plpgsql security definer set search_path = '' as $$
declare a public.delivery_config;
begin
  select * into a from public.delivery_config;
  if a.function_url is null or not exists (select 1 from public.notifications where delivered_at is null and created_at > now() - interval '1 day') then return; end if;
  perform net.http_post(url := a.function_url, body := '{}'::jsonb, headers := jsonb_build_object('Content-Type', 'application/json', 'x-teslim-anahtari', a.token));
end $$;

create function public.weekly_report_notice() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.notify_user(c.user_id, 'rapor', 'Geçen haftanın raporları hazır', 'Öğrencilerinin haftalık PDF raporlarını indirebilirsin.', '/koc/raporlar', 'rapor:' || public.today_tr())
  from public.coaches c where c.status = 'approved' and exists (select 1 from public.students s where s.coach_id = c.user_id);
end $$;

-- Programı görevleriyle birlikte, bir ya da çok öğrenciye, tek işlemde kurar. Yetkiyi tabloların kuralları denetler.
create function public.create_plan(_student_ids uuid[], _title text, _start date, _end date, _tasks jsonb) returns uuid[]
language plpgsql set search_path = '' as $$
declare s uuid; p uuid; sonuc uuid[] := '{}';
begin
  if coalesce(cardinality(_student_ids), 0) not between 1 and 200 then raise exception 'En az bir öğrenci seç.'; end if;
  if jsonb_typeof(_tasks) is distinct from 'array' or jsonb_array_length(_tasks) not between 1 and 4000 then raise exception 'Programda görev yok.'; end if;
  if exists (select 1 from jsonb_to_recordset(_tasks) as t(task_date date) where t.task_date is null or t.task_date not between _start and _end) then
    raise exception 'Görev tarihi programın dışında.'; end if;
  foreach s in array _student_ids loop
    insert into public.study_plans (student_id, title, start_date, end_date) values (s, trim(_title), _start, _end) returning id into p;
    -- Gün içindeki sıra legacy_id ile korunur.
    insert into public.study_tasks (plan_id, legacy_id, task_date, subject, topic, topic_minutes, question_minutes, question_count, review_minutes, note)
    select p, 'h' || lpad(x.sira::text, 5, '0'), t.task_date, t.subject, t.topic, coalesce(t.topic_minutes, 0), coalesce(t.question_minutes, 0),
      coalesce(t.question_count, 0), coalesce(t.review_minutes, 0), t.note
    from jsonb_array_elements(_tasks) with ordinality as x(v, sira)
    cross join lateral jsonb_to_record(x.v) as t(task_date date, subject text, topic text, topic_minutes integer, question_minutes integer, question_count integer, review_minutes integer, note text);
    sonuc := sonuc || p;
  end loop;
  return sonuc;
end $$;

-- Toplu deneme girişi: biri hatalıysa hiçbiri kaydedilmez.
create function public.save_exams(_kind text, _name text, _exam_date date, _total integer, _results jsonb) returns integer
language plpgsql set search_path = '' as $$
declare r jsonb; n integer := 0;
begin
  if jsonb_typeof(_results) is distinct from 'array' or jsonb_array_length(_results) not between 1 and 200 then raise exception 'En az bir öğrencinin sonucunu gir.'; end if;
  for r in select * from jsonb_array_elements(_results) loop
    perform public.save_exam((r->>'student_id')::uuid, _kind, _name, _exam_date, r->'sections', _total);
    n := n + 1;
  end loop;
  return n;
end $$;

do $$
declare f text;
begin
  foreach f in array array['file_student', 'notify_on_file', 'save_push_subscription', 'notification_status', 'send_test_notification',
    'claim_deliveries', 'trigger_delivery', 'weekly_report_notice', 'create_plan', 'save_exams'] loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
  foreach f in array array['file_student', 'save_push_subscription', 'notification_status', 'send_test_notification', 'create_plan', 'save_exams'] loop
    execute format('grant execute on function public.%I to authenticated', f);
  end loop;
  -- Yerel test veritabanında bu eklentiler yoktur.
  if exists (select 1 from pg_available_extensions where name = 'pg_net') and exists (select 1 from pg_extension where extname = 'pg_cron') then
    create extension if not exists pg_net with schema extensions;
    perform cron.schedule('bildirim-teslimi', '* * * * *', 'select public.trigger_delivery()');
    perform cron.schedule('haftalik-rapor', '0 6 * * 1', 'select public.weekly_report_notice()');
    perform cron.schedule('cron-gunlugu-temizle', '30 2 * * *', 'delete from cron.job_run_details where end_time < now() - interval ''3 days''');
  end if;
end $$;
