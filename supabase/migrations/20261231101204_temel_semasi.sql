-- Koçluk paneli v2: temel şema.
-- Eski sitede bütün öğrenciler koç başına tek JSON kaydındaydı (tracker_state.data).
-- Burada her kayıt kendi satırında durur. legacy_id sütunları eski kimlikleri saklar,
-- böylece aktarım tekrar çalıştırıldığında kopya oluşmaz.

create type public.app_role as enum ('admin');
create type public.approval_status as enum ('pending', 'approved', 'rejected');
create type public.exam_type as enum ('LGS', 'YDT', 'YDS', 'EA', 'SAY', 'SOZ');
create type public.topic_status as enum ('not-started', 'learning', 'good', 'mastered');

-- Hesaplar ---------------------------------------------------------------

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  primary key (user_id, role)
);

create table public.coaches (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 2 and 100),
  status public.approval_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Öğrencinin hesabı olmayabilir: koç, öğrenciyi hesap açılmadan da ekleyebilir.
create table public.students (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.coaches(user_id) on delete restrict,
  user_id uuid unique references auth.users(id) on delete set null,
  legacy_id text,
  full_name text not null check (length(trim(full_name)) between 2 and 100),
  exam_type public.exam_type not null,
  grade text check (grade in ('8', '9', '10', '11', '12', 'Mezun')),
  subject text,
  level text,
  target_net numeric,
  tyt_target_net numeric,
  ayt_target_net numeric,
  topic_target integer,
  target_university text,
  target_department text,
  target_score numeric,
  target_rank integer,
  created_at timestamptz not null default now(),
  unique (coach_id, legacy_id)
);

-- Telefon ve veli bilgisi ayrı tabloda: yalnızca koç ve yönetici görür.
create table public.student_contacts (
  student_id uuid primary key references public.students(id) on delete cascade,
  student_phone text,
  parent_name text,
  parent_phone text
);

-- Öğrencinin koça gönderdiği eşleşme isteği.
create table public.student_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coach_id uuid not null references public.coaches(user_id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 2 and 100),
  exam_type public.exam_type not null,
  grade text check (grade in ('8', '9', '10', '11', '12', 'Mezun')),
  created_at timestamptz not null default now()
);
create index on public.student_requests (coach_id);

-- Veli bağlantısı anahtarı. Veli ekranı bunu sunucu tarafında çözer.
create table public.parent_links (
  student_id uuid primary key references public.students(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- Konular ----------------------------------------------------------------

-- Hazır konu listesi kodda (src/features/konular/mufredat.ts); burada yalnızca koçun ekledikleri var.
create table public.custom_topics (
  coach_id uuid not null references public.coaches(user_id) on delete cascade,
  topic_key text not null,
  title text not null,
  topic_group text not null,
  exam_type public.exam_type not null,
  subject text,
  grade text,
  track text check (track in ('TYT', 'AYT')),
  primary key (coach_id, topic_key)
);

create table public.topic_videos (
  coach_id uuid not null references public.coaches(user_id) on delete cascade,
  topic_key text not null,
  url text not null check (url ~ '^https://'),
  primary key (coach_id, topic_key)
);

create table public.topic_progress (
  student_id uuid not null references public.students(id) on delete cascade,
  topic_key text not null,
  status public.topic_status not null default 'not-started',
  note text,
  updated_at timestamptz not null default now(),
  primary key (student_id, topic_key)
);

-- Denemeler --------------------------------------------------------------

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  legacy_id text,
  kind text not null check (kind in ('tyt', 'ayt', 'ydt', 'yds', 'yokdil', 'lgs', 'genel', 'kazanim', 'brans')),
  name text not null,
  exam_date date not null,
  -- Ders ayrıntısı olmayan sonuçlarda toplamlar
  correct integer check (correct >= 0),
  wrong integer check (wrong >= 0),
  blank integer check (blank >= 0),
  total integer check (total > 0),
  note text,
  entered_by_student boolean not null default false,
  created_at timestamptz not null default now(),
  unique (student_id, kind, legacy_id)
);
create index on public.exams (student_id, exam_date desc);

create table public.exam_sections (
  exam_id uuid not null references public.exams(id) on delete cascade,
  section_key text not null,
  correct integer not null default 0 check (correct >= 0),
  wrong integer not null default 0 check (wrong >= 0),
  primary key (exam_id, section_key)
);

create table public.exam_schedule (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  legacy_id text,
  exam_date date not null,
  kind text not null,
  name text not null,
  coach_status text check (coach_status in ('solved', 'missed')),
  marked_solved boolean not null default false,
  unique (student_id, legacy_id)
);
create index on public.exam_schedule (student_id, exam_date);

-- Program ve ödev --------------------------------------------------------

create table public.study_plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  legacy_id text,
  title text not null,
  mode text check (mode in ('tyt', 'field', 'mix')),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  created_at timestamptz not null default now(),
  unique (student_id, legacy_id)
);

create table public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  legacy_id text,
  task_date date not null,
  subject text not null,
  topic text not null,
  topic_minutes integer not null default 0,
  question_minutes integer not null default 0,
  question_count integer not null default 0,
  review_minutes integer not null default 0,
  note text,
  completed boolean not null default false,
  solved integer check (solved between 0 and 5000),
  minutes integer check (minutes between 0 and 10000),
  updated_at timestamptz not null default now(),
  unique (plan_id, legacy_id)
);
create index on public.study_tasks (plan_id, task_date);

create table public.homework (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject text not null,
  topic text not null,
  target_count integer check (target_count > 0),
  due_date date not null,
  note text,
  solved integer check (solved between 0 and 5000),
  minutes integer check (minutes between 0 and 10000),
  attempts integer not null default 0,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.homework (student_id, due_date);

-- Yetki yardımcıları -----------------------------------------------------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()) and role = 'admin')
$$;

create function public.is_approved_coach(_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coaches where user_id = _user_id and status = 'approved')
$$;

-- Koç yalnızca kendi öğrencisini, yönetici herkesi yönetir.
create function public.can_manage_student(_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or exists (
    select 1 from public.students s join public.coaches c on c.user_id = s.coach_id
    where s.id = _student_id and s.coach_id = (select auth.uid()) and c.status = 'approved')
$$;

create function public.is_own_student(_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.students where id = _student_id and user_id = (select auth.uid()))
$$;

-- Erişim kuralları -------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['user_roles','coaches','students','student_contacts','student_requests',
    'parent_links','custom_topics','topic_videos','topic_progress','exams','exam_sections',
    'exam_schedule','study_plans','study_tasks','homework'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;

  -- Öğrenciye bağlı tablolar: koç yönetir, öğrenci kendi kaydını okur.
  foreach t in array array['topic_progress','exams','exam_schedule','study_plans','homework'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "koc yonetir" on public.%I for all to authenticated
      using (public.can_manage_student(student_id)) with check (public.can_manage_student(student_id))', t);
    execute format('create policy "ogrenci okur" on public.%I for select to authenticated
      using (public.is_own_student(student_id))', t);
  end loop;

  foreach t in array array['student_contacts','parent_links'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "koc yonetir" on public.%I for all to authenticated
      using (public.can_manage_student(student_id)) with check (public.can_manage_student(student_id))', t);
  end loop;

  foreach t in array array['custom_topics','topic_videos'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "koc yonetir" on public.%I for all to authenticated
      using (coach_id = (select auth.uid()) and public.is_approved_coach(coach_id))
      with check (coach_id = (select auth.uid()) and public.is_approved_coach(coach_id))', t);
    execute format('create policy "ogrencisi okur" on public.%I for select to authenticated
      using (public.is_admin() or exists (select 1 from public.students s
        where s.coach_id = %I.coach_id and s.user_id = (select auth.uid())))', t, t);
  end loop;
end $$;

create policy "kendi rolunu okur" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

-- Koç kendi durumunu onaylayamaz: status sütununa yazma izni yok, onay fonksiyonla yapılır.
grant insert (user_id, display_name), update (display_name) on public.coaches to authenticated;
create policy "onayli koclar gorunur" on public.coaches for select to authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or public.is_admin());
create policy "koc basvurur" on public.coaches for insert to authenticated
  with check (user_id = (select auth.uid())
    and not exists (select 1 from public.students s where s.user_id = (select auth.uid())));
create policy "koc adini degistirir" on public.coaches for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- user_id sütununa istemciden yazılamaz: hesap yalnızca approve_student_request ile bağlanır.
grant insert (coach_id, full_name, exam_type, grade, subject, level, target_net, tyt_target_net,
    ayt_target_net, topic_target, target_university, target_department, target_score, target_rank),
  update (full_name, exam_type, grade, subject, level, target_net, tyt_target_net,
    ayt_target_net, topic_target, target_university, target_department, target_score, target_rank),
  delete on public.students to authenticated;
create policy "ogrenci okuma" on public.students for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin()
    or (coach_id = (select auth.uid()) and public.is_approved_coach(coach_id)));
create policy "koc ogrenci ekler" on public.students for insert to authenticated
  with check (coach_id = (select auth.uid()) and public.is_approved_coach(coach_id));
create policy "koc ogrenci duzenler" on public.students for update to authenticated
  using (public.can_manage_student(id)) with check (public.can_manage_student(id));
create policy "koc ogrenci siler" on public.students for delete to authenticated
  using (public.can_manage_student(id));

grant insert, delete on public.student_requests to authenticated;
create policy "istek okuma" on public.student_requests for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin()
    or (coach_id = (select auth.uid()) and public.is_approved_coach(coach_id)));
create policy "ogrenci istek gonderir" on public.student_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_approved_coach(coach_id)
    and not exists (select 1 from public.students s where s.user_id = (select auth.uid())));
create policy "istek silinir" on public.student_requests for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin()
    or (coach_id = (select auth.uid()) and public.is_approved_coach(coach_id)));

grant insert, update, delete on public.exam_sections, public.study_tasks to authenticated;
create policy "koc yonetir" on public.exam_sections for all to authenticated
  using (exists (select 1 from public.exams e where e.id = exam_id and public.can_manage_student(e.student_id)))
  with check (exists (select 1 from public.exams e where e.id = exam_id and public.can_manage_student(e.student_id)));
create policy "ogrenci okur" on public.exam_sections for select to authenticated
  using (exists (select 1 from public.exams e where e.id = exam_id and public.is_own_student(e.student_id)));
create policy "koc yonetir" on public.study_tasks for all to authenticated
  using (exists (select 1 from public.study_plans p where p.id = plan_id and public.can_manage_student(p.student_id)))
  with check (exists (select 1 from public.study_plans p where p.id = plan_id and public.can_manage_student(p.student_id)));
create policy "ogrenci okur" on public.study_tasks for select to authenticated
  using (exists (select 1 from public.study_plans p where p.id = plan_id and public.is_own_student(p.student_id)));

-- İşlemler ---------------------------------------------------------------

create function public.set_coach_status(_coach_id uuid, _status public.approval_status) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Bu işlem için yönetici olmalısın.'; end if;
  update public.coaches set status = _status where user_id = _coach_id;
  if not found then raise exception 'Koç bulunamadı.'; end if;
end $$;

-- Öğrenci isteğini onaylar. _student_id verilirse koçun listesindeki hesapsız kayda bağlar,
-- verilmezse yeni öğrenci açar.
create function public.approve_student_request(_user_id uuid, _student_id uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare r public.student_requests; result uuid;
begin
  select * into r from public.student_requests where user_id = _user_id for update;
  if not found or not (public.is_admin()
      or (r.coach_id = (select auth.uid()) and public.is_approved_coach(r.coach_id))) then
    raise exception 'İstek bulunamadı.';
  end if;
  if _student_id is null then
    insert into public.students (coach_id, user_id, full_name, exam_type, grade)
    values (r.coach_id, r.user_id, r.full_name, r.exam_type, r.grade) returning id into result;
  else
    update public.students set user_id = r.user_id
    where id = _student_id and coach_id = r.coach_id and user_id is null returning id into result;
    if result is null then raise exception 'Bu öğrenci kaydı zaten bir hesaba bağlı.'; end if;
  end if;
  delete from public.student_requests where user_id = _user_id;
  return result;
end $$;

create function public.log_study_task(_task_id uuid, _completed boolean, _solved integer default null, _minutes integer default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.study_tasks t set completed = _completed, solved = _solved, minutes = _minutes, updated_at = now()
  from public.study_plans p
  where t.id = _task_id and p.id = t.plan_id and public.is_own_student(p.student_id);
  if not found then raise exception 'Görev bulunamadı.'; end if;
end $$;

create function public.submit_homework(_id uuid, _solved integer, _minutes integer default null) returns void
language plpgsql security definer set search_path = '' as $$
declare hw public.homework;
begin
  select * into hw from public.homework where id = _id and public.is_own_student(student_id) for update;
  if not found then raise exception 'Ödev bulunamadı.'; end if;
  if hw.due_date < (now() at time zone 'Europe/Istanbul')::date then raise exception 'Teslim tarihi geçti.'; end if;
  if _solved is null then raise exception 'Çözülen soru sayısını yaz.'; end if;
  update public.homework set solved = _solved, minutes = _minutes, attempts = attempts + 1, submitted_at = now()
  where id = _id;
end $$;

-- Yalnızca bu dosyadaki fonksiyonlar: Supabase'in hazır fonksiyonlarına izin açılmaz.
do $$
declare f text;
begin
  foreach f in array array['is_admin', 'is_approved_coach', 'can_manage_student', 'is_own_student',
    'set_coach_status', 'approve_student_request', 'log_study_task', 'submit_homework'] loop
    execute format('revoke execute on function public.%I from public, anon', f);
    execute format('grant execute on function public.%I to authenticated, service_role', f);
  end loop;
end $$;
