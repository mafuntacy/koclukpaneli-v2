import { Calculator } from "lucide-react";
import { useState } from "react";
import { Card, Hata, Yukleniyor } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import type { Deneme } from "@/features/denemeler/sonuc";
import { useDenemeler } from "@/features/denemeler/useDenemeler";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { hataMetni } from "@/lib/utils";
import { alani, ALANLAR, puanHesapla, sonNetler, TYT } from "./puan";

export function PuanHesapla({ ogrenci }: { ogrenci: Ogrenci }) {
  const denemeler = useDenemeler(ogrenci.id);
  if (denemeler.error) return <Hata>{hataMetni(denemeler.error)}</Hata>;
  return denemeler.data ? <Hesap ogrenci={ogrenci} denemeler={denemeler.data} /> : <Yukleniyor />;
}

const sayi = (s: string | undefined) => Number((s ?? "").replace(",", ".")) || 0;
const yaz = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Hesap({ ogrenci, denemeler }: { ogrenci: Ogrenci; denemeler: Deneme[] }) {
  const alan = alani(ogrenci.exam_type);
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(sonNetler(alan, denemeler)).map(([k, n]) => [k, String(n).replace(".", ",")])));
  const [obp, setObp] = useState(() => localStorage.getItem("obp") ?? "");
  const s = puanHesapla(alan, Object.fromEntries(Object.entries(v).map(([k, d]) => [k, sayi(d)])), sayi(obp));
  const alanlar = (baslik: string, dersler: typeof TYT) => (
    <fieldset className="mt-5">
      <legend className="font-display mb-2 font-bold">{baslik}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {dersler.map((d) => <Field key={d.key} label={`${d.ad} (${d.en})`}><Input inputMode="decimal" placeholder="Net" value={v[d.key] ?? ""} onChange={(e) => setV({ ...v, [d.key]: e.target.value })} /></Field>)}
      </div>
    </fieldset>
  );
  return (
    <Card title="Puan hesapla" icon={Calculator} alt="Netlerin son denemelerinden dolduruldu, değiştirebilirsin">
      <div className="grid gap-3 sm:grid-cols-2">
        {([["TYT", s.tyt, s.tytSira], [ALANLAR[alan].ad, s.alan, s.alanSira]] as const).map(([ad, puan, sira]) => (
          <div key={ad} className="koyu-zemin rounded-2xl p-4">
            <p className="text-sm opacity-85">{ad} yerleştirme puanı</p>
            <p className="font-display text-3xl font-extrabold">{yaz(puan)}</p>
            <p className="text-sm text-highlight">{sira ? `Yaklaşık ${sira.toLocaleString("tr-TR")}. sıra` : "Sıralama tahmini dışında"}</p>
          </div>
        ))}
      </div>
      {alanlar("TYT netleri", TYT)}
      {alanlar(`${ALANLAR[alan].ad} netleri`, ALANLAR[alan].dersler)}
      <div className="mt-5 max-w-xs">
        <Field label="Diploma notu (50 ile 100 arası)"><Input inputMode="decimal" value={obp} placeholder="50" onChange={(e) => { setObp(e.target.value); localStorage.setItem("obp", e.target.value); }} /></Field>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">2026 sonuçlarına göre yaklaşık bir tahmindir. 2027 katsayıları ve sıralamaları farklı olacaktır.</p>
    </Card>
  );
}
