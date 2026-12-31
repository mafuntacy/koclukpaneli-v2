-- disa.sql dosyalarını yeni Supabase veritabanına TEK işlemde yükler: hata olursa hiçbir şey yazılmaz.
-- Hedefte öğrenci ya da aynı e-postayla başka bir hesap varsa durur, hiçbir kaydı silmez veya değiştirmez.
\set ON_ERROR_STOP on
begin;
create temp table y_users (id uuid, instance_id uuid, aud text, role text, email text, encrypted_password text, email_confirmed_at timestamptz,
  last_sign_in_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz, phone text, phone_confirmed_at timestamptz) on commit drop;
\copy y_users from 'tasima_users.csv' csv
do $$ begin
  if exists (select 1 from public.students) then raise exception 'Hedefte öğrenci kaydı var, yükleme durduruldu.'; end if;
  if exists (select 1 from auth.users u join y_users y on lower(u.email) = lower(y.email) or u.id = y.id) then
    raise exception 'Hedefte aynı e-postayla açılmış hesap var, yükleme durduruldu.'; end if;
end $$;
-- Belirteç sütunları boş metin olmalı; null kalırsa Supabase girişi hata verir.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, phone, phone_confirmed_at, confirmation_token, recovery_token, email_change, email_change_token_new)
select id, coalesce(instance_id, '00000000-0000-0000-0000-000000000000'), coalesce(aud, 'authenticated'), coalesce(role, 'authenticated'), email, encrypted_password,
  email_confirmed_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, '', '', '', '' from y_users;
\copy auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at) from 'tasima_identities.csv' csv
\copy public.user_roles from 'tasima_user_roles.csv' csv
\copy public.coaches from 'tasima_coaches.csv' csv
\copy public.students from 'tasima_students.csv' csv
\copy public.student_contacts from 'tasima_student_contacts.csv' csv
\copy public.student_requests from 'tasima_student_requests.csv' csv
\copy public.parent_links from 'tasima_parent_links.csv' csv
\copy public.custom_topics from 'tasima_custom_topics.csv' csv
\copy public.topic_videos from 'tasima_topic_videos.csv' csv
\copy public.topic_progress from 'tasima_topic_progress.csv' csv
\copy public.exams from 'tasima_exams.csv' csv
\copy public.exam_sections from 'tasima_exam_sections.csv' csv
\copy public.exam_schedule from 'tasima_exam_schedule.csv' csv
\copy public.study_plans from 'tasima_study_plans.csv' csv
\copy public.study_tasks from 'tasima_study_tasks.csv' csv
\copy public.homework from 'tasima_homework.csv' csv
commit;
select (select count(*) from auth.users) as hesap, (select count(*) from public.coaches) as koc, (select count(*) from public.students) as ogrenci,
  (select count(*) from public.exams) as deneme, (select count(*) from public.exam_sections) as bolum, (select count(*) from public.topic_progress) as konu,
  (select count(*) from public.study_tasks) as gorev, (select count(*) from public.homework) as odev;
