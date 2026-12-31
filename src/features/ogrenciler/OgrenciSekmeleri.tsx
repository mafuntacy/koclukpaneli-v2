import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Denemeler } from "@/features/denemeler/Denemeler";
import { KonuTakibi } from "@/features/konular/KonuTakibi";
import { Odevler } from "@/features/odevler/Odevler";
import { Program } from "@/features/program/Program";
import type { Ogrenci } from "./sinavlar";

const SEKMELER = [["program", "Program"], ["odevler", "Ödevler"], ["denemeler", "Denemeler"], ["konular", "Konular"]] as const;

export function OgrenciSekmeleri({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const [sekme, setSekme] = useState<(typeof SEKMELER)[number][0]>("program");
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-2">
        {SEKMELER.map(([v, ad]) => (
          <Button key={v} className="px-1 sm:px-4" aria-pressed={sekme === v} variant={sekme === v ? "default" : "outline"} onClick={() => setSekme(v)}>{ad}</Button>
        ))}
      </div>
      {sekme === "program" && <Program ogrenci={ogrenci} koc={koc} />}
      {sekme === "odevler" && <Odevler ogrenci={ogrenci} koc={koc} />}
      {sekme === "denemeler" && <Denemeler ogrenci={ogrenci} koc={koc} />}
      {sekme === "konular" && <KonuTakibi ogrenci={ogrenci} duzenlenebilir={koc} />}
    </div>
  );
}
