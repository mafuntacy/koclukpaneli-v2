import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { denemeTurleri, TUR_ADI } from "@/features/denemeler/bolumler";
import { CikmisIpucu } from "@/features/denemeler/CikmisPdf";
import type { OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";
import { supabase } from "@/lib/supabase";
import { bugun } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { OgrenciSecici } from "./OgrenciSecici";

/** Aynı denemeyi çok öğrencinin takvimine ekler; bir gün önce hatırlatma gider. */
export function TopluTakvim({ ogrenciler, bitti }: { ogrenciler: OgrenciKaydi[]; bitti: (m: string) => void }) {
  const queryClient = useQueryClient();
  const [secili, setSecili] = useState(new Set<string>());
  const [ad, setAd] = useState("");
  const hedef = secili.size ? ogrenciler.filter((o) => secili.has(o.id)) : ogrenciler;
  const turler = [...new Set(hedef.flatMap((o) => denemeTurleri(o.exam_type)))];
  const ekle = useMutation({
    mutationFn: async (f: FormData) => {
      const { error } = await supabase.from("exam_schedule").insert([...secili].map((student_id) => ({
        student_id, exam_date: String(f.get("tarih")), kind: String(f.get("tur")), name: String(f.get("ad")).trim(),
      })));
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["deneme-takvimi"] });
      bitti(`Deneme ${secili.size} öğrencinin takvimine eklendi.`);
    },
  });
  return (
    <Card title="Deneme planla" icon={CalendarClock} alt="Öğrenciye bir gün önce hatırlatılır">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); ekle.mutate(new FormData(e.currentTarget)); }}>
        <OgrenciSecici ogrenciler={ogrenciler} secili={secili} degis={setSecili} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tarih"><Input name="tarih" type="date" required min={bugun()} /></Field>
          <Field label="Tür"><Select name="tur">{turler.map((t) => <option key={t}>{TUR_ADI[t]}</option>)}</Select></Field>
          <Field label="Deneme adı"><Input name="ad" required maxLength={150} onChange={(e) => setAd(e.target.value)} /></Field>
        </div>
        <CikmisIpucu ad={ad} />
        {ekle.error && <Hata>{hataMetni(ekle.error)}</Hata>}
        <div><Button type="submit" disabled={ekle.isPending || secili.size === 0}>{secili.size ? `${secili.size} öğrencinin takvimine ekle` : "Öğrenci seç"}</Button></div>
      </form>
    </Card>
  );
}
