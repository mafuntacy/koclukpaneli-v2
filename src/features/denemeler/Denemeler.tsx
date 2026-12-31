import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChartNoAxesColumnIncreasing, Lightbulb, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Bos, Card, Etiket, Hata, Yukleniyor } from "@/components/ui/card";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { netHesapla } from "@/lib/net";
import { supabase } from "@/lib/supabase";
import { tarihYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { bolumAdi, TUR_ADI } from "./bolumler";
import { DenemeFormu } from "./DenemeFormu";
import { DenemeTakvimi } from "./DenemeTakvimi";
import { NetGrafigi } from "./NetGrafigi";
import { denemeNeti, netFarki, netYaz, type Deneme } from "./sonuc";
import { useDenemeler } from "./useDenemeler";

/** koc: hepsini düzenler. Öğrenci yalnızca kendi girdiği denemeleri düzenler. */
export function Denemeler({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["denemeler", ogrenci.id];
  const [form, setForm] = useState<{ deneme: Deneme | null } | null>(null);
  const [silinecek, setSilinecek] = useState<string | null>(null);

  const denemeler = useDenemeler(ogrenci.id);
  const sil = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("exams").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { setSilinecek(null); return queryClient.invalidateQueries({ queryKey }); },
  });

  if (form) return <DenemeFormu ogrenci={ogrenci} deneme={form.deneme} kapat={() => setForm(null)} />;
  const hata = denemeler.error ?? sil.error;
  const liste = denemeler.data ?? [];

  return (
    <div className="grid gap-4">
    <NetGrafigi liste={liste} />
    {koc && liste.length > 1 && <Link to="?sekme=odevler" className="flex items-center gap-2.5 rounded-2xl border bg-card p-3 text-sm font-semibold shadow-soft hover:border-primary/40 hover:text-primary"><Lightbulb className="size-5 shrink-0 text-primary" aria-hidden />Bu denemelere göre ödev önerilerini gör</Link>}
    <DenemeTakvimi ogrenci={ogrenci} koc={koc} denemeler={liste} />
    <Card title="Deneme sonuçları" icon={ChartNoAxesColumnIncreasing} action={<Button onClick={() => setForm({ deneme: null })}><Plus /> Ekle</Button>}>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {denemeler.isPending && <Yukleniyor />}
      {denemeler.isSuccess && liste.length === 0 && <Bos>Henüz deneme girilmedi.</Bos>}
      <ul className="divide-y">
        {liste.map((d, i) => {
          const fark = netFarki(liste, i);
          return (
            <li key={d.id} className="py-3">
              <details>
                <summary className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="min-w-0"><span className="font-semibold">{d.name}</span><span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Etiket renk="ana">{TUR_ADI[d.kind]}</Etiket>{tarihYaz(d.exam_date)}</span></span>
                  <span className="shrink-0 text-right">
                    <span className="font-display text-lg font-bold">{netYaz(denemeNeti(d))} <span className="text-sm font-semibold">net</span></span>
                    {fark !== null && <span className={`block text-xs font-semibold ${fark > 0 ? "text-success" : fark < 0 ? "text-destructive" : "text-muted-foreground"}`} title="Aynı türdeki önceki denemeye göre">{fark > 0 ? "▲ +" : fark < 0 ? "▼ " : ""}{netYaz(fark)}</span>}
                  </span>
                </summary>
                <ul className="mt-3 grid gap-1 text-sm">
                  {d.exam_sections.map((s) => (
                    <li key={s.section_key} className="flex justify-between gap-3">
                      <span>{bolumAdi(d.kind, ogrenci.exam_type, s.section_key)}</span>
                      <span className="shrink-0 text-muted-foreground">{s.correct} D · {s.wrong} Y · {netYaz(netHesapla(d.kind, s))} net</span>
                    </li>
                  ))}
                </ul>
                {d.note && <p className="mt-2 text-sm">Not: {d.note}</p>}
                {(koc || d.entered_by_student) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => setForm({ deneme: d })}>Düzenle</Button>
                    {silinecek === d.id
                      ? <><Button disabled={sil.isPending} onClick={() => sil.mutate(d.id)}>Evet, sil</Button><Button variant="ghost" onClick={() => setSilinecek(null)}>Vazgeç</Button></>
                      : <Button variant="ghost" onClick={() => setSilinecek(d.id)}>Sil</Button>}
                  </div>
                )}
              </details>
            </li>
          );
        })}
      </ul>
    </Card>
    </div>
  );
}
