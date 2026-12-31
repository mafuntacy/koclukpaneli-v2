-- Yerel, dönüştürülmüş veritabanından bulunulan klasöre dosya yazar. Dosyalarda kişisel veri vardır: işten sonra silinir.
\set ON_ERROR_STOP on
\copy (select id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at from auth.users where deleted_at is null) to 'tasima_users.csv' csv
\copy (select id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at from auth.identities where user_id in (select id from auth.users where deleted_at is null)) to 'tasima_identities.csv' csv
\copy public.user_roles to 'tasima_user_roles.csv' csv
\copy public.coaches to 'tasima_coaches.csv' csv
\copy public.students to 'tasima_students.csv' csv
\copy public.student_contacts to 'tasima_student_contacts.csv' csv
\copy public.student_requests to 'tasima_student_requests.csv' csv
\copy public.parent_links to 'tasima_parent_links.csv' csv
\copy public.custom_topics to 'tasima_custom_topics.csv' csv
\copy public.topic_videos to 'tasima_topic_videos.csv' csv
\copy public.topic_progress to 'tasima_topic_progress.csv' csv
\copy public.exams to 'tasima_exams.csv' csv
\copy public.exam_sections to 'tasima_exam_sections.csv' csv
\copy public.exam_schedule to 'tasima_exam_schedule.csv' csv
\copy public.study_plans to 'tasima_study_plans.csv' csv
\copy public.study_tasks to 'tasima_study_tasks.csv' csv
\copy public.homework to 'tasima_homework.csv' csv
