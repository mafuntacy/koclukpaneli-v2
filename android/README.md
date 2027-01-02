# Android uygulaması (APK)

koclukpaneli.app'i Chrome üzerinden tam ekran açan küçük bir paket (Trusted Web Activity).
Site güncellenince uygulama da güncellenir; yeni APK yalnızca ad, simge ya da paket ayarı değişince gerekir.

- `public/koclukpaneli.apk`: öğrencilerin indirdiği dosya
- `public/.well-known/assetlinks.json`: uygulamayı siteyle eşler. Silinirse uygulamada adres çubuğu görünür.
- İmza anahtarı depoda değildir. Her güncelleme aynı anahtarla imzalanmalıdır.

## Yeni sürüm

1. `twa-manifest.json` içinde `appVersionCode` değerini artır.
2. Boş bir klasörde `npm i @bubblewrap/core@1.28.1`, `uret.cjs` dosyasını oraya kopyala.
3. Depo kökünü 8765 kapısında sun (`python3 -m http.server 8765 --bind 127.0.0.1`), simgeler oradan okunur.
4. `node uret.cjs <twa-manifest.json> <çıktı klasörü>`
5. `ANDROID_HOME=... ./imzala.sh <çıktı klasörü> <anahtar klasörü> public/koclukpaneli.apk`
