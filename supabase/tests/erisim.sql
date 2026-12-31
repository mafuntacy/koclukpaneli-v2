-- Erişim kurallarının testi. Boş bir yerel veritabanında çalışır: supabase/tests/calistir.sh
\set ON_ERROR_STOP on
create function pg_temp.login(u text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', u, false) $$;
create function pg_temp.beklenen(ad text, ok boolean) returns void language plpgsql as
  $$ begin if ok is not true then raise exception 'BAŞARISIZ: %', ad; end if; raise notice 'geçti: %', ad; end $$;
create function pg_temp.reddedilir(ad text, komut text) returns void language plpgsql as $$
begin
  begin execute komut; exception when others then raise notice 'geçti: % (%)', ad, sqlerrm; return; end;
  raise exception 'BAŞARISIZ, izin verildi: %', ad;
end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;

\set yonetici '00000000-0000-0000-0000-000000000001'
\set koc1 '00000000-0000-0000-0000-0000000000a1'
\set koc2 '00000000-0000-0000-0000-0000000000a2'
\set ogr1 '00000000-0000-0000-0000-0000000000b1'
\set ogr2 '00000000-0000-0000-0000-0000000000b2'
insert into auth.users(id) values (:'yonetici'), (:'koc1'), (:'koc2'), (:'ogr1'), (:'ogr2');
insert into public.user_roles values (:'yonetici', 'admin');
set role authenticated;

select pg_temp.login(:'koc2');
insert into public.coaches(user_id, display_name) values (:'koc2', 'Koç İki');
select pg_temp.login(:'koc1');
insert into public.coaches(user_id, display_name) values (:'koc1', 'Koç Bir');
select pg_temp.reddedilir('koç kendini onaylayamaz', format('update public.coaches set status=''approved'' where user_id=%L', :'koc1'));
select pg_temp.reddedilir('koç onay fonksiyonunu çağıramaz', format('select public.set_coach_status(%L,''approved'')', :'koc1'));
select pg_temp.reddedilir('onaysız koç öğrenci ekleyemez', format('insert into public.students(coach_id,full_name,exam_type) values (%L,''Ali Veli'',''EA'')', :'koc1'));

select pg_temp.login(:'yonetici');
select public.set_coach_status(:'koc1', 'approved'), public.set_coach_status(:'koc2', 'approved');

select pg_temp.login(:'koc1');
insert into public.students(coach_id, full_name, exam_type) values (:'koc1', 'Ali Veli', 'EA');
select id as s1 from public.students where full_name = 'Ali Veli' \gset
insert into public.student_contacts(student_id, parent_phone) values (:'s1', '000');
insert into public.study_plans(student_id, title, start_date, end_date) values (:'s1', 'P', current_date, current_date + 6);
insert into public.study_tasks(plan_id, task_date, subject, topic) select id, current_date, 'Mat', 'Kümeler' from public.study_plans;
select id as t1 from public.study_tasks \gset
insert into public.homework(student_id, subject, topic, due_date) values (:'s1', 'Mat', 'Kümeler', current_date + 1);
select id as h1 from public.homework \gset
insert into public.homework(student_id, subject, topic, due_date) values (:'s1', 'Mat', 'Eski', current_date - 3);
select id as h2 from public.homework where topic = 'Eski' \gset
select pg_temp.reddedilir('koç öğrenciye elle hesap bağlayamaz', format('update public.students set user_id=%L where id=%L', :'ogr2', :'s1'));

select pg_temp.login(:'ogr1');
select pg_temp.beklenen('bağlanmamış öğrenci kayıt göremez', (select count(*) from public.students) = 0);
insert into public.student_requests(user_id, coach_id, full_name, exam_type) values (:'ogr1', :'koc1', 'Ali Veli', 'EA');
select pg_temp.reddedilir('öğrenci kendini onaylayamaz', format('select public.approve_student_request(%L)', :'ogr1'));

select pg_temp.login(:'koc2');
select pg_temp.beklenen('başka koç öğrenciyi göremez', (select count(*) from public.students) = 0);
select pg_temp.beklenen('başka koç ödevi göremez', (select count(*) from public.homework) = 0);
select pg_temp.beklenen('başka koç isteği göremez', (select count(*) from public.student_requests) = 0);
select pg_temp.reddedilir('başka koç isteği onaylayamaz', format('select public.approve_student_request(%L)', :'ogr1'));
select pg_temp.reddedilir('başka koç ödev veremez', format('insert into public.homework(student_id,subject,topic,due_date) values (%L,''a'',''b'',current_date)', :'s1'));

select pg_temp.login(:'koc1');
select public.approve_student_request(:'ogr1', :'s1') = :'s1' as baglandi \gset
select pg_temp.beklenen('istek mevcut kayda bağlanır', :'baglandi');

select pg_temp.login(:'ogr1');
select pg_temp.beklenen('öğrenci kendi kaydını görür', (select count(*) from public.students) = 1);
select pg_temp.beklenen('öğrenci iletişim kaydını göremez', (select count(*) from public.student_contacts) = 0);
select public.log_study_task(:'t1', true, 20, 40);
select pg_temp.beklenen('öğrenci görevi tamamlar', (select completed and solved = 20 from public.study_tasks));
select public.submit_homework(:'h1', 30, 25);
select pg_temp.beklenen('öğrenci ödev teslim eder', (select solved = 30 and attempts = 1 from public.homework where id = :'h1'));
select pg_temp.reddedilir('süresi geçen ödev teslim edilemez', format('select public.submit_homework(%L,5)', :'h2'));
with d as (update public.homework set target_count = 1 returning 1) select count(*) = 0 as ok from d \gset
select pg_temp.beklenen('öğrenci ödevi değiştiremez', :'ok');
select pg_temp.reddedilir('öğrenci koç olamaz', format('insert into public.coaches(user_id,display_name) values (%L,''Sahte'')', :'ogr1'));

-- Denemeler
select public.save_exam(:'s1', 'tyt', 'Deneme 1', current_date - 1, '[{"key":"turkce","correct":30,"wrong":4},{"key":"matematik","correct":10,"wrong":0}]') as e1 \gset
select pg_temp.beklenen('öğrenci deneme girer', (select entered_by_student from public.exams where id = :'e1') and (select count(*) = 2 from public.exam_sections where exam_id = :'e1'));
select public.save_exam(:'s1', 'tyt', 'Deneme 1', current_date - 1, '[{"key":"turkce","correct":31,"wrong":3}]', null, null, :'e1');
select pg_temp.beklenen('düzenleme bölümleri değiştirir', (select count(*) = 1 and max(correct) = 31 from public.exam_sections where exam_id = :'e1'));
select pg_temp.reddedilir('eksi sayı girilemez', format('select public.save_exam(%L,''tyt'',''X'',current_date,''[{"key":"turkce","correct":-1,"wrong":0}]'')', :'s1'));
select pg_temp.reddedilir('ileri tarihli deneme girilemez', format('select public.save_exam(%L,''tyt'',''X'',current_date+5,''[{"key":"turkce","correct":1,"wrong":0}]'')', :'s1'));
select pg_temp.reddedilir('öğrenci konu durumunu değiştiremez', format('insert into public.topic_progress(student_id,topic_key,status) values (%L,''TYT|turkce|Paragraf'',''good'')', :'s1'));
select pg_temp.login(:'koc1');
insert into public.topic_progress(student_id, topic_key, status) values (:'s1', 'TYT|turkce|Paragraf', 'good');
select public.save_exam(:'s1', 'tyt', 'Koç denemesi', current_date, '[{"key":"turkce","correct":20,"wrong":0}]') as e2 \gset
select pg_temp.login(:'koc2');
select pg_temp.reddedilir('başka koç deneme giremez', format('select public.save_exam(%L,''tyt'',''X'',current_date,''[{"key":"turkce","correct":1,"wrong":0}]'')', :'s1'));
select pg_temp.login(:'ogr1');
select pg_temp.beklenen('öğrenci konu durumunu görür', (select count(*) = 1 from public.topic_progress));
select pg_temp.reddedilir('öğrenci koçun girdiği denemeyi değiştiremez', format('select public.save_exam(%L,''tyt'',''X'',current_date,''[{"key":"turkce","correct":1,"wrong":0}]'',null,null,%L)', :'s1', :'e2'));
delete from public.exams;
select pg_temp.beklenen('öğrenci yalnız kendi girdiğini siler', (select count(*) = 1 and bool_and(id = :'e2') from public.exams));

select pg_temp.login(:'ogr2');
select pg_temp.beklenen('başka öğrenci hiçbir şey göremez', (select count(*) from public.students) + (select count(*) from public.study_tasks) = 0);
select pg_temp.reddedilir('başka öğrenci görevi işaretleyemez', format('select public.log_study_task(%L,true)', :'t1'));

-- Veli bağlantısı
select pg_temp.login(:'koc2');
select pg_temp.reddedilir('başka koç veli bağlantısı açamaz', format('insert into public.parent_links(student_id) values (%L)', :'s1'));
select pg_temp.login(:'koc1');
insert into public.parent_links(student_id) values (:'s1');
select token as v1 from public.parent_links \gset
update public.study_tasks set note = 'GIZLINOT';
update public.homework set note = 'GIZLINOT';
select pg_temp.login(:'ogr1');
select pg_temp.beklenen('öğrenci veli bağlantısını göremez', (select count(*) = 0 from public.parent_links));

reset role; set role anon;
select pg_temp.login('');
select public.parent_summary(:'v1') as ozet \gset
select pg_temp.beklenen('veli özeti görür', (:'ozet'::jsonb->>'full_name') = 'Ali Veli' and jsonb_array_length(:'ozet'::jsonb->'tasks') = 1
  and (:'ozet'::jsonb->'tasks'->0->>'solved') = '20' and jsonb_array_length(:'ozet'::jsonb->'exams') = 1);
select pg_temp.beklenen('özette not, telefon ve kimlik yok', :'ozet' !~ 'GIZLINOT|phone|email|"id"|_id' and position(:'s1' in :'ozet') = 0);
select pg_temp.beklenen('hafta seçilir', (public.parent_summary(:'v1', current_date - 70)->'tasks') = '[]'::jsonb);
select pg_temp.beklenen('yanlış anahtar boş döner', public.parent_summary(gen_random_uuid()) is null and public.parent_summary(null) is null);
select pg_temp.reddedilir('girişsiz bağlantı listesi okunamaz', 'select * from public.parent_links');
reset role; set role authenticated;
select pg_temp.login(:'koc1');
update public.parent_links set token = gen_random_uuid();
reset role; set role anon;
select pg_temp.beklenen('yenilenince eski bağlantı çalışmaz', public.parent_summary(:'v1') is null);
select pg_temp.reddedilir('girişsiz erişim yok', 'select * from public.students');
reset role;
\echo TÜM ERİŞİM TESTLERİ GEÇTİ
