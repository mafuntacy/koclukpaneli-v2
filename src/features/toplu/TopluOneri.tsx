import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bos, Hata, Yukleniyor } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { odevOnerileri, type OneriDenemesi } from "@/features/odevler/oneri";
import { OdevOnerileri } from "@/features/odevler/OdevOnerileri";
import { ODEV_ALANLARI, type Odev } from "@/features/odevler/useOdevler";
import { dilOgrencisi } from "@/features/ogrenciler/sekmeler";
import { siniflar, type OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";
import { hepsiniOku } from "@/features/rapor/rapor";
import { supabase } from "@/lib/supabase";
import { bugun } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";

/** Bir sınıfın ödev önerileri tek sayfada. Dil sınıfları önce gelir. */
export function TopluOneri({ ogrenciler }: { ogrenciler: OgrenciKaydi[] }) {
  const gruplar = siniflar(ogrenciler.filter((o) => !o.league_hidden)).sort(([, a], [, b]) => Number(dilOgrencisi(b[0]!.exam_type)) - Number(dilOgrencisi(a[0]!.exam_type)));
  const [secim, setSecim] = useState("");
  const [sinif, uyeler = []] = gruplar.find(([a]) => a === secim) ?? gruplar[0] ?? [];
  const idler = uyeler.map((o) => o.id);
  const veri = useQuery({
    queryKey: ["toplu-oneri", idler],
    enabled: idler.length > 0,
    queryFn: async () => {
      const [denemeler, odevler] = await Promise.all([
        hepsiniOku<OneriDenemesi & { student_id: string }>((i, j) => supabase.from("exams").select("student_id, kind, exam_date, total, exam_sections(section_key, correct, wrong)").in("student_id", idler).order("exam_date").order("id").range(i, j)),
        hepsiniOku<Odev & { student_id: string }>((i, j) => supabase.from("homework").select(`student_id, ${ODEV_ALANLARI}`).in("student_id", idler).order("due_date").order("id").range(i, j)),
      ]);
      return new Map(idler.map((id) => [id, { denemeler: denemeler.filter((d) => d.student_id === id), odevler: odevler.filter((o) => o.student_id === id) }]));
    },
  });
  if (!sinif) return <Bos>Henüz öğrenci yok.</Bos>;
  const onerili = uyeler.filter((o) => { const v = veri.data?.get(o.id); return v && odevOnerileri(v.denemeler, v.odevler, bugun()).length > 0; });
  return (
    <div className="grid gap-4">
      <Field label="Sınıf"><Select value={sinif} onChange={(e) => setSecim(e.target.value)}>{gruplar.map(([a, l]) => <option key={a} value={a}>{a} ({l.length})</option>)}</Select></Field>
      {veri.error && <Hata>{hataMetni(veri.error)}</Hata>}
      {veri.isPending && <Yukleniyor />}
      {veri.data && onerili.length === 0 && <Bos>Bu sınıfta öneri çıkaracak kadar deneme yok. Öğrencinin bölüm sonuçları girilmiş en az iki denemesi olmalı.</Bos>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {onerili.map((o) => <OdevOnerileri key={o.id} ogrenciId={o.id} baslik={o.full_name} {...veri.data!.get(o.id)!} yenile={veri.refetch} />)}
      </div>
    </div>
  );
}
