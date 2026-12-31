import { useQuery } from "@tanstack/react-query";
import { useOturum } from "@/features/hesap/oturum";
import { supabase } from "@/lib/supabase";
import { sinavAdi, sinifAdi, type Ogrenci } from "./sinavlar";

export type OgrenciKaydi = Ogrenci & { user_id: string | null; league_hidden: boolean };

/** "12. Sınıf, Sayısal" */
export const sinifYaz = (o: { exam_type: string; grade: string | null }) => [o.grade && sinifAdi(o.grade), sinavAdi(o.exam_type)].filter(Boolean).join(", ");

export function useOgrencilerim() {
  const uid = useOturum().session!.user.id;
  return useQuery({
    queryKey: ["koc", uid, "ogrenciler"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, coach_id, full_name, exam_type, grade, user_id, league_hidden").eq("coach_id", uid).order("full_name");
      if (error) throw error;
      return data as OgrenciKaydi[];
    },
  });
}

/** Öğrencileri sınıf ve alana göre gruplar. */
export function siniflar<T extends { exam_type: string; grade: string | null }>(ogrenciler: T[]): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const o of ogrenciler) m.set(sinifYaz(o), [...(m.get(sinifYaz(o)) ?? []), o]);
  return [...m].sort(([a], [b]) => a.localeCompare(b, "tr", { numeric: true }));
}
