import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { TakvimSatiri } from "./takvim";

export const useTakvim = () => useQuery({
  queryKey: ["sinav-takvimi"],
  staleTime: 3600_000,
  queryFn: async () => {
    const { data, error } = await supabase.from("exam_calendar").select("key, year, starts_at, ends_at");
    if (error) throw error;
    return data as TakvimSatiri[];
  },
});

/** Verilen aralıkla yenilenen şimdiki zaman. */
export function useSimdi(ms = 1000): number {
  const [simdi, setSimdi] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setSimdi(Date.now()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return simdi;
}
