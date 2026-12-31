import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Denemeler } from "@/features/denemeler/Denemeler";
import { KonuTakibi } from "@/features/konular/KonuTakibi";
import type { Ogrenci } from "./sinavlar";

export function OgrenciSekmeleri({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const [sekme, setSekme] = useState<"denemeler" | "konular">("denemeler");
  return (
    <div className="grid gap-4">
      <div className="flex gap-2">
        {([["denemeler", "Denemeler"], ["konular", "Konular"]] as const).map(([v, ad]) => (
          <Button key={v} aria-pressed={sekme === v} variant={sekme === v ? "default" : "outline"} onClick={() => setSekme(v)}>{ad}</Button>
        ))}
      </div>
      {sekme === "denemeler" ? <Denemeler ogrenci={ogrenci} koc={koc} /> : <KonuTakibi ogrenci={ogrenci} duzenlenebilir={koc} />}
    </div>
  );
}
