import { netHesapla, toplamNet, type DenemeTuru } from "@/lib/net";

export type Deneme = {
  id: string;
  kind: DenemeTuru;
  name: string;
  exam_date: string;
  correct: number | null;
  wrong: number | null;
  total: number | null;
  note: string | null;
  entered_by_student: boolean;
  exam_sections: { section_key: string; correct: number; wrong: number }[];
};

/** Eski siteden gelen toplam varsa o geçerlidir: bölüm ayrıntısı eksik girilmiş olabilir. */
export function denemeNeti(d: Deneme): number {
  if (d.correct !== null) return netHesapla(d.kind, { correct: d.correct, wrong: d.wrong ?? 0 });
  return toplamNet(d.kind, d.exam_sections);
}

/** Yeniden eskiye sıralı listede, aynı türdeki bir önceki denemeye göre net farkı. */
export function netFarki(liste: Deneme[], sira: number): number | null {
  const d = liste[sira];
  // Branş denemeleri yalnızca aynı dersle karşılaştırılır.
  const onceki = d && liste.slice(sira + 1).find((x) => x.kind === d.kind
    && (d.kind !== "brans" || x.exam_sections[0]?.section_key === d.exam_sections[0]?.section_key));
  return d && onceki ? denemeNeti(d) - denemeNeti(onceki) : null;
}

export const netYaz = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
export const tarihYaz = (iso: string) => iso.split("-").reverse().join(".");
