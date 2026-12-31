import { Trophy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Bos, Card, Etiket, Hata, Yukleniyor } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { netYaz } from "@/features/denemeler/sonuc";
import { bugun } from "@/lib/tarih";
import { cn, hataMetni } from "@/lib/utils";
import { ayAdi, sezonAylari, useLig, type LigSatiri } from "./lig";

const MADALYA = ["🥇", "🥈", "🥉"];
const PARCALAR = [["plan", "Program", 30], ["homework", "Ödev", 25], ["study", "Süre", 25], ["exam", "Deneme", 20], ["vocab", "Kelime", null]] as const;

/** ogrenciId'nin sınıf ve alanındaki puan durumu. kelimeVar: dil öğrencilerinde kelime puanı da görünür. */
export function Lig({ ogrenciId, sinif, kelimeVar }: { ogrenciId: string; sinif: string; kelimeVar: boolean }) {
  const aylar = sezonAylari(bugun());
  const [ay, setAy] = useState<string>(aylar[0]!);
  const lig = useLig(ogrenciId, ay || null);
  return (
    <Card title="Sınıf ligi" icon={Trophy} alt={sinif}
      action={
        <Select className="w-36 sm:w-44" aria-label="Dönem" value={ay} onChange={(e) => setAy(e.target.value)}>
          {aylar.map((a) => <option key={a} value={a}>{ayAdi(a)}</option>)}
          <option value="">Sezon geneli</option>
        </Select>
      }>
      {lig.error && <Hata>{hataMetni(lig.error)}</Hata>}
      {lig.isPending && <Yukleniyor />}
      {lig.data?.length === 0 && <Bos>Bu ligde öğrenci yok.</Bos>}
      <ol className="grid gap-2">{lig.data?.map((s, i) => <Satir key={s.student_id ?? i} satir={s} kelimeVar={kelimeVar} />)}</ol>
      <details className="mt-4 text-sm text-muted-foreground">
        <summary className="font-semibold text-primary">Puan nasıl hesaplanıyor?</summary>
        <p className="mt-2">Program görevleri 30, ödevler 25, çalışma süresi 25 (günde 120 dakika tam puan) ve deneme netleri 20 puan üzerindendir.
          {kelimeVar && " Bunun üstüne her yeni kelime 0,5, her tekrar 0,2, tekrar yapılan her gün 1 puan ekler."} Puanlar her ay sıfırdan başlar.</p>
      </details>
    </Card>
  );
}

function Satir({ satir: s, kelimeVar }: { satir: LigSatiri; kelimeVar: boolean }) {
  return (
    <li className={cn("rounded-2xl border", s.mine && !s.student_id && "border-primary bg-primary/8")}>
      <details>
        <summary className="flex items-center gap-3 p-3">
          <span className="font-display w-8 shrink-0 text-center text-lg font-bold">{s.points > 0 && MADALYA[s.place - 1] ? <span className="text-2xl" role="img" aria-label={`${s.place}. sıra`}>{MADALYA[s.place - 1]}</span> : s.place}</span>
          <span className="min-w-0 flex-1 font-medium">{s.full_name}{s.mine && !s.student_id && <Etiket renk="ana" className="ml-2">Sen</Etiket>}</span>
          <span className="font-display text-lg font-bold tabular-nums">{netYaz(s.points)}<span className="ml-1 text-xs font-medium text-muted-foreground">puan</span></span>
        </summary>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 px-3 pb-3 pl-14 text-sm">
          {PARCALAR.filter(([k]) => k !== "vocab" || kelimeVar).map(([k, ad, en]) => (
            <div key={k} className="flex gap-1.5"><dt className="text-muted-foreground">{ad}</dt><dd className="font-semibold">{netYaz(s[k])}{en && <span className="font-normal text-muted-foreground">/{en}</span>}</dd></div>
          ))}
          {s.student_id && <Link className="font-semibold text-primary" to={`/koc/ogrenci/${s.student_id}`}>Öğrenciyi aç</Link>}
        </dl>
      </details>
    </li>
  );
}
