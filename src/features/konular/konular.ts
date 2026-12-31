import { CURRICULUM, TYT_SUBJECTS, TYT_TOPICS, type Grade } from "./mufredat";
import type { Sinav } from "@/features/ogrenciler/sinavlar";

export type Konu = { key: string; baslik: string; grup: string };
export type OzelKonu = { topic_key: string; title: string; topic_group: string; exam_type: string; subject: string | null; grade: string | null; track: string | null };
export type KonuDurumu = "not-started" | "learning" | "good" | "mastered";

export const DURUMLAR: { value: KonuDurumu; label: string }[] = [
  { value: "not-started", label: "Başlanmadı" },
  { value: "learning", label: "Öğreniyor" },
  { value: "good", label: "İyi" },
  { value: "mastered", label: "Tamamlandı" },
];

export const ALAN_DERSLERI: Record<"EA" | "SAY" | "SOZ", string[]> = {
  EA: ["Matematik", "Türk Dili ve Edebiyatı", "Tarih", "Coğrafya"],
  SAY: ["Matematik", "Fizik", "Kimya", "Biyoloji"],
  SOZ: ["Türk Dili ve Edebiyatı", "Tarih", "Coğrafya", "Felsefe", "Din Kültürü ve Ahlak Bilgisi"],
};

/** Eski sitede İngilizce konu kimlikleri rastgeleydi; aktarım bunları sınav + başlıkla eşler. */
const INGILIZCE: Record<"LGS" | "YDT" | "YDS", Record<"grammar" | "skill", Record<string, string[]>>> = {
  LGS: {
    grammar: {
      Üniteler: [
        "Unit 1 - Friendship",
        "Unit 2 - Teen Life",
        "Unit 3 - In the Kitchen",
        "Unit 4 - On the Phone",
        "Unit 5 - The Internet",
        "Unit 6 - Adventures",
        "Unit 7 - Tourism",
        "Unit 8 - Chores",
        "Unit 9 - Science",
        "Unit 10 - Natural Forces",
      ],
      "Dil Bilgisi": [
        "Present Simple",
        "Present Continuous",
        "Past Simple",
        "Future (will / be going to)",
        "Modals (can, should, must, may)",
        "Comparatives & Superlatives",
        "Prepositions",
        "Conjunctions (and, but, because, so)",
        "Imperatives",
        "Quantifiers",
      ],
    },
    skill: {
      "Soru Tipleri": [
        "Görsel Okuma",
        "Diyalog Tamamlama",
        "Boşluk Doldurma",
        "Anlamca En Yakın Cümle",
        "Metin Anlama",
        "Grafik / Tablo Yorumlama",
        "Anlam Bütünlüğünü Bozan Cümle",
      ],
      Kelime: ["Ünite Kelimeleri", "Kalıp İfadeler (Functions)"],
    },
  },
  YDT: {
    grammar: {
      Tenses: [
        "Present Simple",
        "Present Continuous",
        "Past Simple",
        "Past Continuous",
        "Present Perfect",
        "Present Perfect Continuous",
        "Past Perfect",
        "Future Forms (will / going to)",
        "Future Perfect & Continuous",
      ],
      Yapılar: [
        "Modals",
        "Passive Voice",
        "Conditionals (Type 0-3)",
        "Wish Clauses",
        "Reported Speech",
        "Gerunds & Infinitives",
        "Causatives",
        "Relative Clauses",
        "Noun Clauses",
        "Adverbial Clauses",
        "Inversion",
      ],
      "Temel Bilgi": [
        "Articles & Determiners",
        "Prepositions",
        "Quantifiers",
        "Comparatives & Superlatives",
        "Conjunctions & Transitions",
        "Word Formation (Türetme)",
        "Phrasal Verbs",
      ],
    },
    skill: {
      "Soru Tipleri": [
        "Kelime Sorusu",
        "Dil Bilgisi Sorusu",
        "Cloze Test",
        "Cümle Tamamlama",
        "Çeviri (İng-Tür)",
        "Çeviri (Tür-İng)",
        "Paragraf Soruları",
        "Diyalog Tamamlama",
        "Anlamca En Yakın Cümle (Restatement)",
        "Paragraf Tamamlama",
        "Anlam Bütünlüğünü Bozan Cümle",
      ],
      "Okuma & Kelime": [
        "Hızlı Okuma",
        "Ana Fikir & Detay",
        "Çıkarım (Inference)",
        "Kelime Dağarcığı",
        "Collocations",
      ],
    },
  },
  YDS: {
    grammar: {
      "Tenses & Yapılar": [
        "Tense Uyumu",
        "Modals & Modal Perfect",
        "Passive Voice",
        "Conditionals & Wish",
        "Reported Speech",
        "Gerunds & Infinitives",
        "Causatives",
        "Relative Clauses",
        "Noun Clauses",
        "Adverbial Clauses",
        "Inversion",
        "Participle Clauses",
      ],
      "Temel Bilgi": [
        "Prepositions",
        "Articles & Determiners",
        "Conjunctions & Transitions",
        "Word Formation (Türetme)",
        "Phrasal Verbs",
        "Quantifiers",
      ],
    },
    skill: {
      "Soru Tipleri": [
        "Kelime Sorusu",
        "Dil Bilgisi Sorusu",
        "Cloze Test",
        "Cümle Tamamlama",
        "Çeviri (İng-Tür)",
        "Çeviri (Tür-İng)",
        "Paragraf Soruları",
        "Diyalog Tamamlama",
        "Anlamca En Yakın Cümle (Restatement)",
        "Paragraf Tamamlama",
        "Anlam Bütünlüğünü Bozan Cümle",
      ],
      "Okuma & Kelime": [
        "Akademik Okuma",
        "Ana Fikir & Detay",
        "Çıkarım (Inference)",
        "Akademik Kelime",
        "Collocations",
        "Idioms",
      ],
    },
  },
};

/**
 * Anahtarlar kayıtlı ilerlemeyi gösterir, değiştirilmemeli. TYT ve alan anahtarları eski siteyle aynıdır.
 * LGS dışındaki herkes TYT konularını, alan öğrencisi sınıfının konularını, dil öğrencisi İngilizce konuları görür.
 */
export function ogrenciKonulari(sinav: Sinav, sinif: string | null, ozel: OzelKonu[] = []): Konu[] {
  const konular: Konu[] = [];
  if (sinav === "LGS" || sinav === "YDT" || sinav === "YDS") {
    for (const gruplar of Object.values(INGILIZCE[sinav]))
      for (const [grup, liste] of Object.entries(gruplar))
        for (const baslik of liste) konular.push({ key: `${sinav}|${grup}|${baslik}`, baslik, grup: `${sinav} · ${grup}` });
  } else {
    const siniflar: Grade[] = sinif === "Mezun" ? ["11", "12"] : [(sinif ?? "9") as Grade];
    for (const ders of ALAN_DERSLERI[sinav])
      for (const s of siniflar)
        for (const [grup, liste] of Object.entries(CURRICULUM[ders]?.[s] ?? {}))
          for (const baslik of liste) konular.push({ key: `${ders}|${s}|${grup}|${baslik}`, baslik, grup: `${ders} · ${grup}` });
  }
  if (sinav !== "LGS")
    for (const ders of TYT_SUBJECTS)
      for (const baslik of TYT_TOPICS[ders.key] ?? []) konular.push({ key: `TYT|${ders.key}|${baslik}`, baslik, grup: `TYT ${ders.label}` });
  for (const o of ozel) {
    const tyt = o.track === "TYT";
    const alan = sinav === "EA" || sinav === "SAY" || sinav === "SOZ";
    const gorunur = tyt ? sinav !== "LGS"
      : alan ? ALAN_DERSLERI[sinav].includes(o.subject ?? "") && o.grade === (sinif ?? "9")
      : o.exam_type === sinav && (o.subject ?? "İngilizce") === "İngilizce";
    if (gorunur) konular.push({ key: o.topic_key, baslik: o.title, grup: `Koçun ekledikleri · ${o.topic_group}` });
  }
  return konular;
}

export function grupla(konular: Konu[]): [string, Konu[]][] {
  const gruplar = new Map<string, Konu[]>();
  for (const k of konular) gruplar.set(k.grup, [...(gruplar.get(k.grup) ?? []), k]);
  return [...gruplar];
}
