import { Check, Palette } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { kayitliTema, TEMALAR, temaSec, type Tema } from "./tema";

export function TemaSecici() {
  const [acik, setAcik] = useState(false);
  const [secili, setSecili] = useState<Tema>(kayitliTema);
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => { if (!kutu.current?.contains(e.target as Node)) setAcik(false); };
    const tus = (e: KeyboardEvent) => { if (e.key === "Escape") setAcik(false); };
    document.addEventListener("pointerdown", disari);
    document.addEventListener("keydown", tus);
    return () => { document.removeEventListener("pointerdown", disari); document.removeEventListener("keydown", tus); };
  }, [acik]);

  return (
    <div ref={kutu} className="relative">
      <Button size="icon" className="bg-white/10 shadow-none hover:bg-white/20 [&_svg]:size-5" aria-expanded={acik} aria-label="Renk paleti" title="Renk paleti" onClick={() => setAcik(!acik)}><Palette /></Button>
      {acik && (
        <section aria-label="Renk paleti" className="animate-belir fixed inset-x-3 top-16 z-50 rounded-2xl border bg-card p-4 text-foreground shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-72">
          <h2 className="font-bold">Rengini seç</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {TEMALAR.map((t) => (
              <button key={t.id} type="button" aria-pressed={secili === t.id} onClick={() => { temaSec(t.id); setSecili(t.id); }}
                className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring", secili === t.id ? "border-primary bg-primary/8" : "hover:bg-muted")}>
                <span data-tema={t.id} className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">{secili === t.id && <Check className="size-4" aria-hidden />}</span>
                {t.ad}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Seçimin bu cihazda hatırlanır.</p>
        </section>
      )}
    </div>
  );
}
