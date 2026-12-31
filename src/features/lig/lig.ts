import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type LigSatiri = {
  student_id: string | null; full_name: string; mine: boolean; plan: number; homework: number; study: number; exam: number; vocab: number; points: number; place: number;
};

/** Sezon 1 Eylül'de başlar. Ay başları yeniden eskiye. */
export function sezonAylari(gun: string): string[] {
  let yil = Number(gun.slice(0, 4)), ay = Number(gun.slice(5, 7));
  const aylar: string[] = [];
  for (;;) {
    aylar.push(`${yil}-${String(ay).padStart(2, "0")}-01`);
    if (ay === 9) return aylar;
    ay = ay === 1 ? 12 : ay - 1;
    if (ay === 12) yil--;
  }
}
export const ayAdi = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { timeZone: "UTC", month: "long", year: "numeric" });

/** ay null ise sezonun tamamı. */
export const useLig = (ogrenciId: string | undefined, ay: string | null) => useQuery({
  queryKey: ["lig", ogrenciId, ay],
  enabled: Boolean(ogrenciId),
  queryFn: async () => {
    const { data, error } = await supabase.rpc("league", { _student_id: ogrenciId, _month: ay });
    if (error) throw error;
    return data as LigSatiri[];
  },
});
