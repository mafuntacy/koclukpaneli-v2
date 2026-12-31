-- Denemeyi ve bölümlerini tek işlemde kaydeder; yarım kayıt kalmaz.
-- Koç kendi öğrencisi için, öğrenci kendisi için çağırır. Öğrenci yalnızca kendi girdiği denemeyi değiştirebilir.
create function public.save_exam(
  _student_id uuid, _kind text, _name text, _exam_date date, _sections jsonb,
  _total integer default null, _note text default null, _exam_id uuid default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  manages boolean := public.can_manage_student(_student_id);
  result uuid;
begin
  if not manages and not public.is_own_student(_student_id) then raise exception 'Öğrenci bulunamadı.'; end if;
  if length(trim(coalesce(_name, ''))) not between 1 and 150 then raise exception 'Deneme adını yaz.'; end if;
  if _exam_date is null or _exam_date > (now() at time zone 'Europe/Istanbul')::date then
    raise exception 'Deneme tarihi bugünden sonra olamaz.'; end if;
  if jsonb_typeof(_sections) is distinct from 'array' or jsonb_array_length(_sections) not between 1 and 30 then
    raise exception 'En az bir bölüm sonucu gir.'; end if;
  if exists (select 1 from jsonb_to_recordset(_sections) as s(key text, correct integer, wrong integer)
      where s.key is null or length(s.key) > 60 or s.correct is null or s.wrong is null
        or s.correct not between 0 and 200 or s.wrong not between 0 and 200) then
    raise exception 'Doğru ve yanlış sayılarını kontrol et.'; end if;

  if _exam_id is null then
    insert into public.exams (student_id, kind, name, exam_date, total, note, entered_by_student)
    values (_student_id, _kind, trim(_name), _exam_date, _total, nullif(trim(_note), ''), not manages)
    returning id into result;
  else
    -- Bölüm girildiği için eski, ayrıntısız toplamlar temizlenir.
    update public.exams set kind = _kind, name = trim(_name), exam_date = _exam_date, total = _total,
      note = nullif(trim(_note), ''), correct = null, wrong = null, blank = null
    where id = _exam_id and student_id = _student_id and (manages or entered_by_student)
    returning id into result;
    if result is null then raise exception 'Deneme bulunamadı.'; end if;
    delete from public.exam_sections where exam_id = result;
  end if;
  insert into public.exam_sections (exam_id, section_key, correct, wrong)
  select result, s.key, s.correct, s.wrong
  from jsonb_to_recordset(_sections) as s(key text, correct integer, wrong integer);
  return result;
end $$;
revoke execute on function public.save_exam from public, anon;
grant execute on function public.save_exam to authenticated, service_role;

create policy "ogrenci kendi girdigini siler" on public.exams for delete to authenticated
  using (entered_by_student and public.is_own_student(student_id));
