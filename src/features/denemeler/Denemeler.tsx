import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { netHesapla } from "@/lib/net";
import { supabase } from "@/lib/supabase";
import { tarihYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { bolumAdi, TUR_ADI } from "./bolumler";
import { DenemeFormu } from "./DenemeFormu";
import { denemeNeti, netFarki, netYaz, type Deneme } from "./sonuc";

/** koc: hepsini düzenler. Öğrenci yalnızca kendi girdiği denemeleri düzenler. */
export function Denemeler({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["denemeler", ogrenci.id];
  const [form, setForm] = useState<{ deneme: Deneme | null } | null>(null);
  const [silinecek, setSilinecek] = useState<string | null>(null);

  const denemeler = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("exams")
        .select("id, kind, name, exam_date, correct, wrong, total, note, entered_by_student, exam_sections(section_key, correct, wrong)")
        .eq("student_id", ogrenci.id).order("exam_date", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Deneme[];
    },
  });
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
    <Card title="Denemeler">
      <Button className="mb-3" onClick={() => setForm({ deneme: null })}>Deneme ekle</Button>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {denemeler.isPending && <p>Yükleniyor…</p>}
      {denemeler.isSuccess && liste.length === 0 && <p className="text-sm text-muted-foreground">Henüz deneme girilmedi.</p>}
      <ul className="divide-y">
        {liste.map((d, i) => {
          const fark = netFarki(liste, i);
          return (
            <li key={d.id} className="py-3">
              <details>
                <summary className="flex cursor-pointer items-center justify-between gap-3">
                  <span><span className="font-medium">{d.name}</span><span className="block text-sm text-muted-foreground">{TUR_ADI[d.kind]} · {tarihYaz(d.exam_date)}</span></span>
                  <span className="shrink-0 text-right">
                    <span className="font-semibold">{netYaz(denemeNeti(d))} net</span>
                    {fark !== null && <span className="block text-sm text-muted-foreground">öncekine göre {fark > 0 ? "+" : ""}{netYaz(fark)}</span>}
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
  );
}
