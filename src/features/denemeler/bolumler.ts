import type { DenemeTuru } from "@/lib/net";
import type { Sinav } from "@/features/ogrenciler/sinavlar";

/** sorular: kitapçıktaki soru numaraları; anahtarla kontrol ederken sayımı kolaylaştırır. */
export type Bolum = { key: string; label: string; total: number; group?: string; sorular?: string };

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
// Üniversite girişindeki eski YDS: 100 soru. yds100: 2003-2009, yds2001: 2000-2002 dağılımı.
const YDS100: Bolum[] = [
  { key: "yds100-vocab", label: "Kelime Bilgisi", total: 10, sorular: "1-10" },
  { key: "yds100-grammar", label: "Dilbilgisi", total: 12, sorular: "11-22" },
  { key: "yds100-cloze", label: "Cloze Test", total: 10, sorular: "23-32" },
  { key: "yds100-sentence", label: "Cümle Tamamlama", total: 10, sorular: "33-42" },
  { key: "yds100-question", label: "Cevaba Uygun Soruyu Bulma", total: 4, sorular: "43-46" },
  { key: "yds100-translation-en-tr", label: "İngilizce - Türkçe Çeviri", total: 4, sorular: "47-50" },
  { key: "yds100-translation-tr-en", label: "Türkçe - İngilizce Çeviri", total: 4, sorular: "51-54" },
  { key: "yds100-reading", label: "Okuma Parçaları", total: 21, sorular: "55-75" },
  { key: "yds100-restatement", label: "Yakın Anlamlı Cümleyi Bulma", total: 5, sorular: "76-80" },
  { key: "yds100-paragraph", label: "Paragraf Tamamlama", total: 5, sorular: "81-85" },
  { key: "yds100-situation", label: "Verilen Durumda Söylenecek Sözü Bulma", total: 5, sorular: "86-90" },
  { key: "yds100-dialogue", label: "Diyalog Tamamlama", total: 5, sorular: "91-95" },
  { key: "yds100-irrelevant", label: "Anlam Bütünlüğünü Bozan Cümle", total: 5, sorular: "96-100" },
];
const YDS2001: Bolum[] = [
  { key: "yds2001-vocab", label: "Kelime Bilgisi", total: 6, sorular: "1-6" },
  { key: "yds2001-grammar", label: "Dilbilgisi", total: 12, sorular: "7-18" },
  { key: "yds2001-sentence", label: "Cümle Tamamlama", total: 6, sorular: "19-24" },
  { key: "yds2001-translation-en-tr", label: "İngilizce - Türkçe Çeviri", total: 8, sorular: "25-32" },
  { key: "yds2001-translation-tr-en", label: "Türkçe - İngilizce Çeviri", total: 8, sorular: "33-40" },
  { key: "yds2001-reading", label: "Okuma Parçaları", total: 21, sorular: "41-61" },
  { key: "yds2001-restatement", label: "Yakın Anlamlı Cümleyi Bulma", total: 7, sorular: "62-68" },
  { key: "yds2001-paragraph", label: "Paragraf Tamamlama", total: 8, sorular: "69-76" },
  { key: "yds2001-situation", label: "Verilen Durumda Söylenecek Sözü Bulma", total: 8, sorular: "77-84" },
  { key: "yds2001-dialogue", label: "Diyalog Tamamlama", total: 8, sorular: "85-92" },
  { key: "yds2001-irrelevant", label: "Anlam Bütünlüğünü Bozan Cümle", total: 8, sorular: "93-100" },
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
const KPDS: Bolum[] = [
  { key: "kpds-vocab", label: "Kelime Bilgisi", total: 5, sorular: "1-5" },
  { key: "kpds-grammar", label: "Dilbilgisi", total: 10, sorular: "6-15" },
  { key: "kpds-cloze", label: "Cloze Test", total: 10, sorular: "16-25" },
  { key: "kpds-sentence", label: "Cümle Tamamlama", total: 10, sorular: "26-35" },
  { key: "kpds-translation-en-tr", label: "İngilizce - Türkçe Çeviri", total: 5, sorular: "36-40" },
  { key: "kpds-translation-tr-en", label: "Türkçe - İngilizce Çeviri", total: 5, sorular: "41-45" },
  { key: "kpds-paragraph", label: "Paragraf Tamamlama", total: 6, sorular: "46-51" },
  { key: "kpds-situation", label: "Verilen Durumda Söylenecek Sözü Bulma", total: 6, sorular: "52-57" },
  { key: "kpds-irrelevant", label: "Anlam Bütünlüğünü Bozan Cümle", total: 6, sorular: "58-63" },
  { key: "kpds-restatement", label: "Yakın Anlamlı Cümleyi Bulma", total: 6, sorular: "64-69" },
  { key: "kpds-dialogue", label: "Diyalog Tamamlama", total: 6, sorular: "70-75" },
  { key: "kpds-reading", label: "Okuma Parçaları", total: 25, sorular: "76-100" },
];
const KPDS80: Bolum[] = [
  { key: "kpds-vocab", label: "Kelime Bilgisi", total: 5, sorular: "1-5" },
  { key: "kpds-grammar", label: "Dilbilgisi", total: 9, sorular: "6-14" },
  { key: "kpds-cloze", label: "Cloze Test", total: 10, sorular: "15-24" },
  { key: "kpds-sentence", label: "Cümle Tamamlama", total: 10, sorular: "25-34" },
  { key: "kpds-reading", label: "Okuma Parçaları", total: 20, sorular: "35-54" },
  { key: "kpds-dialogue", label: "Diyalog Tamamlama", total: 4, sorular: "55-58" },
  { key: "kpds-restatement", label: "Yakın Anlamlı Cümleyi Bulma", total: 4, sorular: "59-62" },
  { key: "kpds-situation", label: "Verilen Durumda Söylenecek Sözü Bulma", total: 4, sorular: "63-66" },
  { key: "kpds-paragraph", label: "Paragraf Tamamlama", total: 4, sorular: "67-70" },
  { key: "kpds-translation-en-tr", label: "İngilizce - Türkçe Çeviri", total: 3, sorular: "71-73" },
  { key: "kpds-translation-tr-en", label: "Türkçe - İngilizce Çeviri", total: 3, sorular: "74-76" },
  { key: "kpds-irrelevant", label: "Anlam Bütünlüğünü Bozan Cümle", total: 4, sorular: "77-80" },
];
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
  tyt: "TYT", ayt: "AYT", ydt: "YDT", yds: "YDS", yds100: "Eski YDS 2003-2009", yds2001: "Eski YDS 2000-2002", yokdil: "YÖKDİL", kpds: "KPDS", kpds80: "KPDS 2012", lgs: "LGS",
  genel: "Genel", kazanim: "Kazanım kavrama", brans: "Branş",
};

/** Öğrencinin girebileceği deneme türleri; ilki varsayılandır. */
export function denemeTurleri(sinav: Sinav): DenemeTuru[] {
  if (sinav === "LGS") return ["lgs"];
  if (sinav === "YDT") return ["ydt", "yds", "yds100", "yds2001", "yokdil", "kpds", "kpds80", "tyt"];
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
    case "yds100": return YDS100;
    case "yds2001": return YDS2001;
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

const TUM: Partial<Record<DenemeTuru, Bolum[]>> = { tyt: TYT, ayt: AYT, ydt: YDT, yds: YDS, yds100: YDS100, yds2001: YDS2001, yokdil: YOKDIL, kpds: KPDS, kpds80: KPDS80, lgs: LGS, kazanim: KAZANIM, brans: BRANS };
/** Alan ayrımı yapmadan bölümün tanımı. */
export const bolumBul = (tur: DenemeTuru, key: string) => TUM[tur]?.find((b) => b.key === key);
