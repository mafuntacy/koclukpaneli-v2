import { gunEkle } from "@/lib/tarih";
import { TUR_ADI } from "./bolumler";
import { sinavBul } from "./cikmis";
import type { Deneme } from "./sonuc";

export type TakvimDenemesi = { id: string; exam_date: string; kind: string; name: string; coach_status: "solved" | "missed" | null; marked_solved: boolean };

/** İki ad da çıkmış sınavsa ve farklıysa: art arda günlerdeki iki denemeden birinin sonucu ötekini çözülmüş göstermesin. */
const baskaSinav = (a: string, b: string) => {
  const x = sinavBul(a), y = sinavBul(b);
  return Boolean(x && y && x !== y);
};

/** Koçun kararı, öğrencinin işareti ya da aynı türde üç gün içinde girilen sonuç denemeyi çözülmüş yapar. */
export function takvimDurumu(t: TakvimDenemesi, denemeler: Pick<Deneme, "kind" | "exam_date" | "name">[], gun: string): "cozuldu" | "cozulmedi" | "yaklasiyor" | "bekliyor" {
  if (t.coach_status) return t.coach_status === "solved" ? "cozuldu" : "cozulmedi";
  const son = gunEkle(t.exam_date, 3);
  if (t.marked_solved || denemeler.some((d) => TUR_ADI[d.kind] === t.kind && d.exam_date >= t.exam_date && d.exam_date <= son && !baskaSinav(t.name, d.name))) return "cozuldu";
  if (t.exam_date > gun) return "yaklasiyor";
  return son < gun ? "cozulmedi" : "bekliyor";
}
