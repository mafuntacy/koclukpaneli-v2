export type DenemeTuru = "tyt" | "ayt" | "ydt" | "yds" | "yds100" | "yds2001" | "yokdil" | "kpds" | "kpds80" | "lgs" | "genel" | "kazanim" | "brans";
export type Sonuc = { correct: number; wrong: number };

/**
 * YDS, YÖKDİL ve KPDS'de yanlış doğruyu götürmez. LGS'de 3, diğer türlerde 4 yanlış 1 doğruyu götürür.
 * Eski site LGS'de de 4 sayıyordu; aktarılan LGS netleri bu yüzden eskisinden farklı görünür.
 */
export function netHesapla(tur: DenemeTuru, { correct, wrong }: Sonuc): number {
  if (tur === "yds" || tur === "yokdil" || tur === "kpds" || tur === "kpds80") return correct;
  return correct - wrong / (tur === "lgs" ? 3 : 4);
}

export function toplamNet(tur: DenemeTuru, bolumler: Sonuc[]): number {
  return bolumler.reduce((toplam, b) => toplam + netHesapla(tur, b), 0);
}
