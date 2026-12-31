import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type Sayilar = Record<"streak" | "solved" | "minutes" | "week_solved" | "tasks_done" | "homework_done" | "homework_full" | "homework_ontime" | "exams" | "net_gain", number>;
export type Rozet = {
  id: string; sort: number; tier: "easy" | "medium" | "hard" | "special"; icon: string; label: string; description: string;
  metric: keyof Sayilar | null; threshold: number | null;
};

export const useSayilar = (ogrenciId: string) => useQuery({
  queryKey: ["sayilar", ogrenciId],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("student_stats", { _student_id: ogrenciId });
    if (error) throw error;
    return data as Sayilar;
  },
});

export const useRozetler = (ogrenciId: string) => useQuery({
  queryKey: ["rozetler", ogrenciId],
  queryFn: async () => {
    const [hepsi, benim] = await Promise.all([
      supabase.from("badges").select("id, sort, tier, icon, label, description, metric, threshold").order("sort"),
      supabase.from("student_badges").select("badge_id, earned_at").eq("student_id", ogrenciId).order("earned_at", { ascending: false }),
    ]);
    const hata = hepsi.error ?? benim.error;
    if (hata) throw hata;
    return { hepsi: hepsi.data as Rozet[], kazanilan: new Map((benim.data ?? []).map((r) => [r.badge_id as string, r.earned_at as string])) };
  },
});

/** Kazanılmaya en yakın rozetler. */
export function siradakiler(hepsi: Rozet[], kazanilan: ReadonlyMap<string, string>, sayilar: Sayilar, n: number): Rozet[] {
  const oran = (r: Rozet) => Number(sayilar[r.metric!]) / r.threshold!;
  return hepsi.filter((r) => r.metric && r.metric !== "homework_ontime" && !kazanilan.has(r.id)).sort((a, b) => oran(b) - oran(a) || a.sort - b.sort).slice(0, n);
}
