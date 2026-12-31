import { Ellipsis } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Denemeler } from "@/features/denemeler/Denemeler";
import { Dosyalar } from "@/features/dosyalar/Dosyalar";
import { Kelimeler } from "@/features/kelime/Kelimeler";
import { KonuTakibi } from "@/features/konular/KonuTakibi";
import { Lig } from "@/features/lig/Lig";
import { Odevler } from "@/features/odevler/Odevler";
import { BugunSayfasi } from "@/features/ozet/BugunSayfasi";
import { KocOzeti } from "@/features/ozet/KocOzeti";
import { Program } from "@/features/program/Program";
import { PuanHesapla } from "@/features/puan/PuanHesapla";
import { OgrenciRaporu } from "@/features/rapor/OgrenciRaporu";
import { Rozetler } from "@/features/rozetler/Rozetler";
import { cn } from "@/lib/utils";
import { dilOgrencisi, sekmeler, useSekme, type Sekme, type SekmeTanimi } from "./sekmeler";
import { sinavAdi, sinifAdi, type Ogrenci } from "./sinavlar";

export function OgrenciSekmeleri({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const liste = sekmeler(ogrenci.exam_type, koc);
  const [sekme, git] = useSekme(liste);
  return (
    <div className={cn("grid gap-4", !koc && "pb-20 sm:pb-0")}>
      <UstSekmeler liste={liste} sekme={sekme} git={git} telefonda={koc} />
      <div key={sekme} className="animate-belir min-w-0">
        {sekme === "ozet" && (koc ? <KocOzeti ogrenci={ogrenci} /> : <BugunSayfasi ogrenci={ogrenci} git={git} />)}
        {sekme === "program" && <Program ogrenci={ogrenci} koc={koc} />}
        {sekme === "odevler" && <Odevler ogrenci={ogrenci} koc={koc} />}
        {sekme === "denemeler" && <Denemeler ogrenci={ogrenci} koc={koc} />}
        {sekme === "konular" && <KonuTakibi ogrenci={ogrenci} duzenlenebilir={koc} />}
        {sekme === "kelimeler" && <Kelimeler ogrenci={ogrenci} koc={koc} />}
        {sekme === "lig" && <Lig ogrenciId={ogrenci.id} kelimeVar={dilOgrencisi(ogrenci.exam_type)} sinif={[ogrenci.grade && sinifAdi(ogrenci.grade), sinavAdi(ogrenci.exam_type)].filter(Boolean).join(", ")} />}
        {sekme === "rozetler" && <Rozetler ogrenci={ogrenci} koc={koc} />}
        {sekme === "dosyalar" && <div className="grid gap-4"><OgrenciRaporu ogrenci={ogrenci} koc={koc} /><Dosyalar ogrenci={ogrenci} koc={koc} /></div>}
        {sekme === "puan" && <PuanHesapla ogrenci={ogrenci} />}
      </div>
      {!koc && <AltCubuk liste={liste} sekme={sekme} git={git} />}
    </div>
  );
}

type Cubuk = { liste: SekmeTanimi[]; sekme: Sekme; git: (s: Sekme) => void };

function UstSekmeler({ liste, sekme, git, telefonda }: Cubuk & { telefonda: boolean }) {
  const secili = useRef<HTMLButtonElement>(null);
  // Süslü parantez şart: yeni tarayıcılarda scrollIntoView bir Promise döndürür, React onu temizlik işlevi sanır.
  useEffect(() => { void secili.current?.scrollIntoView({ block: "nearest", inline: "center" }); }, [sekme]);
  return (
    <nav aria-label="Bölümler" className={cn("kaydirma-gizli gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5 shadow-soft", telefonda ? "flex" : "hidden sm:flex")}>
      {liste.map(({ id, ad, icon: Icon }) => (
        <button key={id} ref={id === sekme ? secili : undefined} type="button" aria-current={id === sekme ? "page" : undefined} onClick={() => git(id)}
          className={cn("flex h-10 shrink-0 grow items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors", id === sekme ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
          <Icon className="size-4" aria-hidden />{ad}
        </button>
      ))}
    </nav>
  );
}

function AltCubuk({ liste, sekme, git }: Cubuk) {
  const [diger, setDiger] = useState(false);
  const alt = liste.slice(0, 4), kalan = liste.slice(4);
  const dugme = (secili: boolean) => cn("flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", secili ? "text-primary" : "text-muted-foreground");
  const simge = (secili: boolean) => cn("grid h-7 w-12 place-items-center rounded-full transition-colors", secili && "bg-primary/12");
  return (
    <div className="sm:hidden">
      {diger && <button type="button" aria-label="Menüyü kapat" className="fixed inset-0 z-30 bg-deep/40" onClick={() => setDiger(false)} />}
      <nav aria-label="Bölümler" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-soft backdrop-blur">
        {diger && (
          <div className="animate-belir grid grid-cols-3 gap-2 border-b p-3">
            {kalan.map(({ id, ad, icon: Icon }) => (
              <button key={id} type="button" aria-current={id === sekme ? "page" : undefined} onClick={() => { setDiger(false); git(id); }} className={cn("flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold", id === sekme && "border-primary bg-primary/8 text-primary")}>
                <Icon className="size-5" aria-hidden />{ad}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-5">
          {alt.map(({ id, ad, icon: Icon }) => {
            const s = !diger && id === sekme;
            return <button key={id} type="button" aria-current={id === sekme ? "page" : undefined} onClick={() => { setDiger(false); git(id); }} className={dugme(s)}><span className={simge(s)}><Icon className="size-5" aria-hidden /></span>{ad}</button>;
          })}
          <button type="button" aria-expanded={diger} onClick={() => setDiger(!diger)} className={dugme(diger || kalan.some((k) => k.id === sekme))}>
            <span className={simge(diger || kalan.some((k) => k.id === sekme))}><Ellipsis className="size-5" aria-hidden /></span>Diğer
          </button>
        </div>
      </nav>
    </div>
  );
}
