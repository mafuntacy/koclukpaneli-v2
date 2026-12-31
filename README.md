# Koçluk Paneli v2

Öğrenci koçluk paneli. React, Vite, TypeScript, Tailwind ve Supabase.

## Çalıştırma

1. `npm install`
2. `.env.example` dosyasını `.env` adıyla kopyala, Supabase projesinin URL'sini ve **publishable** anahtarını yaz.
   `service_role` anahtarı hiçbir zaman bu dosyaya ya da depoya girmez.
3. `supabase/migrations` içindeki şemayı Supabase projesine uygula.
4. `npm run dev`

İlk yönetici, hesabını açtıktan sonra Supabase SQL ekranından eklenir:
`insert into public.user_roles values ('<kullanıcı kimliği>', 'admin');`

## Kontroller

- `npm run build`: tür denetimi ve derleme
- `npm test`: birim testleri
- `supabase/tests/calistir.sh`: erişim kuralları (yerel Postgres ister, root ile çalışmaz)

## Klasörler

- `src/app`: yönlendirme ve giriş koruması
- `src/features`: hesap, öğrenciler, konular, denemeler; her özellik kendi klasöründe
- `src/components`: ortak arayüz parçaları
- `src/lib`: Supabase bağlantısı, net hesabı
- `supabase`: tablolar, erişim kuralları ve testleri

## Öğrenci verisi

Depo herkese açıktır. Veri dışa aktarımları, yedekler, gerçek öğrenci adları ve gizli anahtarlar depoya konmaz.
`.gitignore` bilinen dosya türlerini engeller; örneklerde yalnızca uydurma veri kullanılır.

## Yayın

`main` dalına giren her değişiklik Cloudflare'de kendiliğinden yayınlanır (`wrangler.jsonc`).
Bağlantı değerleri `.env.production` içindedir; ikisi de herkese açık değerlerdir.
