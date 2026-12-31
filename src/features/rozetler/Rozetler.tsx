import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Award, Medal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Etiket, Hata, Ilerleme, Yukleniyor } from "@/components/ui/card";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { cn, hataMetni } from "@/lib/utils";
import { useRozetler, useSayilar, type Rozet, type Sayilar } from "./rozet";

const GRUPLAR = [["easy", "Başlangıç"], ["medium", "Orta"], ["hard", "Zor"]] as const;

export function Rozetler({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const rozetler = useRozetler(ogrenci.id);
  const sayilar = useSayilar(ogrenci.id);
  const ozel = useMutation({
    mutationFn: async (v: { id: string; ver: boolean }) => {
      const tablo = supabase.from("student_badges");
      const { error } = await (v.ver ? tablo.insert({ student_id: ogrenci.id, badge_id: v.id }) : tablo.delete().eq("student_id", ogrenci.id).eq("badge_id", v.id));
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["rozetler", ogrenci.id] }),
  });
  const hata = rozetler.error ?? sayilar.error ?? ozel.error;
  if (hata) return <Hata>{hataMetni(hata)}</Hata>;
  if (!rozetler.data || !sayilar.data) return <Yukleniyor />;
  const { hepsi, kazanilan } = rozetler.data;
  const ozeller = hepsi.filter((r) => r.tier === "special" && (koc || kazanilan.has(r.id)));
  const olculen = hepsi.filter((r) => r.metric);
  const adet = olculen.filter((r) => kazanilan.has(r.id)).length;
  return (
    <div className="grid gap-4">
      <Card title="Rozetler" icon={Award} alt={`${olculen.length} rozetten ${adet} tanesi kazanıldı`}>
        <Ilerleme deger={adet} en={olculen.length} ad="Kazanılan rozetler" />
      </Card>
      {ozeller.length > 0 && (
        <Card title="Özel rozetler" icon={Medal} alt={koc ? "Bu rozetleri sen verirsin" : "Koçunun sana verdikleri"}>
          <ul className="grid gap-2 sm:grid-cols-3">
            {ozeller.map((r) => (
              <li key={r.id} className={cn("flex items-center gap-3 rounded-2xl border p-3", kazanilan.has(r.id) && "border-highlight bg-highlight/15")}>
                <span className="text-3xl" aria-hidden>{r.icon}</span>
                <span className="min-w-0 flex-1 text-sm font-semibold">{r.label}</span>
                {koc && <Button size="sm" variant={kazanilan.has(r.id) ? "ghost" : "outline"} disabled={ozel.isPending} onClick={() => ozel.mutate({ id: r.id, ver: !kazanilan.has(r.id) })}>{kazanilan.has(r.id) ? "Geri al" : "Ver"}</Button>}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {GRUPLAR.map(([tier, ad]) => {
        const grup = olculen.filter((r) => r.tier === tier);
        return (
          <Card key={tier} title={ad} action={<Etiket renk="ana">{grup.filter((r) => kazanilan.has(r.id)).length}/{grup.length}</Etiket>}>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
              {grup.map((r) => <RozetKutusu key={r.id} rozet={r} kazanildi={kazanilan.has(r.id)} sayilar={sayilar.data} />)}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}

export function RozetKutusu({ rozet: r, kazanildi, sayilar }: { rozet: Rozet; kazanildi: boolean; sayilar: Sayilar }) {
  return (
    <li className={cn("flex min-w-0 flex-col items-center rounded-2xl border p-3 text-center", kazanildi ? "border-highlight/60 bg-linear-to-b from-highlight/25 to-transparent" : "bg-muted/40")}>
      <span className={cn("text-4xl leading-tight", !kazanildi && "opacity-35 grayscale")} aria-hidden>{r.icon}</span>
      <p className="mt-1 text-sm leading-tight font-bold">{r.label}</p>
      <p className="mt-1 mb-2 text-xs leading-snug text-muted-foreground">{r.description}</p>
      <div className="mt-auto w-full">
        {kazanildi ? <Etiket renk="iyi">Kazanıldı</Etiket>
          : <Ilerleme className="h-1.5" deger={Number(sayilar[r.metric!])} en={r.threshold!} ad={`${r.label} ilerlemesi`} />}
      </div>
    </li>
  );
}
