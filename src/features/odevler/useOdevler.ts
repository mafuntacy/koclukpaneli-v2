import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type Odev = {
  id: string; subject: string; topic: string; target_count: number | null; due_date: string; note: string | null;
  solved: number | null; minutes: number | null; submitted_at: string | null; created_at: string;
};

export const ODEV_ALANLARI = "id, subject, topic, target_count, due_date, note, solved, minutes, submitted_at, created_at";

export const useOdevler = (ogrenciId: string) => useQuery({
  queryKey: ["odevler", ogrenciId],
  queryFn: async () => {
    const { data, error } = await supabase.from("homework").select(ODEV_ALANLARI)
      .eq("student_id", ogrenciId).order("due_date", { ascending: false }).order("created_at", { ascending: false });
    if (error) throw error;
    return data as Odev[];
  },
});
