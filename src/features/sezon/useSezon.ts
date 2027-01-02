import { useQuery } from "@tanstack/react-query";
import { useDenemeler } from "@/features/denemeler/useDenemeler";
import { supabase } from "@/lib/supabase";
import { gunEkle } from "@/lib/tarih";
import { SEZON, sezonOzeti } from "./sezon";

/** Öğrenci kendi kayıtlarını, koç öğrencisininkini okur; erişimi veritabanı kuralları denetler. */
export function useSezon(ogrenciId: string) {
  const denemeler = useDenemeler(ogrenciId);
  const kayit = useQuery({
    queryKey: ["sezon", ogrenciId, SEZON.yil],
    staleTime: Infinity,
    queryFn: async () => {
      const bas = `${SEZON.bas}T00:00:00+03:00`, son = `${gunEkle(SEZON.son, 1)}T00:00:00+03:00`;
      const [gorev, odev, giris, rozet, kelime] = await Promise.all([
        supabase.from("study_tasks").select("completed, solved, minutes, study_plans!inner(student_id)").eq("study_plans.student_id", ogrenciId)
          .gte("task_date", SEZON.bas).lte("task_date", SEZON.son).or("completed.eq.true,solved.gt.0,minutes.gt.0"),
        supabase.from("homework").select("solved, minutes").eq("student_id", ogrenciId).gte("submitted_at", bas).lt("submitted_at", son),
        supabase.from("student_login_days").select("day").eq("student_id", ogrenciId).gte("day", SEZON.bas).lte("day", SEZON.son),
        supabase.from("student_badges").select("badge_id", { count: "exact", head: true }).eq("student_id", ogrenciId).lt("earned_at", son),
        supabase.from("vocabulary").select("id", { count: "exact", head: true }).eq("student_id", ogrenciId).lt("created_at", son),
      ]);
      const hata = gorev.error ?? odev.error ?? giris.error ?? rozet.error ?? kelime.error;
      if (hata) throw hata;
      return { gorevler: gorev.data!, odevler: odev.data!, girisler: giris.data!.map((g) => g.day as string), rozet: rozet.count ?? 0, kelime: kelime.count ?? 0 };
    },
  });
  return {
    ozet: kayit.data && denemeler.data ? sezonOzeti({ ...kayit.data, denemeler: denemeler.data }) : null,
    hata: kayit.error ?? denemeler.error,
  };
}
