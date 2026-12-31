-- Veli ekranı: gizli bağlantının anahtarını bilen kişi, giriş yapmadan yalnızca bu özeti okur.
-- Tablolara girişsiz erişim açılmaz. Telefon, e-posta, kimlik numaraları ve koç notları özete girmez.
create function public.parent_summary(_token uuid, _week date default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  with ogr as (
    select s.id, s.full_name, s.exam_type from public.parent_links l join public.students s on s.id = l.student_id where l.token = _token
  ), hafta as (
    select date_trunc('week', coalesce(_week, (now() at time zone 'Europe/Istanbul')::date)::timestamp)::date as bas
  )
  select jsonb_build_object(
    'full_name', ogr.full_name, 'exam_type', ogr.exam_type, 'week_start', hafta.bas,
    'tasks', coalesce((
      select jsonb_agg(jsonb_build_object('date', t.task_date, 'subject', t.subject, 'topic', t.topic,
        'completed', t.completed, 'solved', t.solved, 'minutes', t.minutes) order by t.task_date, t.legacy_id, t.id)
      from public.study_tasks t join public.study_plans p on p.id = t.plan_id
      where p.student_id = ogr.id and t.task_date between hafta.bas and hafta.bas + 6), '[]'),
    'homework', coalesce((
      select jsonb_agg(jsonb_build_object('subject', h.subject, 'topic', h.topic, 'due_date', h.due_date, 'target_count', h.target_count,
        'submitted', h.submitted_at is not null, 'solved', h.solved, 'minutes', h.minutes) order by h.due_date, h.created_at)
      from public.homework h where h.student_id = ogr.id and h.due_date between hafta.bas and hafta.bas + 6), '[]'),
    'exams', coalesce((
      select jsonb_agg(jsonb_build_object('kind', e.kind, 'name', e.name, 'exam_date', e.exam_date, 'correct', e.correct, 'wrong', e.wrong,
        'exam_sections', coalesce((select jsonb_agg(jsonb_build_object('section_key', b.section_key, 'correct', b.correct, 'wrong', b.wrong) order by b.section_key)
          from public.exam_sections b where b.exam_id = e.id), '[]')) order by e.exam_date desc, e.created_at desc)
      from (select * from public.exams where student_id = ogr.id order by exam_date desc, created_at desc limit 5) e), '[]'))
  from ogr cross join hafta;
$$;
revoke execute on function public.parent_summary from public;
grant execute on function public.parent_summary to anon, authenticated, service_role;
