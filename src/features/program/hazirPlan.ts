import { ogrenciKonulari } from "@/features/konular/konular";
import type { Sinav } from "@/features/ogrenciler/sinavlar";
import { gunEkle } from "@/lib/tarih";
import type { Gorev } from "./program";

type Alan = "SAY" | "EA" | "SOZ";
export type HazirPlanId = "tyt" | `ayt-${Alan}` | `karma-${Alan}` | "ydt" | "yds" | "lgs";
export type YeniGorev = Pick<Gorev, "task_date" | "subject" | "topic" | "topic_minutes" | "question_minutes" | "question_count" | "review_minutes" | "note">;
type Madde = { key: string; subject: string; topic: string; tyt: boolean };

const ALAN_ADI: Record<Alan, string> = { SAY: "Sayısal", EA: "Eşit Ağırlık", SOZ: "Sözel" };
const KISA_AD: Record<string, string> = { "Türk Dili ve Edebiyatı": "Edebiyat", Felsefe: "Felsefe Grubu", "Din Kültürü ve Ahlak Bilgisi": "Din Kültürü" };
const DIL = { ydt: "YDT", yds: "YDS", lgs: "LGS" } as const;

export function hazirPlanAdi(id: HazirPlanId): string {
  if (id === "tyt") return "TYT";
  if (id === "ydt" || id === "yds") return `${DIL[id]} İngilizce`;
  if (id === "lgs") return "LGS İngilizce";
  const [tur, alan] = id.split("-") as ["ayt" | "karma", Alan];
  return tur === "ayt" ? `AYT ${ALAN_ADI[alan]}` : `TYT + AYT ${ALAN_ADI[alan]}`;
}

export function hazirPlanlar(sinav: Sinav): HazirPlanId[] {
  if (sinav === "LGS") return ["lgs"];
  if (sinav === "YDS") return ["yds"];
  if (sinav === "YDT") return ["ydt", "tyt"];
  return [`karma-${sinav}`, "tyt", `ayt-${sinav}`];
}

/** Dersler birbiri ardına değil, sırayla karışık işlenir. */
function karistir(maddeler: Madde[]): Madde[] {
  const dersler = new Map<string, Madde[]>();
  for (const m of maddeler) dersler.set(m.subject, [...(dersler.get(m.subject) ?? []), m]);
  const listeler = [...dersler.values()];
  return Array.from({ length: Math.max(0, ...listeler.map((l) => l.length)) }, (_, i) => listeler.flatMap((l) => l[i] ?? [])).flat();
}

function konular(id: HazirPlanId): Madde[] {
  if (id === "ydt" || id === "yds" || id === "lgs")
    return ogrenciKonulari(DIL[id], null).filter((k) => !k.key.startsWith("TYT|")).map((k) => ({ key: k.key, subject: "İngilizce", topic: k.baslik, tyt: false }));
  const alan = id === "tyt" ? "EA" : (id.split("-")[1] as Alan);
  return ogrenciKonulari(alan, "Mezun").flatMap((k) => {
    const [ders = "", alt = ""] = k.grup.split(" · ");
    const tyt = k.key.startsWith("TYT|");
    if (tyt ? id.startsWith("ayt") : id === "tyt" || alt === "Dil Bilgisi") return [];
    return [{ key: k.key, subject: tyt ? k.grup : `AYT ${KISA_AD[ders] ?? ders}`, topic: k.baslik, tyt }];
  });
}

const haftaGunu = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

/**
 * İlk dörtte üçlük bölümde konular bitirilir, kalan sürede genel tekrar yapılır. Pazar günleri deneme ve analiz vardır,
 * tekrar döneminde çarşambaya bir deneme daha eklenir. Öğrencinin tamamladığı konular konu çalışmasına girmez, tekrara girer.
 */
export function hazirPlanKur(id: HazirPlanId, bas: string, son: string, biten: ReadonlySet<string> = new Set()): YeniGorev[] {
  const gunler: string[] = [];
  for (let g = bas; g <= son && gunler.length < 400; g = gunEkle(g, 1)) gunler.push(g);
  const hepsi = konular(id);
  const [tyt, alan] = [true, false].map((t) => karistir(hepsi.filter((m) => m.tyt === t && !biten.has(m.key)))) as [Madde[], Madde[]];
  const konuGunu = gunler.length < 21 ? gunler.length : Math.round(gunler.length * 0.75);
  const calismaGunu = Math.max(1, gunler.slice(0, konuGunu).filter((g) => haftaGunu(g) !== 0).length);
  const karma = id.startsWith("karma"), dil = id in DIL, tytli = id === "tyt" || karma;
  const sinavAdi = id === "tyt" ? "TYT" : dil ? DIL[id as keyof typeof DIL] : `AYT ${ALAN_ADI[id.split("-")[1] as Alan]}`;

  const gorevler: YeniGorev[] = [];
  const ekle = (task_date: string, subject: string, topic: string, konu: number, soruDk: number, soru: number, tekrar: number) =>
    gorevler.push({ task_date, subject, topic, topic_minutes: konu, question_minutes: soruDk, question_count: soru, review_minutes: tekrar, note: null });
  const deneme = (gun: string, tytMi: boolean) => {
    const [ad, dk, soru] = tytMi ? ["TYT", 165, 120] as const : id === "lgs" ? ["LGS", 155, 90] as const : dil ? [sinavAdi, id === "yds" ? 180 : 120, 80] as const : [sinavAdi, 180, 80] as const;
    ekle(gun, "Deneme", `${ad} denemesi`, 0, dk, soru, 0);
    ekle(gun, "Deneme analizi", "Yanlış ve boşların analizi", 0, 0, 0, 60);
  };
  const tekrarHavuzu = hepsi.filter((m) => biten.has(m.key));
  let ti = 0, ai = 0, ri = 0, hafta = 0;
  const tekrar = (gun: string, adet: number) => {
    for (let k = 0; k < adet && tekrarHavuzu.length; k++) {
      const m = tekrarHavuzu[ri++ % tekrarHavuzu.length]!;
      ekle(gun, m.subject, `${m.topic} (tekrar)`, 20, 45, dil ? 30 : 40, 10);
    }
  };
  gunler.forEach((gun, i) => {
    const g = haftaGunu(gun);
    if (g === 0) { deneme(gun, id === "tyt" || (karma && hafta % 2 === 0)); hafta++; return; }
    if (i < konuGunu) {
      let bugunku = 0;
      const isle = (liste: Madde[], sira: number, konu: number, soruDk: number, soru: number) => {
        const adet = Math.ceil(liste.length / calismaGunu);
        const secilen = liste.slice(sira, sira + adet);
        for (const m of secilen) { ekle(gun, m.subject, m.topic, konu, soruDk, soru, 10); tekrarHavuzu.push(m); bugunku++; }
        return sira + secilen.length;
      };
      ti = karma ? isle(tyt, ti, 40, 40, 40) : isle(tyt, ti, 60, 60, 60);
      ai = dil ? isle(alan, ai, 40, 40, 30) : karma ? isle(alan, ai, 50, 40, 30) : isle(alan, ai, 60, 60, 45);
      tekrar(gun, 2 - bugunku);
    } else if (g === 3) { deneme(gun, tytli); return; }
    else tekrar(gun, 3);
    if (tytli) ekle(gun, "TYT Türkçe", "Paragraf (günlük rutin)", 0, 25, 20, 0);
    if (tytli && g % 2 === 1 && i < konuGunu) ekle(gun, "TYT Matematik", "Problemler (günlük rutin)", 0, 25, 20, 0);
    if (dil) ekle(gun, "İngilizce", "Kelime çalışması (günlük rutin)", 20, 0, 0, 0);
  });
  return gorevler;
}

/** Başka bir programı yeni başlangıç gününe taşır; öğrencinin eski sonuçları kopyalanmaz. */
export function planiTasi(gorevler: YeniGorev[], eskiBas: string, yeniBas: string): YeniGorev[] {
  const fark = Math.round((Date.parse(yeniBas) - Date.parse(eskiBas)) / 86_400_000);
  return gorevler.map((g) => ({
    task_date: gunEkle(g.task_date, fark), subject: g.subject, topic: g.topic, topic_minutes: g.topic_minutes,
    question_minutes: g.question_minutes, question_count: g.question_count, review_minutes: g.review_minutes, note: g.note,
  }));
}

/** Pazar dışındaki günlerin ortalama çalışma süresi, dakika. */
export function gunlukYuk(gorevler: YeniGorev[]): number {
  const haftaIci = gorevler.filter((g) => haftaGunu(g.task_date) !== 0);
  const gun = new Set(haftaIci.map((g) => g.task_date)).size;
  return gun ? Math.round(haftaIci.reduce((t, g) => t + g.topic_minutes + g.question_minutes + g.review_minutes, 0) / gun) : 0;
}
