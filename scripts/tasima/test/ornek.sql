-- Uydurma eski veri. Gerçek kişi yoktur.
create schema eski;
create table eski.tracker_state (user_id uuid primary key, data jsonb, updated_at timestamptz default now());
create table eski.user_roles (user_id uuid, role text);
create table eski.teacher_profiles (user_id uuid primary key, display_name text, status text, created_at timestamptz default now());
create table eski.student_links (student_user_id uuid primary key, full_name text, exam_type text, grade text, teacher_user_id uuid, student_record_id text, status text, created_at timestamptz default now());
create table eski.student_exam_submissions (id uuid, imported boolean);
create table eski.task_logs (student_user_id uuid, teacher_user_id uuid, plan_id text, task_id text, completed boolean, solved int, minutes int, updated_at timestamptz default now());
create table eski.homework (id uuid primary key default gen_random_uuid(), teacher_user_id uuid, student_user_id uuid, subject text, topic text, target_count int, due_date date, note text, solved int, minutes int, submitted_at timestamptz, created_at timestamptz default now(), attempts int default 0);
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-0000000000b1'), ('00000000-0000-0000-0000-0000000000b2'), ('00000000-0000-0000-0000-0000000000b3'), ('00000000-0000-0000-0000-0000000000c1'), ('00000000-0000-0000-0000-0000000000c2');
update auth.users set last_sign_in_at = '2026-12-01' where id = '00000000-0000-0000-0000-0000000000b1';
update auth.users set email = 'ayni@example.com' where id = '00000000-0000-0000-0000-0000000000c2';
insert into auth.identities (id, provider_id, user_id, provider) values (gen_random_uuid(), 'x', '00000000-0000-0000-0000-0000000000c2', 'google'), (gen_random_uuid(), 'y', '00000000-0000-0000-0000-0000000000b1', 'google');
insert into eski.teacher_profiles values ('00000000-0000-0000-0000-00000000000a', 'Örnek Koç', 'approved');
insert into eski.user_roles values ('00000000-0000-0000-0000-00000000000a', 'admin');
insert into eski.student_links values
 ('00000000-0000-0000-0000-0000000000b1', 'Öğrenci Bir', 'EA', '11', '00000000-0000-0000-0000-00000000000a', 's1', 'linked'),
 ('00000000-0000-0000-0000-0000000000b2', 'Öğrenci Kayıp', 'YDT', '12', '00000000-0000-0000-0000-00000000000a', 's9', 'linked'),
 ('00000000-0000-0000-0000-0000000000b3', 'Öğrenci Bekleyen', 'LGS', '8', '00000000-0000-0000-0000-00000000000a', null, 'pending');
insert into eski.student_links values ('00000000-0000-0000-0000-0000000000c1', 'Öğrenci Bir', 'EA', '11', '00000000-0000-0000-0000-00000000000a', 's1', 'linked', now() + interval '1 day');
insert into eski.tracker_state values ('00000000-0000-0000-0000-00000000000a', '{
 "topics":[{"id":"modals-ab12","title":"Modals","group":"Yapılar","kind":"grammar","exam":"YDT"},
           {"id":"ozel-konu-x1y2","title":"Özel Konu","group":"Diğer","kind":"grammar","exam":"YDT","custom":true}],
 "topicVideos":{"modals-ab12":"https://youtu.be/ornek","TYT|turkce|Paragraf":"https://youtu.be/ornek2"},
 "students":[
  {"id":"s1","name":"Öğrenci Bir","examType":"EA","grade":"11","createdAt":"2026-09-01T10:00:00Z","parentPhone":"000","parentToken":"11111111-2222-3333-4444-555555555555","targetNet":"70.5",
   "progress":{"TYT|turkce|Paragraf":{"status":"mastered","updatedAt":"2026-10-01T00:00:00Z"}},
   "exams":[{"id":"e0","name":"Genel","date":"2026-10-01","correct":50,"wrong":8,"blank":2,"total":60}],
   "tytExams":[{"id":"t1","name":"TYT 1","date":"2026-10-05","source":"student","sections":{"turkce":{"correct":30,"wrong":4},"sosyal":{"correct":10,"wrong":0},"tyt-tarih":{"correct":3,"wrong":1}}},
               {"id":"t1","name":"Aynı kimlik","date":"","sections":{"fen":{"correct":8,"wrong":4}}},
               {"id":"t2","name":"Özet","date":"2026-10-06","sections":{},"summary":{"correct":60,"wrong":20,"blank":40,"total":120}}],
   "bransExams":[{"id":"b1","date":"2026-10-07","name":"Mat","branch":"tyt-matematik","questions":30,"correct":20,"wrong":4}],
   "examSchedule":[{"id":"c1","date":"2026-11-01","kind":"TYT","name":"Takvim"}],"studentSolvedExams":{"c1":true},
   "studyPlans":[{"id":"p1","createdAt":"2026-10-01T00:00:00Z","weeks":2,"mode":"tyt","tasks":[
      {"id":"g1","week":1,"day":1,"subject":"Mat","topic":"Kümeler","topicMinutes":30,"questionMinutes":20,"questionCount":15,"reviewMinutes":0,"completed":false},
      {"id":"g2","week":2,"day":3,"subject":"Türkçe","topic":"Paragraf","topicMinutes":0,"questionMinutes":20,"questionCount":15,"reviewMinutes":0,"completed":true}]}],
   "studyPlan":{"id":"p1","createdAt":"2026-10-01T00:00:00Z","weeks":2,"tasks":[]}},
  {"id":"s2","name":"Öğrenci İki","examType":"YDT","grade":"12","createdAt":"2026-09-01T10:00:00Z",
   "progress":{"modals-ab12":{"status":"good"},"ozel-konu-x1y2":{"status":"learning"},"silinmis-zz99":{"status":"good"}},
   "exams":[{"id":"y1","name":"YDT 1","date":"2026-10-01","correct":60,"wrong":20,"blank":0,"total":80,"parts":{"vocab":{"correct":3,"wrong":2}}},
            {"id":"y2","name":"YÖKDİL","date":"2026-10-02","correct":60,"wrong":20,"blank":0,"total":80,"examKind":"YOKDIL"}]},
  {"id":"s3","name":"Öğrenci Üç","examType":"LGS","grade":"8","createdAt":"2026-09-01T10:00:00Z","progress":{},"exams":[{"id":"l1","name":"LGS","date":"2026-10-01","correct":15,"wrong":3,"blank":2,"total":20}]}]}');
insert into eski.task_logs values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000a', 'p1', 'g1', true, 12, 25);
insert into eski.homework (teacher_user_id, student_user_id, subject, topic, target_count, due_date) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000b1', 'Mat', 'Kümeler', 0, '2026-10-10');
insert into eski.homework (teacher_user_id, student_user_id, subject, topic, due_date) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'Mat', 'İkinci hesap', '2026-10-11');
insert into eski.student_exam_submissions values (gen_random_uuid(), true);
