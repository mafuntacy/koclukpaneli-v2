export type DenemeTuru = "tyt" | "ayt" | "ydt" | "yds" | "yokdil" | "lgs" | "genel" | "kazanim" | "brans";
export type Sonuc = { correct: number; wrong: number };

/**
 * Eski sitedeki kural korunuyor: YDS ve YÖKDİL'de yanlış doğruyu götürmez,
 * diğer bütün türlerde 4 yanlış 1 doğruyu götürür.
 */
export function netHesapla(tur: DenemeTuru, { correct, wrong }: Sonuc): number {
  return tur === "yds" || tur === "yokdil" ? correct : correct - wrong / 4;
}

export function toplamNet(tur: DenemeTuru, bolumler: Sonuc[]): number {
  return bolumler.reduce((toplam, b) => toplam + netHesapla(tur, b), 0);
}
