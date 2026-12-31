# Eski veriyi taşıma

Bütün dönüştürme ve kontrol, veri sahibinin kendi bilgisayarındaki yerel bir Postgres'te yapılır.
Canlı veritabanına yalnızca son adım yazar ve ondan önce veri sahibinin açık onayı alınır. Dosyalar depoya ve sohbete girmez.

1. PostgreSQL 17 ya da üstü (pg_restore zstd destekli) gerekir. Yerelde boş bir veritabanı aç;
   `anon`, `authenticated`, `service_role` rollerini oluştur.
2. Boş veritabanında önce `create schema auth; create schema extensions; create extension pgcrypto schema extensions;` çalıştır. Yedeği yalnızca tablolar ve veriyle geri yükle. Tetikleyiciler gelmesin diye post-data alınmaz:
   `pg_restore --no-owner --no-privileges --section=pre-data --section=data -n auth -n public -d eski_yerel DOSYA`
3. `alter schema public rename to eski; create schema public;` sonra `supabase/migrations` dosyalarını sırayla çalıştır.
   `auth.users` birincil anahtarı post-data ile geldiği için önce `alter table auth.users add primary key (id);` gerekir.
4. `psql -f aktar.sql`: sayı tablosunu oku. "BAK" yazan her satır açıklanmadan ilerleme.
   "Neti farklı çıkan deneme" sıfır olmalı.
5. Yeni projede aynı e-postayla hesap varsa eskisi atlanır, hedefteki kalır. Atlanan hesabın kayıtları varsa yükleme tümüyle geri alınır.
6. Onay alındıktan sonra boş bir klasörde `disa.sql` (yerel), ardından `yukle.sql` (Supabase) çalışır.
   Bağlantı parolasını veri sahibi kendi terminalinde yazar; komut satırına ya da sohbete yazılmaz.
7. Hedefteki sayıları karşılaştır, bir öğrenci hesabıyla giriş dene, `tasima_*.csv` dosyalarını ve yerel veritabanını sil.

Henüz yeni sitede karşılığı olmayan tablolar (kelime, giriş günleri, haftalık ve aylık raporlar, bildirimler, yapay zekâ sohbeti)
taşınmaz. İlgili özellik yapılınca aynı yedekten alınır; bu yüzden özgün yedek dosyası saklanmalıdır.
