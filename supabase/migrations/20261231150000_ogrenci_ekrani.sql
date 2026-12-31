-- Öğrenci ekranı: sınav takvimi, YKS başvurusu, giriş günleri, kelime, rozet, lig ve bildirimler.

-- Tablolar ---------------------------------------------------------------

-- Resmî tarihler. Yeni yılın takvimi açıklanınca buraya satır eklenir.
create table public.exam_calendar (
  key text not null check (key in ('TYT', 'AYT', 'YDT', 'LGS', 'YKS_BASVURU')),
  year integer not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  primary key (key, year)
);
insert into public.exam_calendar values
  ('TYT', 2027, '2027-06-19 10:15+03', null),
  ('AYT', 2027, '2027-06-20 10:15+03', null),
  ('YDT', 2027, '2027-06-20 15:45+03', null),
  ('LGS', 2027, '2027-06-13 09:30+03', null),
  ('YKS_BASVURU', 2027, '2027-02-04 00:00+03', '2027-03-02 23:59+03');

create table public.exam_applications (
  student_id uuid primary key references public.students(id) on delete cascade,
  applied_at timestamptz not null default now()
);

create table public.student_login_days (
  student_id uuid not null references public.students(id) on delete cascade,
  day date not null,
  primary key (student_id, day)
);

create table public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  word text not null check (length(trim(word)) between 1 and 100),
  meaning text not null check (length(trim(meaning)) between 1 and 200),
  word_key text generated always as (lower(trim(word))) stored,
  level integer not null default 1 check (level between 1 and 5),
  next_review date not null default ((now() at time zone 'Europe/Istanbul')::date),
  created_at timestamptz not null default now(),
  unique (student_id, word_key)
);

create table public.vocabulary_reviews (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  day date not null
);
create index on public.vocabulary_reviews (student_id, day);

-- metric boşsa rozeti koç elle verir; doluysa student_stats içindeki sayı threshold'a ulaşınca kazanılır.
create table public.badges (
  id text primary key,
  sort integer not null,
  tier text not null check (tier in ('easy', 'medium', 'hard', 'special')),
  icon text not null,
  label text not null,
  description text not null,
  metric text,
  threshold numeric
);
insert into public.badges (sort, id, tier, icon, label, description, metric, threshold)
select row_number() over (), v.* from (values
  ('first_task', 'easy', '🌱', 'İlk adım', 'Programdan ilk görevini tamamla', 'tasks_done', 1),
  ('first_exam', 'easy', '✏️', 'İlk deneme', 'İlk denemeni gir', 'exams', 1),
  ('first_hw', 'easy', '📬', 'İlk ödev', 'İlk ödevini teslim et', 'homework_done', 1),
  ('streak3', 'easy', '🔥', '3 gün seri', '3 gün üst üste gir ya da programını tamamla', 'streak', 3),
  ('q100', 'easy', '🎈', '100 soru', 'Toplam 100 soru çöz', 'solved', 100),
  ('q250', 'easy', '🌟', '250 soru', 'Toplam 250 soru çöz', 'solved', 250),
  ('tasks10', 'easy', '☑️', '10 görev', 'Programdan 10 görev tamamla', 'tasks_done', 10),
  ('tasks25', 'easy', '🗃️', '25 görev', 'Programdan 25 görev tamamla', 'tasks_done', 25),
  ('focus3', 'easy', '⌛', '3 saat odak', 'Toplam 3 saat çalışma kaydet', 'minutes', 180),
  ('focus6', 'easy', '🧭', '6 saat odak', 'Toplam 6 saat çalışma kaydet', 'minutes', 360),
  ('streak7', 'medium', '🏆', '7 gün seri', '7 gün üst üste gir ya da programını tamamla', 'streak', 7),
  ('q500', 'medium', '🎯', '500 soru', 'Toplam 500 soru çöz', 'solved', 500),
  ('q1000', 'medium', '🚀', '1000 soru', 'Toplam 1000 soru çöz', 'solved', 1000),
  ('q1500', 'medium', '🛰️', '1500 soru', 'Toplam 1500 soru çöz', 'solved', 1500),
  ('tasks50', 'medium', '✅', '50 görev', 'Programdan 50 görev tamamla', 'tasks_done', 50),
  ('tasks100', 'medium', '🔖', '100 görev', 'Programdan 100 görev tamamla', 'tasks_done', 100),
  ('focus10', 'medium', '⏱️', '10 saat odak', 'Toplam 10 saat çalışma kaydet', 'minutes', 600),
  ('focus25', 'medium', '🧩', '25 saat odak', 'Toplam 25 saat çalışma kaydet', 'minutes', 1500),
  ('hw5', 'medium', '📚', 'Ödev ustası', '5 ödevi eksiksiz tamamla', 'homework_full', 5),
  ('hw10', 'medium', '📝', 'Ödev şampiyonu', '10 ödevi eksiksiz tamamla', 'homework_full', 10),
  ('ontime', 'medium', '⏰', 'Dakik', 'Son 5 ödevini zamanında teslim et', 'homework_ontime', 5),
  ('exam5', 'medium', '🗒️', 'Deneme alışkanlığı', '5 deneme gir', 'exams', 5),
  ('exam20', 'medium', '📊', 'Deneme aşığı', '20 deneme gir', 'exams', 20),
  ('rising', 'medium', '📈', 'Yükselişte', 'İlk denemene göre netini 5 artır', 'net_gain', 5),
  ('week300', 'medium', '⚡', 'Haftanın yıldızı', 'Son 7 günde 300 soru çöz', 'week_solved', 300),
  ('streak14', 'hard', '🌋', '14 gün seri', '14 gün üst üste gir ya da programını tamamla', 'streak', 14),
  ('streak30', 'hard', '👑', '30 gün seri', '30 gün üst üste gir ya da programını tamamla', 'streak', 30),
  ('streak60', 'hard', '🥇', '60 gün seri', '60 gün üst üste gir ya da programını tamamla', 'streak', 60),
  ('q2000', 'hard', '💎', '2000 soru', 'Toplam 2000 soru çöz', 'solved', 2000),
  ('q5000', 'hard', '🏔️', '5000 soru', 'Toplam 5000 soru çöz', 'solved', 5000),
  ('q10000', 'hard', '🌌', '10000 soru', 'Toplam 10000 soru çöz', 'solved', 10000),
  ('tasks200', 'hard', '🏅', '200 görev', 'Programdan 200 görev tamamla', 'tasks_done', 200),
  ('tasks400', 'hard', '🚩', '400 görev', 'Programdan 400 görev tamamla', 'tasks_done', 400),
  ('focus50', 'hard', '🧠', '50 saat odak', 'Toplam 50 saat çalışma kaydet', 'minutes', 3000),
  ('focus100', 'hard', '🔭', '100 saat odak', 'Toplam 100 saat çalışma kaydet', 'minutes', 6000),
  ('hw20', 'hard', '🎓', 'Ödev efsanesi', '20 ödevi eksiksiz tamamla', 'homework_full', 20),
  ('hw50', 'hard', '🏛️', 'Ödev devi', '50 ödevi eksiksiz tamamla', 'homework_full', 50),
  ('exam10', 'hard', '🐺', 'Deneme kurdu', '10 deneme gir', 'exams', 10),
  ('exam30', 'hard', '🧪', 'Deneme ustası', '30 deneme gir', 'exams', 30),
  ('rocket', 'hard', '🌠', 'Net roketi', 'İlk denemene göre netini 15 artır', 'net_gain', 15),
  ('class_messi', 'special', '⚽', 'Sınıfın Messisi', 'Bu rozeti koçun verir', null, null),
  ('class_diva', 'special', '💃', 'Sınıfın Divası', 'Bu rozeti koçun verir', null, null),
  ('class_gigachad', 'special', '🗿', 'Sınıfın Gigachad''i', 'Bu rozeti koçun verir', null, null)
) v;

create table public.student_badges (
  student_id uuid not null references public.students(id) on delete cascade,
  badge_id text not null references public.badges(id),
  earned_at timestamptz not null default now(),
  primary key (student_id, badge_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  ref text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  -- Aynı olay için ikinci bildirim oluşmaz.
  unique (user_id, ref)
);
create index on public.notifications (user_id, created_at desc);

-- Mezun ya da deneme kaydı gibi ligde yer almaması gereken öğrenciler.
alter table public.students add column league_hidden boolean not null default false;
grant update (league_hidden) on public.students to authenticated;

-- Tamamlanan konunun kaç kez tekrar edildiği: 1 hafta, 1 ay ve 3 ay sonra tekrar hatırlatılır.
alter table public.topic_progress add column reviews integer not null default 0;

-- Erişim kuralları -------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['exam_calendar', 'exam_applications', 'student_login_days', 'vocabulary',
    'vocabulary_reviews', 'badges', 'student_badges', 'notifications'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
  foreach t in array array['exam_applications', 'student_login_days', 'vocabulary', 'vocabulary_reviews', 'student_badges'] loop
    execute format('create policy "ogrenci ve kocu okur" on public.%I for select to authenticated
      using (public.is_own_student(student_id) or public.can_manage_student(student_id))', t);
  end loop;
end $$;

create policy "herkes okur" on public.exam_calendar for select to authenticated using (true);
create policy "herkes okur" on public.badges for select to authenticated using (true);

grant insert (student_id), delete on public.exam_applications to authenticated;
create policy "ogrenci donem icinde isaretler" on public.exam_applications for insert to authenticated
  with check (public.is_own_student(student_id)
    and exists (select 1 from public.exam_calendar where key = 'YKS_BASVURU' and now() between starts_at and ends_at));
create policy "ogrenci isareti kaldirir" on public.exam_applications for delete to authenticated
  using (public.is_own_student(student_id));

grant insert (student_id, word, meaning), delete on public.vocabulary to authenticated;
create policy "ogrenci kelime ekler" on public.vocabulary for insert to authenticated
  with check (public.is_own_student(student_id));
create policy "ogrenci kelime siler" on public.vocabulary for delete to authenticated
  using (public.is_own_student(student_id));

grant insert (student_id, badge_id), delete on public.student_badges to authenticated;
create policy "koc ozel rozet verir" on public.student_badges for insert to authenticated
  with check (public.can_manage_student(student_id)
    and exists (select 1 from public.badges b where b.id = badge_id and b.metric is null));
create policy "koc ozel rozeti alir" on public.student_badges for delete to authenticated
  using (public.can_manage_student(student_id)
    and exists (select 1 from public.badges b where b.id = badge_id and b.metric is null));

grant update (read_at) on public.notifications to authenticated;
create policy "kendi bildirimleri" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "okundu isaretler" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Hesaplar ---------------------------------------------------------------

create function public.today_tr() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Istanbul')::date $$;

-- Net kuralı src/lib/net.ts ile aynıdır: LGS 3, YDS ve YÖKDİL hiç, diğerleri 4 yanlış.
create function public.exam_net(_exam_id uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select t.correct - case e.kind when 'yds' then 0 when 'yokdil' then 0 when 'lgs' then t.wrong / 3.0 else t.wrong / 4.0 end
  from public.exams e cross join lateral (
    select coalesce(e.correct, sum(s.correct), 0) as correct,
      case when e.correct is not null then coalesce(e.wrong, 0) else coalesce(sum(s.wrong), 0) end as wrong
    from public.exam_sections s where s.exam_id = e.id) t
  where e.id = _exam_id
$$;

create function public.compute_student_stats(_student_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  bugun date := public.today_tr();
  gun date;
  seri integer := 0;
  gunler date[];
  sonuc jsonb;
begin
  -- Seri günü: siteye girilen ya da o günün bütün görevleri biten gün. Pazar seriyi bozmaz.
  select array_agg(d) into gunler from (
    select day as d from public.student_login_days where student_id = _student_id and day <= bugun
    union
    select t.task_date from public.study_tasks t join public.study_plans p on p.id = t.plan_id
    where p.student_id = _student_id and t.task_date <= bugun group by t.task_date having bool_and(t.completed)) g;
  gun := case when bugun = any(gunler) then bugun else bugun - 1 end;
  while gun = any(gunler) or (extract(isodow from gun) = 7 and gunler is not null) loop
    if gun = any(gunler) then seri := seri + 1; end if;
    gun := gun - 1;
  end loop;

  select jsonb_build_object(
    'streak', seri,
    'solved', g.solved + o.solved,
    'minutes', g.minutes + o.minutes,
    'week_solved', g.week_solved + o.week_solved,
    'tasks_done', g.done,
    'homework_done', o.done,
    'homework_full', o.full_count,
    'homework_ontime', (select case when count(*) = 5 and bool_and(submitted_at is not null) then 5 else 0 end from (
      select submitted_at from public.homework where student_id = _student_id and due_date < bugun order by due_date desc, id limit 5) son),
    'exams', (select count(*) from public.exams where student_id = _student_id),
    'net_gain', coalesce((select round(max(son - ilk), 2) from (
      select distinct kind,
        first_value(net) over (partition by kind order by exam_date, created_at, id) as ilk,
        first_value(net) over (partition by kind order by exam_date desc, created_at desc, id desc) as son
      from (select e.*, public.exam_net(e.id) as net from public.exams e
        where e.student_id = _student_id and e.kind not in ('brans', 'kazanim')) n) f), 0))
  into sonuc
  from (select coalesce(sum(t.solved), 0) as solved, coalesce(sum(t.minutes), 0) as minutes,
      count(*) filter (where t.completed) as done,
      coalesce(sum(t.solved) filter (where t.task_date between bugun - 6 and bugun), 0) as week_solved
    from public.study_tasks t join public.study_plans p on p.id = t.plan_id where p.student_id = _student_id) g
  cross join (select coalesce(sum(h.solved), 0) as solved, coalesce(sum(h.minutes), 0) as minutes,
      count(*) filter (where h.submitted_at is not null) as done,
      count(*) filter (where h.submitted_at is not null and h.solved >= coalesce(h.target_count, 1)) as full_count,
      coalesce(sum(h.solved) filter (where h.due_date between bugun - 6 and bugun), 0) as week_solved
    from public.homework h where h.student_id = _student_id) o;
  return sonuc;
end $$;

create function public.student_stats(_student_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_own_student(_student_id) and not public.can_manage_student(_student_id) then
    raise exception 'Öğrenci bulunamadı.'; end if;
  return public.compute_student_stats(_student_id);
end $$;

-- Lig: aynı koçun, aynı sınıf ve alandaki öğrencileri. _month verilmezse 1 Eylül'den bu yana.
-- 100 puan: program 30, ödev 25, süre 25 (günde 120 dk), deneme 20. Kelime puanı üstüne eklenir.
create function public.league(_student_id uuid, _month date default null)
returns table (student_id uuid, full_name text, mine boolean, plan numeric, homework numeric, study numeric, exam numeric, vocab numeric, points numeric, place bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  ben public.students;
  yonetir boolean := public.can_manage_student(_student_id);
  bas date;
  son date := public.today_tr();
begin
  if not yonetir and not public.is_own_student(_student_id) then raise exception 'Öğrenci bulunamadı.'; end if;
  select * into ben from public.students s where s.id = _student_id;
  if _month is null then
    bas := make_date(extract(year from son)::integer - case when extract(month from son) >= 9 then 0 else 1 end, 9, 1);
  else
    bas := date_trunc('month', _month::timestamp)::date;
    son := least(son, (bas + interval '1 month')::date - 1);
  end if;
  return query
  with uye as (
    select s.id, s.full_name from public.students s
    where s.coach_id = ben.coach_id and s.exam_type = ben.exam_type and s.grade is not distinct from ben.grade and not s.league_hidden
  ), puan as (
    select u.id, u.full_name,
      round(coalesce(g.oran, 0) * 30, 1) as p_plan,
      round(coalesce(o.oran, 0) * 25, 1) as p_odev,
      round(least(1, (coalesce(g.dakika, 0) + coalesce(o.dakika, 0)) / (120.0 * greatest(1, son - bas + 1))) * 25, 1) as p_sure,
      round(coalesce(d.oran, 0) * 20, 1) as p_deneme,
      round(k.eklenen * 0.5 + r.tekrar * 0.2 + r.gun, 1) as p_kelime
    from uye u
    cross join lateral (select avg(case when t.completed then 1.0 else 0 end) as oran, sum(t.minutes) as dakika
      from public.study_tasks t join public.study_plans p on p.id = t.plan_id
      where p.student_id = u.id and t.task_date between bas and son) g
    cross join lateral (select sum(h.minutes) as dakika, avg(case
        when h.submitted_at is null or h.solved is null then 0
        else least(1, h.solved::numeric / coalesce(h.target_count, 1)) end) as oran
      from public.homework h where h.student_id = u.id and h.due_date between bas and son) o
    cross join lateral (select avg(greatest(0, least(1, public.exam_net(e.id)
        / case e.kind when 'tyt' then 120 when 'ayt' then 80 when 'lgs' then 90 else coalesce(e.total, 80) end))) as oran
      from public.exams e where e.student_id = u.id and e.exam_date between bas and son and e.kind not in ('brans', 'kazanim')) d
    cross join lateral (select count(*) as eklenen from public.vocabulary v
      where v.student_id = u.id and (v.created_at at time zone 'Europe/Istanbul')::date between bas and son) k
    cross join lateral (select count(*) as tekrar, count(distinct v.day) as gun from public.vocabulary_reviews v
      where v.student_id = u.id and v.day between bas and son) r
  )
  select case when yonetir then p.id end, p.full_name, p.id = _student_id, p.p_plan, p.p_odev, p.p_sure, p.p_deneme, p.p_kelime,
    p.p_plan + p.p_odev + p.p_sure + p.p_deneme + p.p_kelime,
    rank() over (order by p.p_plan + p.p_odev + p.p_sure + p.p_deneme + p.p_kelime desc)
  from puan p order by 10, 2;
end $$;

-- Bildirimler ------------------------------------------------------------

create function public.notify_user(_user_id uuid, _kind text, _title text, _body text, _link text, _ref text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, link, ref)
  select _user_id, _kind, _title, _body, _link, _ref where _user_id is not null
  on conflict (user_id, ref) do nothing
$$;

-- Yalnızca panelden yapılan işlerde çalışır; toplu veri aktarımı (oturumsuz) bildirim üretmez.
create function public.notify_on_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o public.students;
  kisi uuid := (select auth.uid());
begin
  if kisi is null then return null; end if;
  if tg_table_name = 'student_requests' then
    perform public.notify_user(new.coach_id, 'istek', 'Yeni öğrenci isteği', new.full_name || ' onayını bekliyor.', '/koc', 'istek:' || new.user_id || ':' || new.created_at);
    return null;
  end if;
  select * into o from public.students where id = new.student_id;
  if tg_table_name = 'homework' then
    perform public.notify_user(o.user_id, 'odev', 'Yeni ödevin var', new.subject || ': ' || new.topic || '. Son gün ' || to_char(new.due_date, 'DD.MM.YYYY') || '.', '/ogrenci?sekme=odevler', 'odev:' || new.id);
  elsif tg_table_name = 'study_plans' then
    perform public.notify_user(o.user_id, 'program', 'Yeni programın hazır', new.title, '/ogrenci?sekme=program', 'program:' || new.id);
  elsif tg_table_name = 'exams' then
    if kisi = o.user_id then
      perform public.notify_user(o.coach_id, 'deneme', o.full_name || ' deneme sonucu girdi', new.name, '/koc/ogrenci/' || o.id || '?sekme=denemeler', 'deneme:' || new.id);
    else
      perform public.notify_user(o.user_id, 'deneme', 'Deneme sonucun girildi', new.name, '/ogrenci?sekme=denemeler', 'deneme:' || new.id);
    end if;
  elsif tg_table_name = 'student_badges' and kisi is distinct from o.user_id then
    perform public.notify_user(o.user_id, 'rozet', 'Koçun sana özel rozet verdi', (select b.icon || ' ' || b.label from public.badges b where b.id = new.badge_id),
      '/ogrenci?sekme=rozetler', 'rozet:' || new.badge_id || ':' || new.earned_at);
  end if;
  return null;
end $$;
create trigger bildirim after insert on public.student_requests for each row execute function public.notify_on_change();
create trigger bildirim after insert on public.homework for each row execute function public.notify_on_change();
create trigger bildirim after insert on public.study_plans for each row execute function public.notify_on_change();
create trigger bildirim after insert on public.exams for each row execute function public.notify_on_change();
create trigger bildirim after insert on public.student_badges for each row execute function public.notify_on_change();

-- Gün tamamlanınca koça haber verir.
create or replace function public.log_study_task(_task_id uuid, _completed boolean, _solved integer default null, _minutes integer default null)
returns void language plpgsql security definer set search_path = '' as $$
declare g public.study_tasks; o public.students;
begin
  update public.study_tasks t set completed = _completed, solved = _solved, minutes = _minutes, updated_at = now()
  from public.study_plans p
  where t.id = _task_id and p.id = t.plan_id and public.is_own_student(p.student_id) returning t.* into g;
  if not found then raise exception 'Görev bulunamadı.'; end if;
  if _completed and g.task_date = public.today_tr()
    and not exists (select 1 from public.study_tasks where plan_id = g.plan_id and task_date = g.task_date and not completed) then
    select s.* into o from public.students s join public.study_plans p on p.student_id = s.id where p.id = g.plan_id;
    perform public.notify_user(o.coach_id, 'gun', o.full_name || ' bugünün programını bitirdi', null, '/koc/ogrenci/' || o.id || '?sekme=program', 'gun:' || o.id || ':' || g.task_date);
  end if;
end $$;

-- Öğrenci ekranı açılınca ve bir iş bitince çağrılır: giriş gününü yazar, yeni kazanılan rozetleri döndürür.
create function public.student_checkin() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o public.students; sayilar jsonb; yeni jsonb; adlar text;
begin
  select * into o from public.students where user_id = (select auth.uid());
  if not found then return '[]'; end if;
  insert into public.student_login_days values (o.id, public.today_tr()) on conflict do nothing;
  sayilar := public.compute_student_stats(o.id);
  with eklenen as (
    insert into public.student_badges (student_id, badge_id)
    select o.id, b.id from public.badges b where (sayilar->>b.metric)::numeric >= b.threshold
    on conflict do nothing returning badge_id)
  select jsonb_agg(jsonb_build_object('id', b.id, 'icon', b.icon, 'label', b.label) order by b.sort), string_agg(b.icon || ' ' || b.label, ', ' order by b.sort)
  into yeni, adlar from eklenen join public.badges b on b.id = eklenen.badge_id;
  if yeni is null then return '[]'; end if;
  perform public.notify_user(o.user_id, 'rozet', 'Yeni rozet kazandın', adlar, '/ogrenci?sekme=rozetler', 'rozet:' || adlar);
  perform public.notify_user(o.coach_id, 'rozet', o.full_name || ' rozet kazandı', adlar, '/koc/ogrenci/' || o.id || '?sekme=rozetler', 'rozet:' || o.id || ':' || adlar);
  return yeni;
end $$;

create function public.review_word(_id uuid, _known boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare k public.vocabulary; yeni integer;
begin
  select * into k from public.vocabulary where id = _id and public.is_own_student(student_id) for update;
  if not found then raise exception 'Kelime bulunamadı.'; end if;
  if k.next_review > public.today_tr() then return; end if;
  yeni := case when _known then least(5, k.level + 1) else 1 end;
  update public.vocabulary set level = yeni, next_review = public.today_tr() + (array[1, 3, 7, 14, 30])[yeni] where id = _id;
  insert into public.vocabulary_reviews (student_id, day) values (k.student_id, public.today_tr());
end $$;

create function public.mark_scheduled_exam(_id uuid, _solved boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.exam_schedule set marked_solved = _solved where id = _id and public.is_own_student(student_id) and exam_date <= public.today_tr();
  if not found then raise exception 'Deneme bulunamadı ya da günü gelmedi.'; end if;
end $$;

create function public.review_topic(_topic_key text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.topic_progress set reviews = reviews + 1
  where topic_key = _topic_key and status = 'mastered' and public.is_own_student(student_id);
  if not found then raise exception 'Konu bulunamadı.'; end if;
end $$;

-- Koçun listesi için öğrenci başına kısa durum.
create function public.coach_overview() returns table (student_id uuid, last_login date, recent_total bigint, recent_done bigint,
  missed_homework bigint, last_exam date, net_kind text, net_change numeric)
language sql stable security definer set search_path = '' as $$
  select s.id,
    (select max(l.day) from public.student_login_days l where l.student_id = s.id),
    g.toplam, g.biten,
    (select count(*) from public.homework h where h.student_id = s.id and h.submitted_at is null
      and h.due_date between public.today_tr() - 7 and public.today_tr() - 1),
    (select max(e.exam_date) from public.exams e where e.student_id = s.id),
    n.kind, n.fark
  from public.students s
  cross join lateral (select count(*) as toplam, count(*) filter (where t.completed) as biten
    from public.study_tasks t join public.study_plans p on p.id = t.plan_id
    where p.student_id = s.id and t.task_date between public.today_tr() - 3 and public.today_tr() - 1) g
  left join lateral (select e.kind, round(public.exam_net(e.id) - public.exam_net(o.id), 2) as fark
    from (select * from public.exams x where x.student_id = s.id and x.kind not in ('brans', 'kazanim')
      order by x.exam_date desc, x.created_at desc limit 1) e
    join lateral (select x.id from public.exams x where x.student_id = s.id and x.kind = e.kind and x.id <> e.id
      order by x.exam_date desc, x.created_at desc limit 1) o on true) n on true
  where s.coach_id = (select auth.uid()) and public.is_approved_coach(s.coach_id)
$$;

-- Öğrencinin YKS'ye gireceği yıl: 12. sınıf ve mezun bu dönem, 11 bir yıl sonra. src/features/sayac/takvim.ts ile aynı.
create function public.yks_year(_grade text) returns integer
language sql stable set search_path = '' as $$
  select extract(year from public.today_tr())::integer + case when extract(month from public.today_tr()) >= 7 then 1 else 0 end
    + case _grade when '11' then 1 when '10' then 2 when '9' then 3 else 0 end
$$;

-- Her sabah 09.00'da çalışır.
create function public.daily_reminders() returns void
language plpgsql security definer set search_path = '' as $$
declare bugun date := public.today_tr();
begin
  perform public.notify_user(s.user_id, 'odev', case when h.due_date = bugun then 'Bugün son gün' else 'Ödevin için yarın son gün' end,
    h.subject || ': ' || h.topic, '/ogrenci?sekme=odevler', 'odev-gun:' || h.id || ':' || bugun)
  from public.homework h join public.students s on s.id = h.student_id
  where h.submitted_at is null and h.due_date in (bugun, bugun + 1);

  perform public.notify_user(s.coach_id, 'odev', s.full_name || ' ödevini teslim etmedi', string_agg(h.subject || ': ' || h.topic, ', '),
    '/koc/ogrenci/' || s.id || '?sekme=odevler', 'odev-kacti:' || s.id || ':' || bugun)
  from public.homework h join public.students s on s.id = h.student_id
  where h.submitted_at is null and h.due_date = bugun - 1 and s.user_id is not null group by s.id;

  perform public.notify_user(s.user_id, 'deneme', 'Yarın denemen var', d.name, '/ogrenci?sekme=denemeler', 'takvim:' || d.id)
  from public.exam_schedule d join public.students s on s.id = d.student_id where d.exam_date = bugun + 1;

  perform public.notify_user(s.user_id, 'basvuru', 'YKS başvurusu açık',
    'Son güne ' || ((c.ends_at at time zone 'Europe/Istanbul')::date - bugun) || ' gün kaldı. Başvurduysan ana sayfadan işaretle.', '/ogrenci', 'basvuru:' || bugun)
  from public.exam_calendar c join public.students s on c.year = public.yks_year(s.grade) and s.exam_type in ('EA', 'SAY', 'SOZ', 'YDT')
  where c.key = 'YKS_BASVURU' and now() between c.starts_at and c.ends_at
    and not exists (select 1 from public.exam_applications a where a.student_id = s.id);

  delete from public.notifications where created_at < now() - interval '90 days';
end $$;

do $$
declare f text;
begin
  foreach f in array array['today_tr', 'exam_net', 'compute_student_stats', 'student_stats', 'league', 'notify_user', 'notify_on_change',
    'student_checkin', 'review_word', 'mark_scheduled_exam', 'review_topic', 'coach_overview', 'yks_year', 'daily_reminders'] loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
  foreach f in array array['student_stats', 'league', 'student_checkin', 'review_word', 'mark_scheduled_exam', 'review_topic', 'coach_overview'] loop
    execute format('grant execute on function public.%I to authenticated', f);
  end loop;
  -- Yerel test veritabanında pg_cron yoktur.
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('gunluk-hatirlatmalar', '0 6 * * *', 'select public.daily_reminders()');
  end if;
end $$;

-- Mevcut öğrencilerin hak ettiği rozetler sessizce işlenir, kimseye toplu bildirim gitmez.
insert into public.student_badges (student_id, badge_id)
select s.id, b.id from public.students s cross join lateral (select public.compute_student_stats(s.id) as v offset 0) x
join public.badges b on (x.v->>b.metric)::numeric >= b.threshold;
