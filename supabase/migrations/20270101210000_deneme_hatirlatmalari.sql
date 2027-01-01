-- Deneme hatırlatmaları: geç eklenen deneme de haber verilir, sonucu girilmeyen hatırlatılır.

-- Takvimde tür, ekrandaki adıyla durur. src/features/denemeler/bolumler.ts içindeki TUR_ADI ile aynı.
create function public.exam_kind_label(_kind text) returns text
language sql immutable set search_path = '' as $$
  select case _kind when 'tyt' then 'TYT' when 'ayt' then 'AYT' when 'ydt' then 'YDT' when 'yds' then 'YDS' when 'yds100' then 'Eski YDS 2003-2009'
    when 'yds2001' then 'Eski YDS 2000-2002' when 'yokdil' then 'YÖKDİL' when 'kpds' then 'KPDS' when 'kpds80' then 'KPDS 2012' when 'lgs' then 'LGS'
    when 'genel' then 'Genel' when 'kazanim' then 'Kazanım kavrama' when 'brans' then 'Branş' end
$$;

-- Sonuç, aynı türde ve üç gün içinde girilmişse vardır (src/features/denemeler/takvim.ts ile aynı süre).
-- Dil sınavlarında iki adın yılı farklıysa sonuç başka sınavındır: art arda iki gün iki deneme olabilir.
-- Öğrencinin "çözdüm" işareti sonuç yerine geçmez; koçun verdiği karar geçer.
create function public.scheduled_exams_without_result(_from date, _to date) returns setof public.exam_schedule
language sql stable security definer set search_path = '' as $$
  select d.* from public.exam_schedule d
  where d.exam_date between _from and _to and d.coach_status is null
    and not exists (select 1 from public.exams e
      where e.student_id = d.student_id and public.exam_kind_label(e.kind) = d.kind and e.exam_date between d.exam_date and d.exam_date + 3
        and not (e.kind not in ('tyt', 'ayt', 'lgs', 'genel', 'kazanim', 'brans')
          and coalesce(substring(e.name from '20[0-3][0-9]') <> substring(d.name from '20[0-3][0-9]'), false)))
$$;

-- Koçun ana ekranındaki liste: son iki haftanın sonucu girilmemiş denemeleri.
create function public.missing_exam_results() returns table (id uuid, student_id uuid, full_name text, exam_date date, name text, marked_solved boolean)
language sql stable security definer set search_path = '' as $$
  select d.id, s.id, s.full_name, d.exam_date, d.name, d.marked_solved
  from public.scheduled_exams_without_result(public.today_tr() - 14, public.today_tr() - 1) d
  join public.students s on s.id = d.student_id
  where s.coach_id = (select auth.uid()) and public.is_approved_coach(s.coach_id)
  order by d.exam_date desc, d.name, s.full_name
$$;

-- 09.00 ile 21.00 arasında saat başı çalışır; her haber bir kez gider. Gece eklenen deneme sabah "bugün" diye haber verilir.
create function public.exam_reminders(_now timestamptz default now()) returns void
language plpgsql security definer set search_path = '' as $$
declare
  bugun date := (_now at time zone 'Europe/Istanbul')::date;
  saat integer := extract(hour from _now at time zone 'Europe/Istanbul');
begin
  if saat not between 9 and 21 then return; end if;

  perform public.notify_user(s.user_id, 'deneme', 'Yarın denemen var', d.name, '/ogrenci?sekme=denemeler', 'takvim:' || d.id)
  from public.exam_schedule d join public.students s on s.id = d.student_id where d.exam_date = bugun + 1;

  -- Öğleden sonra eklenen bugünkü deneme çoğunlukla çözülmüş denemenin kaydıdır.
  if saat < 12 then
    perform public.notify_user(s.user_id, 'deneme', 'Bugün denemen var', d.name, '/ogrenci?sekme=denemeler', 'takvim:' || d.id)
    from public.scheduled_exams_without_result(bugun, bugun) d join public.students s on s.id = d.student_id;
  end if;

  perform public.notify_user(s.user_id, 'deneme', 'Deneme sonucunu girmeyi unutma', d.name || ': doğru ve yanlış sayılarını gir, koçun netini görsün.',
    '/ogrenci?sekme=denemeler', 'sonuc-gir:' || d.id)
  from public.scheduled_exams_without_result(bugun - 1, bugun - 1) d join public.students s on s.id = d.student_id;

  -- Öğrencilere gün boyu süre kalsın diye koça akşam gider.
  if saat >= 20 then
    perform public.notify_user(s.coach_id, 'deneme', 'Dünkü denemenin sonucunu girmeyenler', string_agg(s.full_name || ' (' || d.name || ')', ', ' order by s.full_name, d.name),
      '/koc', 'sonuc-eksik:' || bugun)
    from public.scheduled_exams_without_result(bugun - 1, bugun - 1) d join public.students s on s.id = d.student_id group by s.coach_id;
  end if;
end $$;

-- Her sabah 09.00'da çalışır. Deneme haberi exam_reminders'a taşındı, gerisi aynı.
create or replace function public.daily_reminders() returns void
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
  foreach f in array array['exam_kind_label', 'scheduled_exams_without_result', 'missing_exam_results', 'exam_reminders'] loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
  grant execute on function public.missing_exam_results() to authenticated;
  -- Yerel test veritabanında pg_cron yoktur.
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    perform cron.schedule('deneme-hatirlatmalari', '0 6-18 * * *', 'select public.exam_reminders()');
  end if;
end $$;
