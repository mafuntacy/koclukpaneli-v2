import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, CirclePlay, LibraryBig } from "lucide-react";
import { useMemo } from "react";
import { Card, Etiket, Hata, Ilerleme, Yukleniyor, type Renk } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { DURUMLAR, grupla, ogrenciKonulari, type KonuDurumu, type OzelKonu } from "./konular";

type Durumlar = Record<string, KonuDurumu>;
const DURUM_RENGI: Record<KonuDurumu, Renk> = { "not-started": "notr", learning: "vurgu", good: "ana", mastered: "iyi" };

/** duzenlenebilir: koç durumu değiştirir, öğrenci yalnızca görür. */
export function KonuTakibi({ ogrenci, duzenlenebilir }: { ogrenci: Ogrenci; duzenlenebilir: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["konular", ogrenci.id];
  const koc = useQuery({
    queryKey: ["koc-konulari", ogrenci.coach_id],
    queryFn: async () => {
      const [ozel, video] = await Promise.all([
        supabase.from("custom_topics").select("topic_key, title, topic_group, exam_type, subject, grade, track").eq("coach_id", ogrenci.coach_id),
        supabase.from("topic_videos").select("topic_key, url").eq("coach_id", ogrenci.coach_id),
      ]);
      const hata = ozel.error ?? video.error;
      if (hata) throw hata;
      return { ozel: ozel.data as OzelKonu[], video: new Map((video.data ?? []).map((v) => [v.topic_key as string, v.url as string])) };
    },
  });
  const gruplar = useMemo(() => grupla(ogrenciKonulari(ogrenci.exam_type, ogrenci.grade, koc.data?.ozel)), [ogrenci.exam_type, ogrenci.grade, koc.data]);

  const ilerleme = useQuery({
    queryKey,
    queryFn: async (): Promise<Durumlar> => {
      const { data, error } = await supabase.from("topic_progress").select("topic_key, status").eq("student_id", ogrenci.id);
      if (error) throw error;
      return Object.fromEntries(data.map((k) => [k.topic_key, k.status as KonuDurumu]));
    },
  });
  const degistir = useMutation({
    mutationFn: async (v: { key: string; durum: KonuDurumu }) => {
      const { error } = await supabase.from("topic_progress")
        .upsert({ student_id: ogrenci.id, topic_key: v.key, status: v.durum, updated_at: new Date().toISOString(), reviews: 0 });
      if (error) throw error;
    },
    // Seçim hemen görünür; kayıt başarısızsa sunucudaki değere döner.
    onMutate: async (v) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<Durumlar>(queryKey, (eski) => ({ ...eski, [v.key]: v.durum }));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (ilerleme.isPending || koc.isPending) return <Yukleniyor />;
  const hata = ilerleme.error ?? koc.error;
  if (hata || !ilerleme.data) return <Hata>{hataMetni(hata)}</Hata>;
  const durum = (key: string): KonuDurumu => ilerleme.data[key] ?? "not-started";
  const hepsi = gruplar.flatMap(([, k]) => k);
  const biten = hepsi.filter((k) => durum(k.key) === "mastered").length;

  return (
    <Card title="Konu takibi" icon={LibraryBig} alt={`${hepsi.length} konudan ${biten} tanesi tamamlandı`}>
      <Ilerleme className="mb-4" deger={biten} en={hepsi.length} ad="Tamamlanan konular" />
      {degistir.error && <Hata>Kaydedilemedi: {hataMetni(degistir.error)}</Hata>}
      <div className="grid gap-2">
        {gruplar.map(([grup, konular]) => (
          <details key={grup} className="group rounded-2xl border">
            <summary className="flex items-center gap-3 px-4 py-3 font-semibold">
              <span className="min-w-0 flex-1">{grup}</span>
              <Etiket renk={konular.every((k) => durum(k.key) === "mastered") ? "iyi" : "notr"}>{konular.filter((k) => durum(k.key) === "mastered").length}/{konular.length}</Etiket>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="divide-y border-t px-4">
              {konular.map((k) => (
                <li key={k.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    {k.baslik}
                    {koc.data?.video.has(k.key) && <a className="mt-1 flex items-center gap-1 font-semibold text-primary" href={koc.data.video.get(k.key)} target="_blank" rel="noreferrer"><CirclePlay className="size-4" aria-hidden /> Video ders</a>}
                  </span>
                  {duzenlenebilir ? (
                    <Select className="w-36 shrink-0" aria-label={`${k.baslik} durumu`} value={durum(k.key)}
                      onChange={(e) => degistir.mutate({ key: k.key, durum: e.target.value as KonuDurumu })}>
                      {DURUMLAR.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </Select>
                  ) : (
                    <Etiket renk={DURUM_RENGI[durum(k.key)]}>{DURUMLAR.find((d) => d.value === durum(k.key))?.label}</Etiket>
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
