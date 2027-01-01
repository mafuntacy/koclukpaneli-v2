import type { DenemeTuru } from "@/lib/net";
import type { Sinav } from "@/features/ogrenciler/sinavlar";

export type Bolum = { key: string; label: string; total: number; group?: string };

// Bölüm anahtarları kayıtlı sonuçlarda kullanılır, değiştirilmemeli.
const TYT = [
  { key: "turkce", label: "Türkçe", total: 40, group: "Türkçe" },
  { key: "tyt-tarih", label: "Tarih", total: 5, group: "Sosyal Bilimler" },
  { key: "tyt-cografya", label: "Coğrafya", total: 5, group: "Sosyal Bilimler" },
  { key: "tyt-felsefe", label: "Felsefe", total: 5, group: "Sosyal Bilimler" },
  { key: "tyt-din", label: "Din Kültürü", total: 5, group: "Sosyal Bilimler" },
  { key: "matematik", label: "Matematik", total: 30, group: "Matematik" },
  { key: "tyt-geometri", label: "Geometri", total: 10, group: "Matematik" },
  { key: "tyt-fizik", label: "Fizik", total: 7, group: "Fen Bilimleri" },
  { key: "tyt-kimya", label: "Kimya", total: 7, group: "Fen Bilimleri" },
  { key: "tyt-biyoloji", label: "Biyoloji", total: 6, group: "Fen Bilimleri" },
] satisfies Bolum[];

const AYT = [
  { key: "ayt-edebiyat", label: "Edebiyat", total: 24, group: "Türk Dili ve Edebiyatı–Sosyal Bilimler-1" },
  { key: "ayt-tarih1", label: "Tarih-1", total: 10, group: "Türk Dili ve Edebiyatı–Sosyal Bilimler-1" },
  { key: "ayt-cografya1", label: "Coğrafya-1", total: 6, group: "Türk Dili ve Edebiyatı–Sosyal Bilimler-1" },
  { key: "ayt-tarih2", label: "Tarih-2", total: 11, group: "Sosyal Bilimler-2" },
  { key: "ayt-cografya2", label: "Coğrafya-2", total: 11, group: "Sosyal Bilimler-2" },
  { key: "ayt-felsefe", label: "Felsefe Grubu", total: 12, group: "Sosyal Bilimler-2" },
  { key: "ayt-din", label: "Din Kültürü", total: 6, group: "Sosyal Bilimler-2" },
  { key: "ayt-matematik", label: "Matematik", total: 30, group: "Matematik Testi" },
  { key: "ayt-geometri", label: "Geometri", total: 10, group: "Matematik Testi" },
  { key: "ayt-fizik", label: "Fizik", total: 14, group: "Fen Bilimleri" },
  { key: "ayt-kimya", label: "Kimya", total: 13, group: "Fen Bilimleri" },
  { key: "ayt-biyoloji", label: "Biyoloji", total: 13, group: "Fen Bilimleri" },
] satisfies Bolum[];

const KAZANIM = [
  { key: "kk-edebiyat", label: "Edebiyat", total: 30 },
  { key: "kk-matematik", label: "Matematik", total: 30 },
  { key: "kk-tarih", label: "Tarih", total: 10 },
  { key: "kk-cografya", label: "Coğrafya", total: 10 },
  { key: "kk-felsefe", label: "Felsefe", total: 5 },
  { key: "kk-din", label: "Din Kültürü", total: 5 },
] satisfies Bolum[];

const YDT: Bolum[] = [
  { key: "vocab", label: "Kelime Bilgisi", total: 5 },
  { key: "grammar", label: "Dilbilgisi", total: 10 },
  { key: "cloze", label: "Cloze Test", total: 5 },
  { key: "sentence", label: "Cümle Tamamlama", total: 8 },
  { key: "reading", label: "Okuma Parçaları / Paragraf Soruları", total: 15 },
  { key: "dialogue", label: "Karşılıklı Konuşma / Diyalog Tamamlama", total: 5 },
  { key: "restatement", label: "Yakın Anlamlı Cümleyi Bulma", total: 5 },
  { key: "situation", label: "Verilen Durumda Söylenecek Sözü Bulma", total: 5 },
  { key: "paragraph", label: "Paragraf Tamamlama", total: 5 },
  { key: "translation-en-tr", label: "İngilizce - Türkçe Çeviri", total: 6 },
  { key: "translation-tr-en", label: "Türkçe - İngilizce Çeviri", total: 6 },
  { key: "irrelevant", label: "Anlam Bütünlüğünü Bozan Cümle", total: 5 },
];
const YDS: Bolum[] = [
  { key: "yds-vocab", label: "Kelime Bilgisi", total: 6 },
  { key: "yds-grammar", label: "Dil Bilgisi", total: 10 },
  { key: "yds-cloze", label: "Cloze Test", total: 10 },
  { key: "yds-sentence", label: "Cümle Tamamlama", total: 10 },
  { key: "yds-translation", label: "Çeviri", total: 6 },
  { key: "yds-reading", label: "Okuma Parçaları", total: 20 },
  { key: "yds-dialogue", label: "Diyalog Tamamlama", total: 5 },
  { key: "yds-restatement", label: "Anlamca En Yakın Cümle", total: 4 },
  { key: "yds-paragraph", label: "Paragraf Tamamlama", total: 4 },
  { key: "yds-irrelevant", label: "Anlamı Bozan Cümle", total: 5 },
];
const YOKDIL: Bolum[] = [
  { key: "yokdil-vocab", label: "Kelime Bilgisi", total: 6 },
  { key: "yokdil-grammar", label: "Dilbilgisi", total: 14 },
  { key: "yokdil-cloze", label: "Cloze Test", total: 10 },
  { key: "yokdil-translation", label: "Çeviri", total: 12 },
  { key: "yokdil-sentence", label: "Cümle Tamamlama", total: 11 },
  { key: "yokdil-paragraph", label: "Paragraf Tamamlama", total: 6 },
  { key: "yokdil-irrelevant", label: "Anlam Bütünlüğünü Bozan Cümle", total: 6 },
  { key: "yokdil-reading", label: "Okuma Parçaları", total: 15 },
];
// Dağılımlar kitapçıklardan sayıldı: 2006-2008 100 soru, 2012 80 soru.
const kpds = (...n: number[]): Bolum[] => ([
  ["vocab", "Kelime Bilgisi"], ["grammar", "Dilbilgisi"], ["cloze", "Cloze Test"], ["sentence", "Cümle Tamamlama"],
  ["translation-en-tr", "İngilizce - Türkçe Çeviri"], ["translation-tr-en", "Türkçe - İngilizce Çeviri"], ["paragraph", "Paragraf Tamamlama"],
  ["situation", "Verilen Durumda Söylenecek Sözü Bulma"], ["irrelevant", "Anlam Bütünlüğünü Bozan Cümle"],
  ["restatement", "Yakın Anlamlı Cümleyi Bulma"], ["dialogue", "Diyalog Tamamlama"], ["reading", "Okuma Parçaları"],
] as const).map(([key, label], i) => ({ key: `kpds-${key}`, label, total: n[i]! }));
const KPDS = kpds(5, 10, 10, 10, 5, 5, 6, 6, 6, 6, 6, 25);
const KPDS80 = kpds(5, 9, 10, 10, 3, 3, 4, 4, 4, 4, 4, 20);
const LGS: Bolum[] = [
  { key: "lgs-turkce", label: "Türkçe", total: 20 },
  { key: "lgs-inkilap", label: "T.C. İnkılap Tarihi", total: 10 },
  { key: "lgs-din", label: "Din Kültürü", total: 10 },
  { key: "lgs-ingilizce", label: "İngilizce", total: 10 },
  { key: "lgs-matematik", label: "Matematik", total: 20 },
  { key: "lgs-fen", label: "Fen Bilimleri", total: 20 },
];

const BRANS: Bolum[] = [
  { key: "tyt-turkce", label: "TYT Türkçe", total: 40 },
  { key: "tyt-tarih", label: "TYT Tarih", total: 5 },
  { key: "tyt-cografya", label: "TYT Coğrafya", total: 5 },
  { key: "tyt-felsefe", label: "TYT Felsefe", total: 5 },
  { key: "tyt-din", label: "TYT Din Kültürü", total: 5 },
  { key: "tyt-sosyal", label: "TYT Sosyal Bilimler (tümü)", total: 20 },
  { key: "tyt-matematik", label: "TYT Matematik", total: 30 },
  { key: "tyt-geometri", label: "TYT Geometri", total: 10 },
  { key: "tyt-temelmat", label: "TYT Temel Matematik (Mat+Geo)", total: 40 },
  { key: "tyt-fizik", label: "TYT Fizik", total: 7 },
  { key: "tyt-kimya", label: "TYT Kimya", total: 7 },
  { key: "tyt-biyoloji", label: "TYT Biyoloji", total: 6 },
  { key: "tyt-fen", label: "TYT Fen Bilimleri (tümü)", total: 20 },
  { key: "ayt-edebiyat", label: "AYT Türk Dili ve Edebiyatı", total: 24 },
  { key: "ayt-tarih1", label: "AYT Tarih-1", total: 10 },
  { key: "ayt-cografya1", label: "AYT Coğrafya-1", total: 6 },
  { key: "ayt-tarih2", label: "AYT Tarih-2", total: 11 },
  { key: "ayt-cografya2", label: "AYT Coğrafya-2", total: 11 },
  { key: "ayt-felsefe", label: "AYT Felsefe Grubu", total: 12 },
  { key: "ayt-din", label: "AYT Din Kültürü", total: 6 },
  { key: "ayt-matematik", label: "AYT Matematik", total: 30 },
  { key: "ayt-geometri", label: "AYT Geometri", total: 10 },
  { key: "ayt-mat-tum", label: "AYT Matematik (Mat+Geo)", total: 40 },
  { key: "ayt-fizik", label: "AYT Fizik", total: 14 },
  { key: "ayt-kimya", label: "AYT Kimya", total: 13 },
  { key: "ayt-biyoloji", label: "AYT Biyoloji", total: 13 },
];

const ALAN_GRUPLARI: Partial<Record<Sinav, string[]>> = {
  EA: ["Matematik Testi", "Türk Dili ve Edebiyatı–Sosyal Bilimler-1"],
  SAY: ["Matematik Testi", "Fen Bilimleri"],
  SOZ: ["Türk Dili ve Edebiyatı–Sosyal Bilimler-1", "Sosyal Bilimler-2"],
};

export const TUR_ADI: Record<DenemeTuru, string> = {
  tyt: "TYT", ayt: "AYT", ydt: "YDT", yds: "YDS", yokdil: "YÖKDİL", kpds: "KPDS", kpds80: "KPDS 2012", lgs: "LGS",
  genel: "Genel", kazanim: "Kazanım kavrama", brans: "Branş",
};

/** Öğrencinin girebileceği deneme türleri; ilki varsayılandır. */
export function denemeTurleri(sinav: Sinav): DenemeTuru[] {
  if (sinav === "LGS") return ["lgs"];
  if (sinav === "YDT") return ["ydt", "yds", "yokdil", "kpds", "kpds80", "tyt"];
  if (sinav === "YDS") return ["yds", "yokdil", "kpds", "kpds80", "tyt"];
  return ["tyt", "ayt", "kazanim", "brans"];
}

/** Branşta bölümler ders seçenekleridir: sonuç tek bölüme girilir. */
export function bolumler(tur: DenemeTuru, sinav: Sinav): Bolum[] {
  switch (tur) {
    case "tyt": return TYT;
    case "ayt": return AYT.filter((b) => ALAN_GRUPLARI[sinav]?.includes(b.group));
    case "ydt": return YDT;
    case "yds": return YDS;
    case "yokdil": return YOKDIL;
    case "kpds": return KPDS;
    case "kpds80": return KPDS80;
    case "lgs": return LGS;
    case "kazanim": return KAZANIM;
    case "brans": return BRANS;
    case "genel": return [];
  }
}

const ESKI: Record<string, string> = { sosyal: "Sosyal Bilimler", fen: "Fen Bilimleri" };
export function bolumAdi(tur: DenemeTuru, sinav: Sinav, key: string): string {
  return bolumler(tur, sinav).find((b) => b.key === key)?.label ?? ESKI[key] ?? key;
}

const TUM: Partial<Record<DenemeTuru, Bolum[]>> = { tyt: TYT, ayt: AYT, ydt: YDT, yds: YDS, yokdil: YOKDIL, kpds: KPDS, kpds80: KPDS80, lgs: LGS, kazanim: KAZANIM, brans: BRANS };
/** Alan ayrımı yapmadan bölümün tanımı. */
export const bolumBul = (tur: DenemeTuru, key: string) => TUM[tur]?.find((b) => b.key === key);
