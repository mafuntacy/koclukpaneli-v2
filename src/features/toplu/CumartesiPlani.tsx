import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bos, Card, Etiket, Hata, Yukleniyor } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { denemeTurleri, TUR_ADI } from "@/features/denemeler/bolumler";
import { belirsizler, bitenTurlar, cumartesiler, planla, SIRALI, type PlanKaydi } from "@/features/denemeler/cumartesi";
import type { OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";
import { useTakvim } from "@/features/sayac/useTakvim";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle, gunYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { OgrenciSecici } from "./OgrenciSecici";

/** Çözülmemiş çıkmış sınavları cumartesilere dağıtır; liste bitince KPDS'ye, sonra başa döner. */
export function CumartesiPlani({ ogrenciler, bitti }: { ogrenciler: OgrenciKaydi[]; bitti: (m: string) => void }) {
  const queryClient = useQueryClient();
  const dilciler = ogrenciler.filter((o) => denemeTurleri(o.exam_type).includes("kpds"));
  const [secili, setSecili] = useState(new Set<string>());
  const [bas, setBas] = useState(gunEkle(bugun(), 1));
  const [sonSecim, setSon] = useState("");
  const [adet, setAdet] = useState(1);
  const idler = [...secili].sort();

  // Son tarih seçilmediyse YDT gününden önceki gün. Takvim yoksa 20 hafta.
  const ydt = useTakvim().data?.filter((t) => t.key === "YDT").map((t) => t.starts_at.slice(0, 10)).filter((g) => g > bugun()).sort()[0];
  // Sınav haftasının cumartesisi TYT günüdür, plana girmez.
  const sinavaKadar = ydt ? gunEkle(ydt, -2) : gunEkle(bugun(), 140);
  const son = sonSecim || sinavaKadar;

  const veri = useQuery({
    queryKey: ["cumartesi-plani", idler],
    enabled: idler.length > 0,
    queryFn: async () => {
      const [t, d] = await Promise.all([
        supabase.from("exam_schedule").select("name, exam_date, kind, coach_status").in("student_id", idler),
        supabase.from("exams").select("name, exam_date, kind").in("student_id", idler),
      ]);
      if (t.error) throw t.error;
      if (d.error) throw d.error;
      return { takvim: t.data as { name: string; exam_date: string; kind: string; coach_status: string | null }[], sonuc: d.data as { name: string; exam_date: string; kind: string }[] };
    },
  });
  // Koçun "çözülmedi" dediği sınav, başka kimse çözmediyse listeye döner.
  const kayitlar: PlanKaydi[] = veri.data ? [
    ...veri.data.takvim.filter((t) => t.coach_status !== "missed"), ...veri.data.sonuc,
  ].map((x) => ({ ad: x.name, tarih: x.exam_date })) : [];
  const dolu = new Set(veri.data?.takvim.filter((t) => t.kind !== TUR_ADI.tyt).map((t) => t.exam_date));
  const gunler = bas && son ? cumartesiler(bas, son) : [];
  const bos = gunler.filter((g) => !dolu.has(g));
  const plan = planla(kayitlar, bos.flatMap((g) => Array.from({ length: adet }, () => g)), !sonSecim && !!ydt);
  const biten = bitenTurlar(kayitlar);
  const belirsiz = belirsizler(kayitlar);

  const ekle = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("exam_schedule").insert(idler.flatMap((student_id) => plan.map((s) => ({ student_id, exam_date: s.tarih, kind: s.tur, name: s.ad }))));
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all(["deneme-takvimi", "cumartesi-plani"].map((k) => queryClient.invalidateQueries({ queryKey: [k] })));
      bitti(`${plan.length} deneme ${idler.length} öğrencinin takvimine eklendi.`);
    },
  });

  return (
    <Card title="Cumartesi planı" icon={CalendarCheck} alt="Çözülmemiş çıkmış sınavları sıraya koyar; bitince KPDS, sonra baştan">
      {dilciler.length === 0 ? <Bos>Bu plan YDT ve YDS öğrencileri içindir.</Bos> : (
        <div className="grid gap-4">
          <OgrenciSecici ogrenciler={dilciler} secili={secili} degis={setSecili} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Başlangıç"><Input type="date" value={bas} min={bugun()} onChange={(e) => setBas(e.target.value)} /></Field>
            <Field label="Son tarih"><Input type="date" value={son} min={bas} onChange={(e) => setSon(e.target.value)} /></Field>
            <Field label="Her cumartesi"><Select value={adet} onChange={(e) => setAdet(Number(e.target.value))}><option value={1}>1 deneme</option><option value={2}>2 deneme</option></Select></Field>
          </div>
          {veri.error && <Hata>{hataMetni(veri.error)}</Hata>}
          {idler.length > 0 && veri.isPending && <Yukleniyor />}
          {veri.data && (
            <>
              <p role="status" className="text-sm">
                {SIRALI.length} sınavın <strong>{biten.size}</strong> tanesi bu öğrencilere verilmiş, listeden çıkarıldı.
                {gunler.length > bos.length && ` ${gunler.length - bos.length} cumartesi zaten dolu, atlandı.`}
              </p>
              {belirsiz.length > 0 && <p className="text-sm text-muted-foreground">Hangi sınav olduğu anlaşılamadığı için elenmeyenler: {belirsiz.join(", ")}</p>}
              {plan.length === 0 ? <Bos>Bu aralıkta boş cumartesi yok.</Bos> : (
                <ol className="max-h-96 divide-y overflow-y-auto rounded-xl border px-3">
                  {plan.map((s) => (
                    <li key={`${s.tarih}${s.ad}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span><span className="font-semibold">{s.ad}</span><span className="block text-muted-foreground">{gunYaz(s.tarih)}</span></span>
                      <Etiket renk={s.tekrar > 1 ? "vurgu" : "ana"}>{s.tur}</Etiket>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
          {ekle.error && <Hata>{hataMetni(ekle.error)}</Hata>}
          <div><Button disabled={ekle.isPending || !veri.data || plan.length === 0} onClick={() => ekle.mutate()}>{!idler.length ? "Öğrenci seç" : `${plan.length} denemeyi ${idler.length} öğrencinin takvimine ekle`}</Button></div>
        </div>
      )}
    </Card>
  );
}
