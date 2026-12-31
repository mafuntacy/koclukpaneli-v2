import { Award, BookA, BookOpenCheck, Calculator, CalendarDays, ChartNoAxesColumnIncreasing, FileText, House, LibraryBig, Trophy, type LucideIcon } from "lucide-react";
import { useSearchParams } from "react-router";
import type { Sinav } from "./sinavlar";

export type Sekme = "ozet" | "program" | "odevler" | "denemeler" | "konular" | "kelimeler" | "rozetler" | "lig" | "dosyalar" | "puan";
export type SekmeTanimi = { id: Sekme; ad: string; icon: LucideIcon };

export const dilOgrencisi = (sinav: Sinav) => sinav === "YDT" || sinav === "YDS";

/** İlk dördü telefonda alt çubukta durur, kalanı "Diğer" altındadır. */
export function sekmeler(sinav: Sinav, koc: boolean): SekmeTanimi[] {
  const hepsi: (SekmeTanimi | false)[] = [
    { id: "ozet", ad: koc ? "Özet" : "Bugün", icon: House },
    { id: "program", ad: "Program", icon: CalendarDays },
    { id: "odevler", ad: "Ödevler", icon: BookOpenCheck },
    { id: "denemeler", ad: "Denemeler", icon: ChartNoAxesColumnIncreasing },
    { id: "konular", ad: "Konular", icon: LibraryBig },
    dilOgrencisi(sinav) && { id: "kelimeler", ad: "Kelimeler", icon: BookA },
    { id: "lig", ad: "Lig", icon: Trophy },
    { id: "rozetler", ad: "Rozetler", icon: Award },
    { id: "dosyalar", ad: "Raporlar", icon: FileText },
    !koc && sinav !== "LGS" && sinav !== "YDS" && { id: "puan", ad: "Puan hesapla", icon: Calculator },
  ];
  return hepsi.filter((s) => s !== false);
}

/** Açık sekme adreste durur: bildirim doğrudan sekmeye götürür, geri tuşu çalışır. */
export function useSekme(liste: SekmeTanimi[]): [Sekme, (s: Sekme) => void] {
  const [p, setP] = useSearchParams();
  const istenen = p.get("sekme");
  const sekme = liste.find((s) => s.id === istenen)?.id ?? "ozet";
  return [sekme, (s) => { setP(s === "ozet" ? {} : { sekme: s }); window.scrollTo({ top: 0 }); }];
}
