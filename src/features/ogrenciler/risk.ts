import { TUR_ADI } from "@/features/denemeler/bolumler";
import { netYaz } from "@/features/denemeler/sonuc";
import type { DenemeTuru } from "@/lib/net";
import { gunEkle, tarihYaz } from "@/lib/tarih";

export type Durum = {
  student_id: string; last_login: string | null; recent_total: number; recent_done: number; missed_homework: number;
  last_exam: string | null; net_kind: DenemeTuru | null; net_change: number | null;
};

/** Koçun dikkatini çekecek durumlar. Hesabı olmayan öğrenci için yalnızca denemelere bakılır. */
export function uyarilar(d: Durum, gun: string, hesapli: boolean): string[] {
  const oran = d.recent_total ? d.recent_done / d.recent_total : 1;
  return [
    hesapli && d.missed_homework > 0 && `Son 7 günde ${d.missed_homework} ödevi teslim etmedi`,
    hesapli && oran < 0.5 && `Son 3 günde ${d.recent_total} görevden ${d.recent_done} tanesini yaptı`,
    d.net_change !== null && d.net_change < -0.5 && d.net_kind && `${TUR_ADI[d.net_kind]} neti ${netYaz(-d.net_change)} düştü`,
    d.last_exam !== null && d.last_exam < gunEkle(gun, -14) && `14 günden uzun süredir deneme yok (son: ${tarihYaz(d.last_exam)})`,
  ].filter((x) => x !== false && x !== null) as string[];
}
