-- Eski veriyi yeni tablolara dönüştürür. YEREL veritabanında çalışır, canlı sisteme bağlanmaz.
-- Girdi: "eski" şeması (eski sitenin public tabloları) ve auth.users. Çıktı: yeni public tabloları.
-- Satır içeriği yazdırmaz; sonda yalnızca sayılar görünür.
\set ON_ERROR_STOP on
begin;

create function pg_temp.sayi(j jsonb, ust integer default 100000) returns integer language sql immutable as $$
  select case when j #>> '{}' ~ '^\s*-?\d{1,9}(\.\d+)?\s*$'
    then least(greatest(round((j #>> '{}')::numeric)::integer, 0), ust) end $$;
create function pg_temp.ondalik(j jsonb) returns numeric language sql immutable as $$
  select case when j #>> '{}' ~ '^\s*-?\d{1,9}(\.\d+)?\s*$' then (j #>> '{}')::numeric end $$;
create function pg_temp.tarih(t text) returns date language plpgsql immutable as $$
begin return case when t ~ '^\d{4}-\d{2}-\d{2}' then left(t, 10)::date end;
exception when others then return null; end $$;
create function pg_temp.zaman(t text) returns timestamptz language plpgsql stable as $$
begin return t::timestamptz; exception when others then return null; end $$;
create function pg_temp.dizi(j jsonb) returns jsonb language sql immutable as $$
  select case when jsonb_typeof(j) = 'array' then j else '[]' end $$;
create function pg_temp.nesne(j jsonb) returns jsonb language sql immutable as $$
  select case when jsonb_typeof(j) = 'object' then j else '{}' end $$;
create function pg_temp.metin(t text) returns text language sql immutable as $$ select nullif(trim(t), '') $$;

create temp table kontrol (sira serial, ad text, eski bigint, yeni bigint, aciklama text default '');

-- Koçlar ve yöneticiler ---------------------------------------------------
insert into public.coaches (user_id, display_name, status, created_at)
select p.user_id, case when length(trim(p.display_name)) >= 2 then left(trim(p.display_name), 100) else 'Koç ' || left(p.user_id::text, 4) end,
  p.status::public.approval_status, p.created_at
from eski.teacher_profiles p join auth.users u on u.id = p.user_id;
-- Profili olmayan ama listesi olan koç da taşınır.
insert into public.coaches (user_id, display_name, status)
select t.user_id, 'Koç ' || left(t.user_id::text, 4), 'pending' from eski.tracker_state t join auth.users u on u.id = t.user_id
where jsonb_array_length(pg_temp.dizi(t.data->'students')) > 0 on conflict do nothing;
insert into public.user_roles (user_id, role)
select r.user_id, 'admin' from eski.user_roles r join auth.users u on u.id = r.user_id where r.role::text = 'admin' on conflict do nothing;

-- Öğrenciler ---------------------------------------------------------------
create temp table og as
select distinct on (t.user_id, s->>'id') gen_random_uuid() as id, t.user_id as coach_id, s->>'id' as legacy_id, s as j,
  case when s->>'examType' in ('LGS','YDT','YDS','EA','SAY','SOZ') then s->>'examType' end as sinav,
  coalesce(pg_temp.zaman(s->>'createdAt'), now()) as created_at
from eski.tracker_state t join public.coaches c on c.user_id = t.user_id
cross join lateral jsonb_array_elements(pg_temp.dizi(t.data->'students')) with ordinality as x(s, n)
where pg_temp.metin(s->>'id') is not null
order by t.user_id, s->>'id', n;

-- Listede kaydı kalmamış bağlı öğrenci, bağlantı bilgisinden açılır.
insert into og
select gen_random_uuid(), l.teacher_user_id, l.student_record_id,
  jsonb_build_object('name', l.full_name, 'grade', l.grade), l.exam_type, l.created_at
from eski.student_links l join public.coaches c on c.user_id = l.teacher_user_id
where l.status = 'linked' and l.student_record_id is not null
  and not exists (select 1 from og where og.coach_id = l.teacher_user_id and og.legacy_id = l.student_record_id);

-- Aynı kayda birden çok hesap bağlıysa en son giriş yapılan hesap kalır; hepsinin ödev ve görev kayıtları öğrencide toplanır.
create temp table bag as
select l.teacher_user_id as coach_id, l.student_record_id as legacy_id, l.student_user_id as user_id
from eski.student_links l where l.status = 'linked' and l.student_record_id is not null;

create temp table hesap as
select distinct on (l.teacher_user_id, l.student_record_id) l.teacher_user_id as coach_id, l.student_record_id as legacy_id, l.student_user_id as user_id
from eski.student_links l join auth.users u on u.id = l.student_user_id
where l.status = 'linked' and l.student_record_id is not null
order by l.teacher_user_id, l.student_record_id, u.last_sign_in_at desc nulls last, l.created_at desc;

insert into public.students (id, coach_id, user_id, legacy_id, full_name, exam_type, grade, subject, level,
  target_net, tyt_target_net, ayt_target_net, topic_target, target_university, target_department, target_score, target_rank, created_at)
select og.id, og.coach_id, h.user_id, og.legacy_id,
  case when length(trim(og.j->>'name')) >= 2 then left(trim(og.j->>'name'), 100) else 'Adsız ' || left(og.id::text, 4) end,
  coalesce(og.sinav, 'YDT')::public.exam_type,
  case when og.j->>'grade' in ('8','9','10','11','12','Mezun') then og.j->>'grade' end,
  pg_temp.metin(og.j->>'subject'), pg_temp.metin(og.j->>'level'),
  pg_temp.ondalik(og.j->'targetNet'), pg_temp.ondalik(og.j->'tytTargetNet'), pg_temp.ondalik(og.j->'aytTargetNet'),
  pg_temp.sayi(og.j->'topicTarget'), pg_temp.metin(og.j->>'targetUniversity'), pg_temp.metin(og.j->>'targetDepartment'),
  pg_temp.ondalik(og.j->'targetScore'), pg_temp.sayi(og.j->'targetRank', 10000000), og.created_at
from og left join hesap h using (coach_id, legacy_id);

insert into public.student_contacts (student_id, student_phone, parent_name, parent_phone)
select id, pg_temp.metin(j->>'studentPhone'), pg_temp.metin(j->>'parentName'), pg_temp.metin(j->>'parentPhone') from og
where coalesce(pg_temp.metin(j->>'studentPhone'), pg_temp.metin(j->>'parentName'), pg_temp.metin(j->>'parentPhone')) is not null;

insert into public.parent_links (student_id, token)
select id, (j->>'parentToken')::uuid from og
where j->>'parentToken' ~* '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$' on conflict (token) do nothing;

insert into public.student_requests (user_id, coach_id, full_name, exam_type, grade, created_at)
select l.student_user_id, l.teacher_user_id, left(trim(l.full_name), 100), l.exam_type::public.exam_type,
  case when l.grade in ('8','9','10','11','12','Mezun') then l.grade end, l.created_at
from eski.student_links l join auth.users u on u.id = l.student_user_id join public.coaches c on c.user_id = l.teacher_user_id
where l.status = 'pending' and length(trim(l.full_name)) >= 2 and l.exam_type in ('LGS','YDT','YDS','EA','SAY','SOZ');

-- Konular ------------------------------------------------------------------
-- Eski İngilizce konu kimlikleri rastgeleydi; yeni anahtar "sınav|grup|başlık".
create temp table konu as
select distinct on (t.user_id, k->>'id') t.user_id as coach_id, k->>'id' as eski_key, k,
  coalesce((k->>'custom')::boolean, false) as ozel,
  case when coalesce((k->>'custom')::boolean, false) then k->>'id'
    else (k->>'exam') || '|' || (k->>'group') || '|' || (k->>'title') end as yeni_key
from eski.tracker_state t join public.coaches c on c.user_id = t.user_id
cross join lateral jsonb_array_elements(pg_temp.dizi(t.data->'topics')) k
where pg_temp.metin(k->>'id') is not null;

insert into public.custom_topics (coach_id, topic_key, title, topic_group, exam_type, subject, grade, track)
select coach_id, yeni_key, coalesce(pg_temp.metin(k->>'title'), 'Konu'), coalesce(pg_temp.metin(k->>'group'), 'Diğer'),
  (k->>'exam')::public.exam_type, pg_temp.metin(k->>'subject'), pg_temp.metin(k->>'grade'),
  case when k->>'track' in ('TYT', 'AYT') then k->>'track' end
from konu where ozel and k->>'exam' in ('LGS','YDT','YDS','EA','SAY','SOZ');

insert into public.topic_videos (coach_id, topic_key, url)
select t.user_id, coalesce(konu.yeni_key, v.key), v.value
from eski.tracker_state t join public.coaches c on c.user_id = t.user_id
cross join lateral jsonb_each_text(pg_temp.nesne(t.data->'topicVideos')) v
left join konu on konu.coach_id = t.user_id and konu.eski_key = v.key
where v.value ~ '^https://' on conflict do nothing;

insert into public.topic_progress (student_id, topic_key, status, note, updated_at)
select distinct on (og.id, coalesce(konu.yeni_key, p.key)) og.id, coalesce(konu.yeni_key, p.key),
  (case when p.value->>'status' in ('learning','good','mastered') then p.value->>'status' else 'not-started' end)::public.topic_status,
  pg_temp.metin(p.value->>'note'), coalesce(pg_temp.zaman(p.value->>'updatedAt'), og.created_at)
from og cross join lateral jsonb_each(pg_temp.nesne(og.j->'progress')) p
left join konu on konu.coach_id = og.coach_id and konu.eski_key = p.key
where jsonb_typeof(p.value) = 'object'
order by og.id, coalesce(konu.yeni_key, p.key), pg_temp.zaman(p.value->>'updatedAt') desc nulls last;

-- Denemeler ----------------------------------------------------------------
create temp table den as
select gen_random_uuid() as id, og.id as student_id, x.tur as liste, e as j, n,
  case x.tur
    when 'exams' then case when e->>'examKind' = 'YDS' then 'yds' when e->>'examKind' = 'YOKDIL' then 'yokdil'
      when og.sinav = 'LGS' then 'lgs' when og.sinav in ('EA','SAY','SOZ') then 'genel' else 'ydt' end
    when 'tytExams' then 'tyt' when 'aytExams' then 'ayt' when 'kazanimExams' then 'kazanim' else 'brans' end as kind,
  coalesce(pg_temp.metin(e->>'id'), 'sira') || case when row_number() over (partition by og.id, x.tur, coalesce(pg_temp.metin(e->>'id'), 'sira') order by n) > 1
    then '#' || n else '' end as legacy_id,
  case x.tur when 'exams' then pg_temp.nesne(e->'parts') when 'bransExams' then '{}'::jsonb else pg_temp.nesne(e->'sections') end as bolum,
  case x.tur when 'exams' then e when 'bransExams' then '{}'::jsonb else pg_temp.nesne(e->'summary') end as ozet,
  og.created_at as og_created
from og cross join (values ('exams'), ('tytExams'), ('aytExams'), ('kazanimExams'), ('bransExams')) x(tur)
cross join lateral jsonb_array_elements(pg_temp.dizi(og.j->x.tur)) with ordinality as y(e, n)
where jsonb_typeof(e) = 'object';

create temp table bol as
select d.id as exam_id, b.key, coalesce(pg_temp.sayi(b.value->'correct'), 0) as correct, coalesce(pg_temp.sayi(b.value->'wrong'), 0) as wrong
from den d cross join lateral jsonb_each(d.bolum) b where jsonb_typeof(b.value) = 'object'
union all
select id, coalesce(pg_temp.metin(j->>'branch'), 'bilinmiyor'), coalesce(pg_temp.sayi(j->'correct'), 0), coalesce(pg_temp.sayi(j->'wrong'), 0)
from den where liste = 'bransExams';
-- Eski site, ders ayrıntısı girilmişse aynı testin eski toplu satırını saymıyordu.
delete from bol b where b.key = 'sosyal' and exists (select 1 from bol x where x.exam_id = b.exam_id and x.key in ('tyt-tarih','tyt-cografya','tyt-felsefe','tyt-din'));
delete from bol b where b.key = 'fen' and exists (select 1 from bol x where x.exam_id = b.exam_id and x.key in ('tyt-fizik','tyt-kimya','tyt-biyoloji'));

insert into public.exams (id, student_id, legacy_id, kind, name, exam_date, correct, wrong, blank, total, note, entered_by_student)
select d.id, d.student_id, d.legacy_id, d.kind, coalesce(left(pg_temp.metin(d.j->>'name'), 150), 'Deneme'),
  coalesce(pg_temp.tarih(d.j->>'date'), d.og_created::date),
  -- Özet yalnızca İngilizce/genel denemede ya da bölümü olmayan denemede geçerlidir.
  case when d.liste = 'exams' or not exists (select 1 from bol where exam_id = d.id) then pg_temp.sayi(d.ozet->'correct') end,
  case when d.liste = 'exams' or not exists (select 1 from bol where exam_id = d.id) then pg_temp.sayi(d.ozet->'wrong') end,
  case when d.liste = 'exams' or not exists (select 1 from bol where exam_id = d.id) then pg_temp.sayi(d.ozet->'blank') end,
  nullif(pg_temp.sayi(case when d.liste = 'bransExams' then d.j->'questions' else d.ozet->'total' end), 0),
  pg_temp.metin(d.j->>'note'), coalesce(d.j->>'source' = 'student', false)
from den d;
insert into public.exam_sections (exam_id, section_key, correct, wrong) select exam_id, key, correct, wrong from bol;

insert into public.exam_schedule (student_id, legacy_id, exam_date, kind, name, coach_status, marked_solved)
select distinct on (og.id, e->>'id') og.id, e->>'id', pg_temp.tarih(e->>'date'), coalesce(e->>'kind', 'Genel'), coalesce(pg_temp.metin(e->>'name'), 'Deneme'),
  case when og.j->'examStatusOverrides'->>(e->>'id') in ('solved', 'missed') then og.j->'examStatusOverrides'->>(e->>'id') end,
  coalesce(og.j->'studentSolvedExams'->>(e->>'id') = 'true', false)
from og cross join lateral jsonb_array_elements(pg_temp.dizi(og.j->'examSchedule')) e
where pg_temp.metin(e->>'id') is not null and pg_temp.tarih(e->>'date') is not null
order by og.id, e->>'id';

-- Programlar ---------------------------------------------------------------
create temp table prog as
select distinct on (og.id, p->>'id') gen_random_uuid() as id, og.id as student_id, og.coach_id, og.legacy_id as og_legacy, p->>'id' as legacy_id, p as j,
  coalesce(pg_temp.tarih(p->>'startDate'), pg_temp.tarih(p->>'createdAt'), og.created_at::date) as bas
from og cross join lateral (
  select e, n from jsonb_array_elements(pg_temp.dizi(og.j->'studyPlans')) with ordinality as a(e, n)
  union all select og.j->'studyPlan', 100000 where jsonb_typeof(og.j->'studyPlan') = 'object') x(p, n)
where pg_temp.metin(p->>'id') is not null
order by og.id, p->>'id', n;

insert into public.study_plans (id, student_id, legacy_id, title, mode, start_date, end_date, created_at)
select id, student_id, legacy_id, coalesce(pg_temp.metin(j->>'title'), case j->>'mode' when 'tyt' then 'TYT Programı' when 'mix' then 'Karma Program' else 'Çalışma Programı' end),
  case when j->>'mode' in ('tyt', 'field', 'mix') then j->>'mode' end, bas,
  greatest(bas, coalesce(pg_temp.tarih(j->>'endDate'), bas + greatest(coalesce(pg_temp.sayi(j->'weeks', 104), 1), 1) * 7 - 1)),
  coalesce(pg_temp.zaman(j->>'createdAt'), bas::timestamptz)
from prog;

create temp table gunluk as
select distinct on (b.coach_id, b.legacy_id, l.plan_id, l.task_id) b.coach_id, b.legacy_id, l.plan_id, l.task_id, l.completed, l.solved, l.minutes, l.updated_at
from eski.task_logs l join bag b on b.user_id = l.student_user_id
order by b.coach_id, b.legacy_id, l.plan_id, l.task_id, l.completed desc, l.updated_at desc;

insert into public.study_tasks (plan_id, legacy_id, task_date, subject, topic, topic_minutes, question_minutes, question_count, review_minutes, note, completed, solved, minutes, updated_at)
select prog.id,
  coalesce(pg_temp.metin(t->>'id'), 'sira') || case when row_number() over (partition by prog.id, coalesce(pg_temp.metin(t->>'id'), 'sira') order by n) > 1 then '#' || n else '' end,
  coalesce(pg_temp.tarih(t->>'date'), prog.bas + (coalesce(pg_temp.sayi(t->'week', 104), 1) - 1) * 7 + coalesce(pg_temp.sayi(t->'day', 7), 1) - 1),
  coalesce(t->>'subject', ''), coalesce(t->>'topic', ''),
  coalesce(pg_temp.sayi(t->'topicMinutes'), 0), coalesce(pg_temp.sayi(t->'questionMinutes'), 0),
  coalesce(pg_temp.sayi(t->'questionCount'), 0), coalesce(pg_temp.sayi(t->'reviewMinutes'), 0), pg_temp.metin(t->>'note'),
  coalesce(t->>'completed' = 'true', false) or coalesce(l.completed, false),
  case when l.solved is not null then least(greatest(l.solved, 0), 5000) end, case when l.minutes is not null then least(greatest(l.minutes, 0), 10000) end, coalesce(l.updated_at, now())
from prog cross join lateral jsonb_array_elements(pg_temp.dizi(prog.j->'tasks')) with ordinality as x(t, n)
left join gunluk l on l.coach_id = prog.coach_id and l.legacy_id = prog.og_legacy and l.plan_id = prog.legacy_id and l.task_id = t->>'id'
where jsonb_typeof(t) = 'object';

insert into public.homework (id, student_id, subject, topic, target_count, due_date, note, solved, minutes, attempts, submitted_at, created_at)
select w.id, s.id, w.subject, w.topic, nullif(greatest(w.target_count, 0), 0), w.due_date, w.note,
  case when w.solved is not null then least(greatest(w.solved, 0), 5000) end, case when w.minutes is not null then least(greatest(w.minutes, 0), 10000) end, w.attempts, w.submitted_at, w.created_at
from eski.homework w join bag b on b.user_id = w.student_user_id
join public.students s on s.coach_id = b.coach_id and s.legacy_id = b.legacy_id;

-- Kontrol: yalnızca sayılar --------------------------------------------------
insert into kontrol (ad, eski, yeni, aciklama)
select 'Koç', (select count(*) from eski.teacher_profiles), (select count(*) from public.coaches), 'fark: giriş hesabı silinmiş koç'
union all select 'Yönetici', (select count(*) from eski.user_roles where role::text = 'admin'), (select count(*) from public.user_roles), ''
union all select 'Öğrenci', (select sum(jsonb_array_length(pg_temp.dizi(data->'students'))) from eski.tracker_state), (select count(*) from public.students), 'yeni fazlaysa: listede olmayan bağlı öğrenci'
union all select 'Hesabı bağlı öğrenci', (select count(*) from eski.student_links where status = 'linked'), (select count(*) from public.students where user_id is not null), 'fark: aynı öğrenciye bağlı fazladan hesap ya da silinmiş hesap'
union all select 'Bekleyen istek', (select count(*) from eski.student_links where status = 'pending'), (select count(*) from public.student_requests), ''
union all select 'Deneme', (select count(*) from den), (select count(*) from public.exams), ''
union all select 'Aktarılmamış öğrenci denemesi', (select count(*) from eski.student_exam_submissions where not imported), 0, 'eski sitede de koç listesine girmemiş'
union all select 'Konu durumu', (select count(*) from og, jsonb_each(pg_temp.nesne(og.j->'progress'))), (select count(*) from public.topic_progress), ''
union all select 'Eşleşmeyen konu anahtarı', 0, (select count(*) from public.topic_progress where topic_key not like '%|%' and topic_key not in (select topic_key from public.custom_topics)), 'silinmiş konular; kayıt saklanır'
union all select 'Program', (select count(*) from prog), (select count(*) from public.study_plans), ''
union all select 'Program görevi', (select sum(jsonb_array_length(pg_temp.dizi(j->'tasks'))) from prog), (select count(*) from public.study_tasks), ''
union all select 'Ödev', (select count(*) from eski.homework), (select count(*) from public.homework), 'fark: bağlı öğrencisi kalmamış ödev'
union all select 'Veli bağlantısı', (select count(*) from og where pg_temp.metin(j->>'parentToken') is not null), (select count(*) from public.parent_links), ''
union all select 'Tarihi okunamayan deneme', 0, (select count(*) from den where pg_temp.tarih(j->>'date') is null), 'öğrencinin kayıt tarihi yazıldı'
union all select 'Sınavı okunamayan öğrenci', 0, (select count(*) from og where sinav is null), 'YDT yazıldı';

-- Her denemenin neti eski kuralla yeniden hesaplanır (LGS dışında birebir aynı olmalı).
with yeni as (
  select e.id, e.kind, coalesce(
    case when e.kind in ('yds','yokdil') then e.correct else e.correct - coalesce(e.wrong, 0) / 4.0 end,
    (select sum(b.correct - b.wrong / 4.0) from public.exam_sections b where b.exam_id = e.id), 0) as net from public.exams e),
eski_net as (
  select d.id, case
    when d.liste in ('exams', 'bransExams') then coalesce(pg_temp.ondalik(d.j->'correct'), 0) - case when d.kind in ('yds','yokdil') then 0 else coalesce(pg_temp.ondalik(d.j->'wrong'), 0) / 4 end
    when d.bolum = '{}' then coalesce(pg_temp.ondalik(d.ozet->'correct'), 0) - coalesce(pg_temp.ondalik(d.ozet->'wrong'), 0) / 4
    else (select coalesce(sum(coalesce(pg_temp.ondalik(b.value->'correct'), 0) - coalesce(pg_temp.ondalik(b.value->'wrong'), 0) / 4), 0) from jsonb_each(d.bolum) b
      where not (b.key = 'sosyal' and d.bolum ?| array['tyt-tarih','tyt-cografya','tyt-felsefe','tyt-din'])
        and not (b.key = 'fen' and d.bolum ?| array['tyt-fizik','tyt-kimya','tyt-biyoloji'])) end as net from den d)
insert into kontrol (ad, eski, yeni, aciklama)
select 'Neti farklı çıkan deneme', 0, count(*) filter (where abs(y.net - e.net) > 0.001), 'sıfır olmalı' from yeni y join eski_net e using (id);

select ad, eski, yeni, case when eski is distinct from yeni then 'BAK' else '' end as durum, aciklama from kontrol order by sira;
commit;
