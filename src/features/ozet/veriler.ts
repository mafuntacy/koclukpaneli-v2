import { useQuery } from "@tanstack/react-query";
import type { Gorev } from "@/features/program/program";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle } from "@/lib/tarih";

/** Son bir haftanın ve bugünün görevleri. */
export const useYakinGorevler = (ogrenciId: string) => useQuery({
  queryKey: ["yakin-gorevler", ogrenciId, bugun()],
  queryFn: async () => {
    const { data, error } = await supabase.from("study_tasks")
      .select("id, task_date, subject, topic, topic_minutes, question_minutes, question_count, review_minutes, note, completed, solved, minutes, study_plans!inner(student_id)")
      .eq("study_plans.student_id", ogrenciId).gte("task_date", gunEkle(bugun(), -6)).lte("task_date", bugun()).order("task_date", { ascending: false }).order("legacy_id").order("id");
    if (error) throw error;
    return data as unknown as Gorev[];
  },
});

export type Hedef = {
  target_net: number | null; tyt_target_net: number | null; ayt_target_net: number | null;
  target_university: string | null; target_department: string | null; target_score: number | null; target_rank: number | null; league_hidden: boolean;
};
export const HEDEF_ALANLARI = "target_net, tyt_target_net, ayt_target_net, target_university, target_department, target_score, target_rank, league_hidden";
export const useHedef = (ogrenciId: string) => useQuery({
  queryKey: ["hedef", ogrenciId],
  queryFn: async () => {
    const { data, error } = await supabase.from("students").select(HEDEF_ALANLARI).eq("id", ogrenciId).single();
    if (error) throw error;
    return data as Hedef;
  },
});
