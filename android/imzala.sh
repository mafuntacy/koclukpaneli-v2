#!/usr/bin/env bash
# Kullanım: ANDROID_HOME=... imzala.sh <üretilmiş proje> <anahtar klasörü> <çıktı.apk>
# Anahtar klasöründe koclukpaneli.keystore ve sifre.txt olmalı; ikisi de depoya girmez.
set -euo pipefail
proje=$1 anahtar=$2 cikti=$3
araclar="$ANDROID_HOME/build-tools/35.0.0"
# jcenter kapandı
sed -i 's/jcenter()/mavenCentral()/' "$proje/build.gradle"
(cd "$proje" && gradle --no-daemon -q assembleRelease)
"$araclar/zipalign" -f -p 4 "$proje/app/build/outputs/apk/release/app-release-unsigned.apk" "$cikti"
"$araclar/apksigner" sign --ks "$anahtar/koclukpaneli.keystore" --ks-key-alias koclukpaneli --ks-pass "file:$anahtar/sifre.txt" "$cikti"
rm -f "$cikti.idsig"
"$araclar/apksigner" verify --print-certs "$cikti"
