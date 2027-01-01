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
-- Öğrenci ekranı
reset role; set role authenticated;
select pg_temp.login(:'koc1');
insert into public.exam_schedule(student_id, exam_date, kind, name) values (:'s1', current_date - 1, 'TYT', 'Takvim');
select id as es1 from public.exam_schedule \gset
insert into public.homework(student_id, subject, topic, due_date) values (:'s1', 'Mat', 'Yarın', (now() at time zone 'Europe/Istanbul')::date + 1);
select pg_temp.reddedilir('koç ölçülen rozeti elle veremez', format('insert into public.student_badges(student_id,badge_id) values (%L,''q100'')', :'s1'));
insert into public.student_badges(student_id, badge_id) values (:'s1', 'class_messi');
insert into public.students(coach_id, full_name, exam_type) values (:'koc1', 'Ayşe Kaya', 'EA'), (:'koc1', 'Başka Alan', 'SAY');
select pg_temp.login(:'ogr1');
select pg_temp.beklenen('ödev ve özel rozet bildirimi gelir', (select count(*) filter (where kind = 'odev') >= 1 and count(*) filter (where kind = 'rozet') = 1 from public.notifications));
select public.student_checkin() as yeni \gset
select pg_temp.beklenen('ilk girişte rozetler kazanılır', :'yeni'::jsonb @> '[{"id":"first_task"},{"id":"first_exam"},{"id":"first_hw"}]' and not :'yeni'::jsonb @> '[{"id":"q100"}]');
select pg_temp.beklenen('ikinci çağrı yeni rozet vermez', public.student_checkin() = '[]'::jsonb);
select pg_temp.beklenen('sayılar doğru', public.student_stats(:'s1') @> '{"streak":1,"solved":50,"minutes":65,"tasks_done":1,"homework_done":1,"homework_full":1,"exams":1}');
select pg_temp.reddedilir('öğrenci kendine rozet veremez', format('insert into public.student_badges(student_id,badge_id) values (%L,''class_diva'')', :'s1'));
select pg_temp.reddedilir('dönem dışında başvurdum denemez', format('insert into public.exam_applications(student_id) values (%L)', :'s1'));
select pg_temp.reddedilir('öğrenci giriş günü ekleyemez', format('insert into public.student_login_days values (%L,current_date-5)', :'s1'));
select pg_temp.reddedilir('iç fonksiyonlar çağrılamaz', format('select public.notify_user(%L,''x'',''x'',''x'',''x'',''x'')', :'ogr1'));
insert into public.vocabulary(student_id, word, meaning) values (:'s1', 'Abandon', 'terk etmek');
select pg_temp.reddedilir('aynı kelime iki kez eklenmez', format('insert into public.vocabulary(student_id,word,meaning) values (%L,'' abandon '',''x'')', :'s1'));
select pg_temp.reddedilir('kelime seviyesi elle yazılamaz', 'update public.vocabulary set level = 5');
select id as k1 from public.vocabulary \gset
select public.review_word(:'k1', true), public.review_word(:'k1', true);
select pg_temp.beklenen('kelime günde bir kez ilerler', (select level = 2 and next_review = (now() at time zone 'Europe/Istanbul')::date + 3 from public.vocabulary)
  and (select count(*) = 1 from public.vocabulary_reviews));
select public.mark_scheduled_exam(:'es1', true);
select pg_temp.beklenen('takvimdeki deneme işaretlenir', (select marked_solved from public.exam_schedule));
select pg_temp.beklenen('ligde yalnız kendi sınıfı var, başkasının kimliği yok', (select count(*) = 2 and count(student_id) = 0 and bool_or(mine and place = 1 and vocab = 1.7) from public.league(:'s1')));
update public.notifications set read_at = now();
select pg_temp.beklenen('okundu işaretlenir', (select bool_and(read_at is not null) from public.notifications));
select pg_temp.login(:'ogr2');
select pg_temp.beklenen('başkasının bildirimi, kelimesi, rozeti görünmez', (select count(*) from public.notifications) + (select count(*) from public.vocabulary) + (select count(*) from public.student_badges) = 0);
select pg_temp.reddedilir('başkasının ligi görünmez', format('select * from public.league(%L)', :'s1'));
select pg_temp.reddedilir('başkasının sayıları görünmez', format('select public.student_stats(%L)', :'s1'));
select pg_temp.reddedilir('başkasının kelimesi tekrar edilemez', format('select public.review_word(%L,true)', :'k1'));
select pg_temp.login(:'koc1');
select pg_temp.beklenen('koça rozet bildirimi gider', (select count(*) = 1 from public.notifications where kind = 'rozet'));
select pg_temp.beklenen('koç kendi öğrencilerinin durumunu görür', (select count(*) = 3 and max(last_login) is not null from public.coach_overview()));
update public.topic_progress set status = 'mastered';
select pg_temp.login(:'koc2');
select pg_temp.beklenen('başka koçun listesi boş', (select count(*) = 0 from public.coach_overview()));
select pg_temp.reddedilir('koç öğrenci yerine tekrar edemez', 'select public.review_topic(''TYT|turkce|Paragraf'')');
select pg_temp.login(:'ogr1');
select public.review_topic('TYT|turkce|Paragraf');
select pg_temp.beklenen('konu tekrarı sayılır', (select reviews = 1 from public.topic_progress));
select pg_temp.login(:'koc1');
update public.students set league_hidden = true where full_name = 'Ayşe Kaya';
select pg_temp.beklenen('gizlenen öğrenci ligde yok, koç kimliği görür', (select count(*) = 1 and count(student_id) = 1 from public.league(:'s1', current_date)));
reset role;
update public.exam_calendar set starts_at = now() - interval '1 day', ends_at = now() + interval '3 days', year = public.yks_year(null) where key = 'YKS_BASVURU';
select public.daily_reminders(), public.daily_reminders();
select pg_temp.beklenen('günlük hatırlatma bir kez gider', (select count(*) filter (where ref like 'odev-gun:%') >= 1 and count(*) filter (where kind = 'basvuru') = 1 from public.notifications where user_id = :'ogr1'));
set role authenticated;
select pg_temp.login(:'ogr1');
insert into public.exam_applications(student_id) values (:'s1');
select pg_temp.beklenen('dönem içinde başvurdum denir', (select count(*) = 1 from public.exam_applications));
-- Deneme hatırlatmaları: sabit bir günde (2030-03-09 cumartesi), Türkiye saatiyle
reset role;
insert into public.exam_schedule(student_id, exam_date, kind, name) values (:'s1', '2030-03-09', 'YDT', '2018 YDT'), (:'s1', '2030-03-10', 'YDT', '2023 YDT');
create function pg_temp.haber(u uuid) returns text language sql as
  $$ select coalesce(string_agg(title || '=' || body, '|' order by title, body), '') from public.notifications where user_id = u and (ref like 'takvim:%' or ref like 'sonuc-%') $$;
select public.exam_reminders('2030-03-08 23:30+03'), public.exam_reminders('2030-03-09 08:00+03');
select pg_temp.beklenen('gece haber gitmez', pg_temp.haber(:'ogr1') = '');
select public.exam_reminders('2030-03-09 13:00+03');
select pg_temp.beklenen('öğleden sonra yalnız yarınki haber verilir', pg_temp.haber(:'ogr1') = 'Yarın denemen var=2023 YDT');
select public.exam_reminders('2030-03-09 09:00+03'), public.exam_reminders('2030-03-10 09:00+03');
select pg_temp.beklenen('kaçan deneme sabah bugün diye gider, ertesi gün sonuç istenir, aynı deneme iki kez haber verilmez',
  pg_temp.haber(:'ogr1') = 'Bugün denemen var=2018 YDT|Deneme sonucunu girmeyi unutma=2018 YDT: doğru ve yanlış sayılarını gir, koçun netini görsün.|Yarın denemen var=2023 YDT');
select pg_temp.beklenen('koça sabah gitmez', pg_temp.haber(:'koc1') = '');
-- "Çözdüm" işareti sonuç sayılmaz; 2018'in sonucu 2023'ün yerine geçmez.
update public.exam_schedule set marked_solved = true where name in ('2018 YDT', '2023 YDT');
select public.exam_reminders('2030-03-10 20:00+03'), public.exam_reminders('2030-03-10 21:00+03');
select pg_temp.beklenen('koça akşam liste bir kez gider', pg_temp.haber(:'koc1') = 'Dünkü denemenin sonucunu girmeyenler=Ali Veli (2018 YDT)');
insert into public.exams(student_id, kind, name, exam_date) values (:'s1', 'ydt', 'ydt 2018', '2030-03-10');
select pg_temp.beklenen('sonuç yalnız kendi sınavını kapatır', (select string_agg(name, ',') = '2023 YDT' from public.scheduled_exams_without_result('2030-03-09', '2030-03-10')));
update public.exam_schedule set coach_status = 'missed' where name = '2023 YDT';
select pg_temp.beklenen('koçun kararı hatırlatmayı durdurur', (select count(*) = 0 from public.scheduled_exams_without_result('2030-03-09', '2030-03-10')));
delete from public.notifications where ref like 'takvim:%' or ref like 'sonuc-%';
delete from public.exams where name = 'ydt 2018';
delete from public.exam_schedule where exam_date > '2030-01-01';
set role authenticated;
select pg_temp.login(:'koc1');
insert into public.exam_schedule(student_id, exam_date, kind, name, marked_solved) values (:'s1', (now() at time zone 'Europe/Istanbul')::date - 1, 'LGS', 'Eksik', true);
select pg_temp.beklenen('koç eksik sonucu görür, işaret de görünür', (select count(*) = 1 and bool_and(marked_solved) and bool_and(full_name = 'Ali Veli') from public.missing_exam_results()));
select pg_temp.login(:'koc2');
select pg_temp.beklenen('başka koç eksik sonucu görmez', (select count(*) = 0 from public.missing_exam_results()));
select pg_temp.login(:'ogr1');
select pg_temp.reddedilir('öğrenci hatırlatma çalıştıramaz', 'select public.exam_reminders()');
select pg_temp.reddedilir('bütün eksikler tarayıcıdan okunamaz', 'select * from public.scheduled_exams_without_result(current_date - 9, current_date)');
-- Bildirim teslimi, hazır plan, toplu deneme, dosyalar
set role authenticated;
select pg_temp.login(:'ogr1');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/a', 'k', 'a');
select pg_temp.reddedilir('bilinmeyen adrese bildirim kaydedilmez', 'select public.save_push_subscription(''https://evil.example/x'', ''k'', ''a'')');
select pg_temp.reddedilir('gönderim anahtarı okunamaz', 'select * from public.delivery_config');
select pg_temp.reddedilir('bekleyen bildirimler tarayıcıdan alınamaz', 'select public.claim_deliveries()');
select pg_temp.reddedilir('öğrenci program kuramaz', format('select public.create_plan(array[%L]::uuid[], ''P'', current_date, current_date, ''[{"task_date":"%s","subject":"a","topic":"b"}]'')', :'s1', current_date));
select pg_temp.beklenen('bildirim durumu okunur', (select (public.notification_status()->>'email')::boolean));
insert into public.notification_settings values (:'ogr1', false);
select pg_temp.beklenen('e-posta ayarı kapanır', not (select (public.notification_status()->>'email')::boolean));
select pg_temp.reddedilir('başkasının ayarı değişmez', format('insert into public.notification_settings values (%L, false)', :'ogr2'));
select pg_temp.reddedilir('öğrenci dosya ekleyemez', format('insert into public.student_files(student_id,title,path,size) values (%L,''a'',''%s/a.pdf'',1)', :'s1', :'s1'));
select pg_temp.reddedilir('öğrenci depoya yükleyemez', format('insert into storage.objects(bucket_id,name) values (''ogrenci-dosyalari'',''%s/a.pdf'')', :'s1'));
select pg_temp.login(:'ogr2');
select pg_temp.beklenen('başkasının cihazı görünmez', (select count(*) = 0 from public.push_subscriptions));
select pg_temp.login(:'koc1');
select public.create_plan(array[:'s1']::uuid[], 'Hazır', current_date, current_date + 1, jsonb_build_array(
  jsonb_build_object('task_date', current_date, 'subject', 'TYT Türkçe', 'topic', 'İlk', 'question_count', 20), jsonb_build_object('task_date', current_date + 1, 'subject', 'Deneme', 'topic', 'İkinci'))) as planlar \gset
select pg_temp.beklenen('hazır plan görevleriyle kurulur', (select string_agg(topic || question_count, ',' order by legacy_id) = 'İlk20,İkinci0' from public.study_tasks where plan_id = (:'planlar'::uuid[])[1]));
select pg_temp.reddedilir('program dışı tarih kabul edilmez', format('select public.create_plan(array[%L]::uuid[], ''P'', current_date, current_date, ''[{"task_date":"2020-01-01","subject":"a","topic":"b"}]'')', :'s1'));
select pg_temp.beklenen('toplu deneme kaydedilir', public.save_exams('tyt', 'Toplu', current_date, null, jsonb_build_array(jsonb_build_object('student_id', :'s1', 'sections', '[{"key":"turkce","correct":30,"wrong":4}]'::jsonb))) = 1);
select pg_temp.reddedilir('toplu denemede biri hatalıysa hiçbiri kaydedilmez', format('select public.save_exams(''tyt'', ''Yarım'', current_date, null, ''[{"student_id":"%s","sections":[{"key":"turkce","correct":3,"wrong":4}]},{"student_id":"%s","sections":[]}]'')', :'s1', :'s1'));
select pg_temp.beklenen('yarım kayıt kalmaz', (select count(*) = 0 from public.exams where name = 'Yarım'));
insert into storage.objects(bucket_id, name) values ('ogrenci-dosyalari', :'s1' || '/a.pdf');
insert into public.student_files(student_id, title, path, size) values (:'s1', 'Eski karne', :'s1' || '/a.pdf', 1);
insert into public.parent_messages(student_id, month) values (:'s1', '2026-11-01');
select pg_temp.reddedilir('veli mesajı ayın ilk günüyle yazılır', format('insert into public.parent_messages(student_id, month) values (%L, ''2026-11-02'')', :'s1'));
select pg_temp.login(:'koc2');
select pg_temp.beklenen('başka koç veli mesajını göremez', (select count(*) = 0 from public.parent_messages));
select pg_temp.reddedilir('başka koç veli mesajı işaretleyemez', format('insert into public.parent_messages(student_id, month) values (%L, ''2026-10-01'')', :'s1'));
select pg_temp.beklenen('başka koç dosyayı göremez', (select count(*) from public.student_files) + (select count(*) from storage.objects) = 0);
select pg_temp.reddedilir('başka koç dosya yükleyemez', format('insert into storage.objects(bucket_id,name) values (''ogrenci-dosyalari'',''%s/b.pdf'')', :'s1'));
select pg_temp.reddedilir('başka koç program kuramaz', format('select public.create_plan(array[%L]::uuid[], ''P'', current_date, current_date, ''[{"task_date":"%s","subject":"a","topic":"b"}]'')', :'s1', current_date));
select pg_temp.reddedilir('başka koç toplu deneme giremez', format('select public.save_exams(''tyt'', ''X'', current_date, null, ''[{"student_id":"%s","sections":[{"key":"turkce","correct":3,"wrong":4}]}]'')', :'s1'));
select pg_temp.login(:'ogr1');
select pg_temp.beklenen('öğrenci veli mesajını göremez', (select count(*) = 0 from public.parent_messages));
select pg_temp.beklenen('öğrenci dosyasını görür', (select count(*) from public.student_files) + (select count(*) from storage.objects) = 2);
reset role;
update auth.users set email = 'o1@example.com', email_confirmed_at = now() where id = :'ogr1';
update auth.users set email = 'k1@example.com', email_confirmed_at = now() where id = :'koc1';
select public.claim_deliveries() as teslim \gset
select pg_temp.beklenen('bildirimler kişi başına toplanır, dosya haberi gider', (select count(*) = 1 and bool_and(k->>'email' is null) and bool_and(jsonb_array_length(k->'devices') = 1)
  and bool_or(k->'items' @> '[{"kind":"dosya"}]') from jsonb_array_elements(:'teslim'::jsonb->'people') k where k->>'user_id' = :'ogr1'));
select pg_temp.beklenen('ayarı açık kişiye e-posta gider', (select k->>'email' = 'k1@example.com' from jsonb_array_elements(:'teslim'::jsonb->'people') k where k->>'user_id' = :'koc1'));
select pg_temp.beklenen('aynı bildirim ikinci kez gitmez', public.claim_deliveries()->'people' = '[]');
insert into public.homework(student_id, subject, topic, due_date) values (:'s1', 'TYT Tarih', 'Geçen ay', (date_trunc('month', public.today_tr()) - interval '1 day')::date);
select public.monthly_report_notice(), public.trigger_delivery();
select pg_temp.beklenen('aylık veli mesajı haberi yalnızca geçen ay kaydı olan koça gider', (select count(*) = 1 and bool_and(user_id = :'koc1') from public.notifications where kind = 'rapor'));
set role anon;
select pg_temp.reddedilir('girişsiz lig okunamaz', format('select * from public.league(%L)', :'s1'));
select pg_temp.reddedilir('girişsiz bildirim okunamaz', 'select * from public.notifications');
select pg_temp.reddedilir('girişsiz dosya okunamaz', 'select * from public.student_files');
reset role;
\echo TÜM ERİŞİM TESTLERİ GEÇTİ
