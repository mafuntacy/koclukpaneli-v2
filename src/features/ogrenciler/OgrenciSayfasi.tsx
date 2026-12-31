import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useHesap } from "@/features/hesap/oturum";
import { supabase } from "@/lib/supabase";
import { OgrenciSekmeleri } from "./OgrenciSekmeleri";

type Yeni = { id: string; icon: string; label: string };

export function OgrenciSayfasi() {
  const ogrenci = useHesap().data!.ogrenci!;
  const queryClient = useQueryClient();
  const [yeniler, setYeniler] = useState<Yeni[]>([]);

  // Giriş gününü yazar, kazanılan rozeti kutlar. Hata olursa öğrencinin işini bölmez, bir sonraki açılışta yeniden denenir.
  const kontrol = useCallback(async (hepsiniYenile: boolean) => {
    const { data, error } = await supabase.rpc("student_checkin");
    const yeni = !error && Array.isArray(data) ? (data as Yeni[]) : [];
    if (yeni.length) setYeniler(yeni);
    if (hepsiniYenile || yeni.length) await queryClient.invalidateQueries();
    else await queryClient.invalidateQueries({ queryKey: ["sayilar"] });
  }, [queryClient]);
  useEffect(() => {
    void kontrol(false);
    // Öğrencinin kaydettiği her iş sayıları, ligi ve rozetleri etkileyebilir.
    return queryClient.getMutationCache().subscribe((e) => {
      if (e.type === "updated" && e.action.type === "success") void kontrol(true);
    });
  }, [kontrol, queryClient]);

  return (
    <>
      <OgrenciSekmeleri ogrenci={ogrenci} koc={false} />
      {yeniler.length > 0 && (
        <div role="status" className="animate-belir fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-highlight bg-card p-4 shadow-2xl sm:bottom-6">
          <span className="text-4xl" aria-hidden>{yeniler[0]!.icon}</span>
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold">{yeniler.length > 1 ? `${yeniler.length} yeni rozet kazandın!` : "Yeni rozet kazandın!"}</p>
            <p className="text-sm text-muted-foreground">{yeniler.map((y) => y.label).join(", ")}</p>
          </div>
          <Button size="icon" variant="ghost" aria-label="Kapat" onClick={() => setYeniler([])}><X /></Button>
        </div>
      )}
    </>
  );
}
