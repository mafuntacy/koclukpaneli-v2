import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, CalendarCheck, ChartNoAxesColumnIncreasing, Clock, FileText, PencilLine } from "lucide-react";
import { useState } from "react";
import { Card, Hata, Sayi, Yukleniyor } from "@/components/ui/card";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { AralikSecici } from "./AralikSecici";
import { PdfHazirla } from "./PdfHazirla";
import { ilkAralik, raporlariGetir, raporOzeti, sureYaz, veliMesaji, waTelefon } from "./rapor";

export function OgrenciRaporu({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const [aralik, setAralik] = useState(ilkAralik);
  const rapor = useQuery({ queryKey: ["rapor", ogrenci.id, aralik.bas, aralik.son], queryFn: async () => (await raporlariGetir([ogrenci], aralik))[0]! });
  const veli = useQuery({
    queryKey: ["veli-telefonu", ogrenci.id],
    enabled: koc,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_contacts").select("parent_phone").eq("student_id", ogrenci.id).maybeSingle();
      if (error) throw error;
      return waTelefon(data?.parent_phone);
    },
  });
  const o = rapor.data && raporOzeti(rapor.data, aralik);
  return (
    <Card title="Çalışma raporu" icon={FileText} alt={koc ? "PDF olarak indir ya da veliye gönder" : "PDF olarak indir ya da paylaş"}>
      <div className="grid gap-4">
        <AralikSecici aralik={aralik} degis={setAralik} />
        {rapor.error && <Hata>{hataMetni(rapor.error)}</Hata>}
        {rapor.isPending && <Yukleniyor />}
        {o && (
          <>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
              <Sayi icon={PencilLine} deger={o.soru} ad="çözülen soru" />
              <Sayi icon={Clock} deger={sureYaz(o.dakika)} ad="çalışma süresi" />
              <Sayi icon={CalendarCheck} deger={o.uyum === null ? "-" : `%${o.uyum}`} ad={o.gorev ? `program, ${o.biten}/${o.gorev} görev` : "program yok"} renk="iyi" />
              <Sayi icon={BookOpenCheck} deger={o.odev ? `${o.teslim}/${o.odev}` : "-"} ad="teslim edilen ödev" />
              <Sayi icon={ChartNoAxesColumnIncreasing} deger={o.deneme} ad="deneme" renk="vurgu" />
            </div>
            <PdfHazirla key={`${aralik.bas}${aralik.son}`} hazirla={async () => (await import("./pdf")).raporPdf([rapor.data], aralik)}
              {...(koc && { mesaj: veliMesaji(rapor.data, aralik), ...(veli.data && { telefon: veli.data }) })} />
          </>
        )}
      </div>
    </Card>
  );
}
