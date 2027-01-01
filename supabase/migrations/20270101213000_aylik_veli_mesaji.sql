-- Aylık veli mesajları: hangi ayın mesajının gönderildiği tutulur, haftalık rapor haberinin yerini aylığı alır.
create table public.parent_messages (
  student_id uuid not null references public.students(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  sent_at timestamptz not null default now(),
  primary key (student_id, month)
);
alter table public.parent_messages enable row level security;
revoke all on public.parent_messages from anon, authenticated;
grant all on public.parent_messages to service_role;
grant select, insert, update, delete on public.parent_messages to authenticated;
create policy "koc yonetir" on public.parent_messages for all to authenticated
  using (public.can_manage_student(student_id)) with check (public.can_manage_student(student_id));

-- Geçen ay yapılan görevi, ödevi ya da denemesi olan öğrencinin koçuna gider.
create function public.monthly_report_notice() returns void
language plpgsql security definer set search_path = '' as $$
declare
  son date := (date_trunc('month', public.today_tr()) - interval '1 day')::date;
  bas date := date_trunc('month', son)::date;
begin
  perform public.notify_user(c.user_id, 'rapor', 'Geçen ayın veli mesajları hazır', 'Mesajları gözden geçirip WhatsApp''tan gönderebilirsin.', '/koc/veli-mesajlari', 'rapor:' || bas)
  from public.coaches c where c.status = 'approved' and exists (select 1 from public.students s where s.coach_id = c.user_id and (
    exists (select 1 from public.homework h where h.student_id = s.id and h.due_date between bas and son)
    or exists (select 1 from public.exams e where e.student_id = s.id and e.exam_date between bas and son)
    or exists (select 1 from public.study_tasks t join public.study_plans p on p.id = t.plan_id where p.student_id = s.id and t.completed and t.task_date between bas and son)));
end $$;
revoke execute on function public.monthly_report_notice() from public, anon, authenticated;
grant execute on function public.monthly_report_notice() to service_role;

do $$ begin
  -- Yerel test veritabanında zamanlayıcı yoktur.
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'haftalik-rapor') then perform cron.unschedule('haftalik-rapor'); end if;
    perform cron.schedule('aylik-veli-mesaji', '0 6 1 * *', 'select public.monthly_report_notice()');
  end if;
end $$;
drop function public.weekly_report_notice();
