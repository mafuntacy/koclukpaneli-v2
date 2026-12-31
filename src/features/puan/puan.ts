import type { Deneme } from "@/features/denemeler/sonuc";
import type { Sinav } from "@/features/ogrenciler/sinavlar";
import { netHesapla } from "@/lib/net";

/**
 * 2026 YKS sonuçlarından tahmin edilen katsayılar (eski siteden alındı). Resmî katsayılar sınavdan sonra belli olur.
 * bolum: kayıtlı denemedeki bölüm anahtarları; netler bunlardan doldurulur.
 */
export type Alan = "SAY" | "EA" | "SOZ" | "DIL";
type Ders = { key: string; ad: string; en: number; k: number; bolum: string[] };

export const TYT: Ders[] = [
  { key: "tr", ad: "Türkçe", en: 40, k: 2.714, bolum: ["turkce"] },
  { key: "sos", ad: "Sosyal Bilimler", en: 20, k: 3.133, bolum: ["tyt-tarih", "tyt-cografya", "tyt-felsefe", "tyt-din", "sosyal"] },
  { key: "mat", ad: "Temel Matematik", en: 40, k: 3.248, bolum: ["matematik", "tyt-geometri"] },
  { key: "fen", ad: "Fen Bilimleri", en: 20, k: 2.579, bolum: ["tyt-fizik", "tyt-kimya", "tyt-biyoloji", "fen"] },
];
const TYT_TABAN = 150.68;
const MAT = { key: "amat", ad: "AYT Matematik", en: 40, bolum: ["ayt-matematik", "ayt-geometri"] };
const ders = (key: string, ad: string, en: number, k: number, bolum: string) => ({ key, ad, en, k, bolum: [bolum] });

export const ALANLAR: Record<Alan, { ad: string; taban: number; tyt: Record<string, number>; dersler: Ders[] }> = {
  SAY: { ad: "Sayısal", taban: 121.66, tyt: { tr: 1.23, sos: 1.42, mat: 1.472, fen: 1.169 }, dersler: [
    { ...MAT, k: 3.021 }, ders("fiz", "Fizik", 14, 2.535, "ayt-fizik"), ders("kim", "Kimya", 13, 2.516, "ayt-kimya"), ders("bio", "Biyoloji", 13, 2.614, "ayt-biyoloji")] },
  EA: { ad: "Eşit Ağırlık", taban: 123.33, tyt: { tr: 1.199, sos: 1.384, mat: 1.435, fen: 1.139 }, dersler: [
    { ...MAT, k: 2.944 }, ders("edb", "Edebiyat", 24, 3.283, "ayt-edebiyat"), ders("tar1", "Tarih-1", 10, 2.366, "ayt-tarih1"), ders("cog1", "Coğrafya-1", 6, 2.545, "ayt-cografya1")] },
  SOZ: { ad: "Sözel", taban: 122.71, tyt: { tr: 1.144, sos: 1.32, mat: 1.369, fen: 1.087 }, dersler: [
    ders("edb", "Edebiyat", 24, 3.133, "ayt-edebiyat"), ders("tar1", "Tarih-1", 10, 2.258, "ayt-tarih1"), ders("cog1", "Coğrafya-1", 6, 2.429, "ayt-cografya1"),
    ders("tar2", "Tarih-2", 11, 3.236, "ayt-tarih2"), ders("cog2", "Coğrafya-2", 11, 2.933, "ayt-cografya2"), ders("fel", "Felsefe Grubu", 12, 4.203, "ayt-felsefe"), ders("din", "Din Kültürü", 6, 1.992, "ayt-din")] },
  DIL: { ad: "Dil (YDT)", taban: 109.78, tyt: { tr: 1.425, sos: 1.645, mat: 1.705, fen: 1.354 }, dersler: [{ key: "ydt", ad: "YDT İngilizce", en: 80, k: 2.585, bolum: [] }] },
};

/** 2026 yerleştirme puanı → yaklaşık sıralama. */
const SIRALAR: Record<"TYT" | Alan, [number, number][]> = {
  TYT: [[548, 139], [533.8, 1495], [498.5, 15689], [463.2, 54773], [427.9, 119552], [388, 232030], [375, 283220], [357.4, 369147], [322.1, 620025], [286.9, 999658], [251.6, 1476671], [200, 2100000]],
  SAY: [[548, 230], [530.9, 3289], [495.1, 23341], [456.8, 57122], [416, 98404], [370.6, 156822], [358.5, 176183], [342, 206749], [306.2, 292893], [265.4, 447742], [227.1, 705347], [180, 1000000]],
  SOZ: [[548, 4], [541, 6], [497.5, 148], [461.5, 910], [425.5, 4998], [386.3, 26019], [378.5, 34272], [369.4, 46033], [346.2, 91527], [307.2, 236653], [271.2, 465557], [235.2, 771893], [180, 1150000]],
  EA: [[548, 13], [545.7, 18], [501.2, 647], [464.7, 3024], [426.1, 14710], [380.1, 76720], [372.7, 91904], [367, 104628], [347.7, 155442], [307.9, 319088], [269.3, 591725], [232.8, 961096], [180, 1350000]],
  DIL: [[548, 17], [530.2, 228], [491, 2175], [451.8, 7133], [412.6, 17676], [364.1, 37072], [353.8, 41505], [334.2, 49944], [295, 68191], [255.8, 88982], [216.6, 112392], [170, 135000]],
};
function sira(tur: "TYT" | Alan, puan: number): number | null {
  const t = SIRALAR[tur];
  if (puan >= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [p1, s1] = t[i - 1]!, [p2, s2] = t[i]!;
    if (puan >= p2) return Math.round(Math.exp(Math.log(s1) + ((p1 - puan) / (p1 - p2)) * (Math.log(s2) - Math.log(s1))));
  }
  return null;
}

export function puanHesapla(alan: Alan, netler: Record<string, number>, obp: number) {
  const a = ALANLAR[alan];
  const net = (d: Ders) => Math.min(d.en, Math.max(-d.en / 4, netler[d.key] || 0));
  const ek = Math.min(100, Math.max(50, obp)) * 0.6;
  const tyt = Math.min(500, TYT_TABAN + TYT.reduce((t, d) => t + net(d) * d.k, 0)) + ek;
  const alanPuani = Math.min(500, a.taban + TYT.reduce((t, d) => t + net(d) * a.tyt[d.key]!, 0) + a.dersler.reduce((t, d) => t + net(d) * d.k, 0)) + ek;
  return { tyt, alan: alanPuani, tytSira: sira("TYT", tyt), alanSira: sira(alan, alanPuani) };
}

export const alani = (sinav: Sinav): Alan => (sinav === "SAY" || sinav === "EA" || sinav === "SOZ" ? sinav : "DIL");

/** Son TYT ve alan denemesinin netleri. denemeler: yeniden eskiye. */
export function sonNetler(alan: Alan, denemeler: Deneme[]): Record<string, number> {
  const netler: Record<string, number> = {};
  const doldur = (d: Deneme | undefined, dersler: Ders[]) => {
    if (d) for (const x of dersler) netler[x.key] = Math.round(d.exam_sections.filter((s) => x.bolum.includes(s.section_key)).reduce((t, s) => t + netHesapla(d.kind, s), 0) * 100) / 100;
  };
  doldur(denemeler.find((d) => d.kind === "tyt" && d.exam_sections.length), TYT);
  if (alan === "DIL") {
    const d = denemeler.find((x) => x.kind === "ydt");
    if (d) netler.ydt = d.correct !== null ? netHesapla("ydt", { correct: d.correct, wrong: d.wrong ?? 0 }) : d.exam_sections.reduce((t, s) => t + netHesapla("ydt", s), 0);
  } else doldur(denemeler.find((d) => d.kind === "ayt" && d.exam_sections.length), ALANLAR[alan].dersler);
  return netler;
}
