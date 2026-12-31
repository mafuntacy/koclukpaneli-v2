import { Target } from "lucide-react";
import { Card, Ilerleme } from "@/components/ui/card";
import { denemeNeti, netYaz, type Deneme } from "@/features/denemeler/sonuc";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import type { DenemeTuru } from "@/lib/net";
import { useHedef } from "./veriler";

/** Hedef nete uzaklık, aynı türdeki son üç denemenin ortalamasına göre. */
export function Hedefler({ ogrenci, denemeler, baslik = "Hedefim" }: { ogrenci: Ogrenci; denemeler: Deneme[]; baslik?: string }) {
  const h = useHedef(ogrenci.id).data;
  if (!h) return null;
  const dil = ogrenci.exam_type === "LGS" || ogrenci.exam_type === "YDT" || ogrenci.exam_type === "YDS";
  const satirlar: [string, DenemeTuru, number | null][] = dil
    ? [[ogrenci.exam_type, ogrenci.exam_type.toLowerCase() as DenemeTuru, h.target_net], ["TYT", "tyt", h.tyt_target_net]]
    : [["TYT", "tyt", h.tyt_target_net ?? h.target_net], ["AYT", "ayt", h.ayt_target_net]];
  const hedefli = satirlar.filter(([, , t]) => Number(t) > 0);
  const okul = [h.target_university, h.target_department].filter(Boolean).join(", ");
  if (!hedefli.length && !okul && !h.target_score && !h.target_rank) return null;
  return (
    <Card title={baslik} icon={Target} alt={okul || undefined}>
      {(h.target_score || h.target_rank) && (
        <p className="mb-3 text-sm">{[h.target_score && `Hedef puan ${netYaz(Number(h.target_score))}`, h.target_rank && `${h.target_score ? "hedef" : "Hedef"} sıralama ${Number(h.target_rank).toLocaleString("tr-TR")}`].filter(Boolean).join(", ")}</p>
      )}
      <div className="grid gap-4">
        {hedefli.map(([ad, tur, hedef]) => {
          const son = denemeler.filter((d) => d.kind === tur).slice(0, 3);
          const ort = son.length ? son.reduce((t, d) => t + denemeNeti(d), 0) / son.length : null;
          const fark = ort === null ? null : Number(hedef) - ort;
          return (
            <div key={ad}>
              <div className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{ad}</span><span className="text-muted-foreground">{ort === null ? "deneme yok" : netYaz(Math.round(ort * 10) / 10)} / {netYaz(Number(hedef))} net</span></div>
              <Ilerleme deger={Math.max(0, ort ?? 0)} en={Number(hedef)} ad={`${ad} hedefi`} />
              {fark !== null && <p className="mt-1 text-xs font-medium text-primary">{fark <= 0 ? "🎉 Hedefe ulaşıldı!" : `Hedefe ${netYaz(Math.round(fark * 10) / 10)} net kaldı`}</p>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
