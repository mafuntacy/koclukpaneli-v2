import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Deneme } from "./sonuc";

/** Yeniden eskiye. */
export const useDenemeler = (ogrenciId: string) => useQuery({
  queryKey: ["denemeler", ogrenciId],
  queryFn: async () => {
    const { data, error } = await supabase.from("exams")
      .select("id, kind, name, exam_date, correct, wrong, total, note, entered_by_student, exam_sections(section_key, correct, wrong)")
      .eq("student_id", ogrenciId).order("exam_date", { ascending: false }).order("created_at", { ascending: false });
    if (error) throw error;
    return data as Deneme[];
  },
});
