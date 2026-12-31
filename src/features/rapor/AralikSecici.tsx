import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bugun, gunEkle } from "@/lib/tarih";
import { cn } from "@/lib/utils";
import { aralikBul, aralikKaydir, type Aralik, type RaporTuru } from "./rapor";

const TURLER: [RaporTuru, string][] = [["hafta", "Haftalık"], ["ay", "Aylık"], ["donem", "Dönem"]];

export function AralikSecici({ aralik, degis }: { aralik: Aralik; degis: (a: Aralik) => void }) {
  return (
    <div className="grid gap-2">
      <div role="group" aria-label="Rapor türü" className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/60 p-1">
        {TURLER.map(([t, ad]) => (
          <button key={t} type="button" aria-pressed={aralik.tur === t} onClick={() => degis(aralikBul(t, t === "hafta" ? gunEkle(bugun(), -2) : bugun()))}
            className={cn("h-10 rounded-xl text-sm font-semibold transition-colors", aralik.tur === t ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{ad}</button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label="Önceki dönem" onClick={() => degis(aralikKaydir(aralik, -1))}><ChevronLeft /></Button>
        <p className="font-display text-center font-bold">{aralik.ad}</p>
        <Button variant="outline" size="icon" aria-label="Sonraki dönem" disabled={aralik.son >= bugun()} onClick={() => degis(aralikKaydir(aralik, 1))}><ChevronRight /></Button>
      </div>
    </div>
  );
}
