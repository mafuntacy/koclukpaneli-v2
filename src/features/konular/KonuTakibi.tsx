import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { Card, Hata } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { DURUMLAR, grupla, ogrenciKonulari, type KonuDurumu } from "./konular";

type Ilerleme = Record<string, KonuDurumu>;

/** duzenlenebilir: koç durumu değiştirir, öğrenci yalnızca görür. */
export function KonuTakibi({ ogrenci, duzenlenebilir }: { ogrenci: Ogrenci; duzenlenebilir: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["konular", ogrenci.id];
  const gruplar = useMemo(() => grupla(ogrenciKonulari(ogrenci.exam_type, ogrenci.grade)), [ogrenci.exam_type, ogrenci.grade]);

  const ilerleme = useQuery({
    queryKey,
    queryFn: async (): Promise<Ilerleme> => {
      const { data, error } = await supabase.from("topic_progress").select("topic_key, status").eq("student_id", ogrenci.id);
      if (error) throw error;
      return Object.fromEntries(data.map((k) => [k.topic_key, k.status as KonuDurumu]));
    },
  });
  const degistir = useMutation({
    mutationFn: async (v: { key: string; durum: KonuDurumu }) => {
      const { error } = await supabase.from("topic_progress")
        .upsert({ student_id: ogrenci.id, topic_key: v.key, status: v.durum, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    // Seçim hemen görünür; kayıt başarısızsa sunucudaki değere döner.
    onMutate: async (v) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<Ilerleme>(queryKey, (eski) => ({ ...eski, [v.key]: v.durum }));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (ilerleme.isPending) return <p>Yükleniyor…</p>;
  if (ilerleme.error) return <Hata>{hataMetni(ilerleme.error)}</Hata>;
  const durum = (key: string): KonuDurumu => ilerleme.data[key] ?? "not-started";
  const hepsi = gruplar.flatMap(([, k]) => k);
  const biten = hepsi.filter((k) => durum(k.key) === "mastered").length;

  return (
    <Card title="Konu takibi">
      <p className="mb-2 text-sm text-muted-foreground">{hepsi.length} konudan {biten} tanesi tamamlandı.</p>
      <progress className="mb-4 h-2 w-full accent-primary" value={biten} max={hepsi.length} aria-label="Tamamlanan konular" />
      {degistir.error && <Hata>Kaydedilemedi: {hataMetni(degistir.error)}</Hata>}
      <div className="divide-y">
        {gruplar.map(([grup, konular]) => (
          <details key={grup} className="py-1">
            <summary className="cursor-pointer py-2 font-medium">
              {grup} <span className="text-sm font-normal text-muted-foreground">({konular.filter((k) => durum(k.key) === "mastered").length}/{konular.length})</span>
            </summary>
            <ul className="divide-y pl-4">
              {konular.map((k) => (
                <li key={k.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>{k.baslik}</span>
                  {duzenlenebilir ? (
                    <Select className="w-36 shrink-0" aria-label={`${k.baslik} durumu`} value={durum(k.key)}
                      onChange={(e) => degistir.mutate({ key: k.key, durum: e.target.value as KonuDurumu })}>
                      {DURUMLAR.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </Select>
                  ) : (
                    <span className="shrink-0 text-muted-foreground">{DURUMLAR.find((d) => d.value === durum(k.key))?.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </Card>
  );
}
