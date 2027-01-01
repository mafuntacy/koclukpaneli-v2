-- 100 soruluk eski üniversite YDS'si (yds2001: 2000-2002, yds100: 2003-2009 dağılımı) ve KPDS türleri.
alter table public.exams drop constraint exams_kind_check;
alter table public.exams add constraint exams_kind_check
  check (kind in ('tyt', 'ayt', 'ydt', 'yds', 'yds100', 'yds2001', 'kpds', 'kpds80', 'yokdil', 'lgs', 'genel', 'kazanim', 'brans'));

-- Net kuralı src/lib/net.ts ile aynıdır: LGS 3, YDS, YÖKDİL ve KPDS hiç, diğerleri (eski üniversite YDS'si dahil) 4 yanlış.
create or replace function public.exam_net(_exam_id uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select t.correct - case when e.kind in ('yds', 'yokdil', 'kpds', 'kpds80') then 0 when e.kind = 'lgs' then t.wrong / 3.0 else t.wrong / 4.0 end
  from public.exams e cross join lateral (
    select coalesce(e.correct, sum(s.correct), 0) as correct,
      case when e.correct is not null then coalesce(e.wrong, 0) else coalesce(sum(s.wrong), 0) end as wrong
    from public.exam_sections s where s.exam_id = e.id) t
  where e.id = _exam_id
$$;

-- Lig: yalnızca 100 soruluk türlerin böleni değişti.
create or replace function public.league(_student_id uuid, _month date default null)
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
        / case e.kind when 'tyt' then 120 when 'ayt' then 80 when 'lgs' then 90 when 'yds100' then 100 when 'yds2001' then 100 when 'kpds' then 100 else coalesce(e.total, 80) end))) as oran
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
