do $$
declare hata text;
begin
  select string_agg(ad, ', ') into hata from (values
    ('öğrenci sayısı', (select count(*) = 4 from public.students)),
    ('hesap bağı', (select count(*) = 2 from public.students where user_id is not null)),
    ('kayıp öğrenci bağlantıdan açıldı', exists (select 1 from public.students where legacy_id = 's9' and exam_type = 'YDT')),
    ('bekleyen istek', (select count(*) = 1 from public.student_requests)),
    ('deneme sayısı', (select count(*) = 8 from public.exams)),
    ('eski sosyal satırı atıldı', not exists (select 1 from public.exam_sections where section_key = 'sosyal')),
    ('tek başına fen kaldı', exists (select 1 from public.exam_sections where section_key = 'fen')),
    ('özet toplamları', exists (select 1 from public.exams where name = 'Özet' and correct = 60 and wrong = 20)),
    ('yökdil türü', exists (select 1 from public.exams where kind = 'yokdil')),
    ('lgs türü', exists (select 1 from public.exams where kind = 'lgs' and correct = 15)),
    ('öğrenci girişi işareti', (select count(*) = 1 from public.exams where entered_by_student)),
    ('ingilizce konu eşleşti', exists (select 1 from public.topic_progress where topic_key = 'YDT|Yapılar|Modals' and status = 'good')),
    ('silinmiş konu saklandı', exists (select 1 from public.topic_progress where topic_key = 'silinmis-zz99')),
    ('video eşleşti', exists (select 1 from public.topic_videos where topic_key = 'YDT|Yapılar|Modals')),
    ('özel konu', (select count(*) = 1 from public.custom_topics)),
    ('görev kaydı', exists (select 1 from public.study_tasks where legacy_id = 'g1' and completed and solved = 12 and task_date = '2026-10-01')),
    ('görev tarihi', exists (select 1 from public.study_tasks where legacy_id = 'g2' and completed and task_date = '2026-10-10')),
    ('program tekrar etmedi', (select count(*) = 1 from public.study_plans where end_date = '2026-10-14')),
    ('takvim', exists (select 1 from public.exam_schedule where marked_solved)),
    ('veli', exists (select 1 from public.parent_links where token = '11111111-2222-3333-4444-555555555555')),
    ('hedef net', exists (select 1 from public.students where target_net = 70.5)),
    ('ödev', (select count(*) = 2 from public.homework where target_count is null)),
    ('son giriş yapılan hesap kaldı', exists (select 1 from public.students where legacy_id = 's1' and user_id = '00000000-0000-0000-0000-0000000000b1'))
  ) v(ad, ok) where ok is not true;
  if hata is not null then raise exception 'BAŞARISIZ: %', hata; end if;
end $$;
\echo TAŞIMA TESTLERİ GEÇTİ
