import { BookOpenCheck, CalendarCheck, CalendarClock, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronLeft, FolderUp, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Bos, Card, Hata, Yukleniyor } from "@/components/ui/card";
import { useOgrencilerim, type OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";
import { HazirPlanFormu } from "@/features/program/HazirPlanFormu";
import { cn, hataMetni } from "@/lib/utils";
import { CumartesiPlani } from "./CumartesiPlani";
import { OgrenciSecici } from "./OgrenciSecici";
import { TopluDeneme } from "./TopluDeneme";
import { TopluDosya } from "./TopluDosya";
import { TopluOdev } from "./TopluOdev";
import { TopluOneri } from "./TopluOneri";
import { TopluTakvim } from "./TopluTakvim";

const TURLER = [
  { id: "oneri", ad: "Ödev önerileri", icon: Lightbulb },
  { id: "odev", ad: "Ödev ver", icon: BookOpenCheck },
  { id: "deneme", ad: "Deneme sonucu gir", icon: ChartNoAxesColumnIncreasing },
  { id: "takvim", ad: "Deneme planla", icon: CalendarClock },
  { id: "cumartesi", ad: "Cumartesi planı", icon: CalendarCheck },
  { id: "plan", ad: "Program ver", icon: CalendarDays },
  { id: "dosya", ad: "PDF dağıt", icon: FolderUp },
] as const;

/** Koçun birden çok öğrenciye aynı anda yaptığı işler. */
export function TopluSayfasi() {
  const [p, setP] = useSearchParams();
  const tur = TURLER.find((t) => t.id === p.get("tur"))?.id ?? "odev";
  const ogrenciler = useOgrencilerim();
  const [bilgi, setBilgi] = useState("");
  const git = (id: string) => { setBilgi(""); setP({ tur: id }, { replace: true }); };
  // Kayıttan sonra form sıfırlansın diye anahtar değişir.
  const [sira, setSira] = useState(0);
  const bitti = (m: string) => { setBilgi(m); setSira((n) => n + 1); window.scrollTo({ top: 0, behavior: "smooth" }); };
  return (
    <div className="grid gap-4">
      <div className="koyu-zemin rounded-3xl p-5 shadow-soft">
        <Link to="/koc" className="inline-flex items-center gap-1 text-sm font-semibold opacity-85 hover:opacity-100"><ChevronLeft className="size-4" aria-hidden /> Öğrencilerim</Link>
        <h1 className="mt-2 text-2xl font-extrabold">Toplu işlemler</h1>
        <p className="text-sm opacity-85">Bir sınıfa ya da seçtiğin öğrencilere tek seferde</p>
      </div>
      <nav aria-label="Toplu işlem türü" className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
        {TURLER.map(({ id, ad, icon: Icon }) => (
          <button key={id} type="button" aria-current={id === tur ? "page" : undefined} onClick={() => git(id)}
            className={cn("flex items-center gap-2.5 rounded-2xl border p-3 text-left text-sm font-semibold transition-colors", id === tur ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40")}>
            <Icon className="size-5 shrink-0" aria-hidden />{ad}
          </button>
        ))}
      </nav>
      {bilgi && <p role="status" className="flex items-center gap-2 rounded-2xl bg-success/12 px-4 py-3 font-semibold text-success"><Check className="size-5 shrink-0" aria-hidden />{bilgi}</p>}
      {ogrenciler.error && <Hata>{hataMetni(ogrenciler.error)}</Hata>}
      {ogrenciler.isPending && <Yukleniyor />}
      {ogrenciler.data && (ogrenciler.data.length === 0 ? <Bos>Henüz öğrenci eklemedin.</Bos> : (
        <div key={`${tur}${sira}`} className="min-w-0">
          {tur === "oneri" && <TopluOneri ogrenciler={ogrenciler.data} />}
          {tur === "odev" && <TopluOdev ogrenciler={ogrenciler.data} bitti={bitti} />}
          {tur === "deneme" && <TopluDeneme ogrenciler={ogrenciler.data} bitti={bitti} />}
          {tur === "takvim" && <TopluTakvim ogrenciler={ogrenciler.data} bitti={bitti} />}
          {tur === "cumartesi" && <CumartesiPlani ogrenciler={ogrenciler.data} bitti={bitti} />}
          {tur === "plan" && <TopluPlan ogrenciler={ogrenciler.data} bitti={bitti} />}
          {tur === "dosya" && <TopluDosya ogrenciler={ogrenciler.data} bitti={bitti} />}
        </div>
      ))}
    </div>
  );
}

function TopluPlan({ ogrenciler, bitti }: { ogrenciler: OgrenciKaydi[]; bitti: (m: string) => void }) {
  const [secili, setSecili] = useState(new Set<string>());
  const secilen = ogrenciler.filter((o) => secili.has(o.id));
  return (
    <Card title="Program ver" icon={CalendarDays} alt="Hazır bir planı ya da başka öğrencinin programını çok kişiye ver">
      <div className="grid gap-4">
        <OgrenciSecici ogrenciler={ogrenciler} secili={secili} degis={setSecili} />
        {secilen.length > 0 ? <HazirPlanFormu ogrenciler={secilen} bitti={() => bitti(`${secilen.length} öğrenciye program verildi.`)} /> : <Bos>Önce öğrenci seç.</Bos>}
      </div>
    </Card>
  );
}
