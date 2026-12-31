import { Button } from "@/components/ui/button";
import { siniflar, type OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";

/** Sınıf sınıf öğrenci seçimi. */
export function OgrenciSecici({ ogrenciler, secili, degis }: { ogrenciler: OgrenciKaydi[]; secili: ReadonlySet<string>; degis: (s: Set<string>) => void }) {
  const cevir = (idler: string[], ekle: boolean) => {
    const yeni = new Set(secili);
    for (const id of idler) if (ekle) yeni.add(id); else yeni.delete(id);
    degis(yeni);
  };
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-medium">Öğrenciler ({secili.size} seçili)</legend>
      <div className="grid max-h-72 gap-3 overflow-y-auto rounded-xl border border-input p-3">
        {siniflar(ogrenciler).map(([ad, liste]) => {
          const hepsi = liste.every((o) => secili.has(o.id));
          return (
            <div key={ad}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">{ad}</p>
                <Button size="sm" variant="ghost" onClick={() => cevir(liste.map((o) => o.id), !hepsi)}>{hepsi ? "Seçimi kaldır" : "Hepsini seç"}</Button>
              </div>
              <div className="grid gap-x-4 sm:grid-cols-2">
                {liste.map((o) => (
                  <label key={o.id} className="flex min-h-9 items-center gap-2.5 text-sm">
                    <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={secili.has(o.id)} onChange={(e) => cevir([o.id], e.target.checked)} />{o.full_name}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
