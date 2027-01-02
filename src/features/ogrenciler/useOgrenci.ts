import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Ogrenci } from "./sinavlar";

export const useOgrenci = (id: string) => useQuery({
  queryKey: ["ogrenci", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("students").select("id, coach_id, full_name, exam_type, grade").eq("id", id).maybeSingle();
    if (error) throw error;
    return data as Ogrenci | null;
  },
});
