import { bolumBul, TUR_ADI } from "@/features/denemeler/bolumler";
import type { Deneme } from "@/features/denemeler/sonuc";
import type { DenemeTuru } from "@/lib/net";
import type { Odev } from "./useOdevler";

/** Deneme sonuçlarından ödev önerisi. İngilizce kuralları eski sitedekiyle aynıdır: koçun alıştığı sayılar değişmesin. */
export type Oneri = { anahtar: string; subject: string; topic: string; soru: number; neden: string; acik: OneriOdevi | null };
export type OneriOdevi = Pick<Odev, "id" | "subject" | "topic" | "target_count" | "solved" | "submitted_at" | "created_at">;
export type OneriDenemesi = Pick<Deneme, "kind" | "exam_date" | "total" | "exam_sections">;

export const ONERI_NOTU = "Deneme analizi önerisi";
const DIL = new Set<DenemeTuru>(["ydt", "yds", "yds100", "yds2001", "yokdil", "kpds", "kpds80"]);

const sade = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/\s+/g, "");
/** Aynı konu üç sınavda ve eski ödevlerde farklı adlarla geçiyor. */
const KONU = new Map(([
  ["Dilbilgisi", "Dil Bilgisi", "Dil Bilgisi Sorusu"],
  ["Kelime Bilgisi", "Kelime Sorusu"],
  ["Okuma Parçaları / Paragraf Soruları", "Okuma Parçaları", "Paragraf Soruları"],
  ["Karşılıklı Konuşma / Diyalog Tamamlama", "Diyalog Tamamlama"],
  ["Yakın Anlamlı Cümleyi Bulma", "Anlamca En Yakın Cümle", "Anlamca En Yakın Cümle (Restatement)"],
  ["Anlam Bütünlüğünü Bozan Cümle", "Anlamı Bozan Cümle"],
  ["Verilen Durumda Söylenecek Sözü Bulma", "SITUATIONAL EXPRESSIONS"],
  ["Çeviri", "Çeviri (İng-Tür)", "Çeviri (Tür-İng)", "İngilizce - Türkçe Çeviri", "Türkçe - İngilizce Çeviri"],
] as [string, ...string[]][]).flatMap(([ana, ...diger]) => [ana, ...diger].map((ad) => [sade(ad), ana] as const)));
export const konuAdi = (ad: string) => KONU.get(sade(ad)) ?? ad;
const ayniKonu = (a: string, b: string) => sade(konuAdi(a)) === sade(konuAdi(b));

type Bulgu = { konu: string; deneme: number; dogru: number; yanlis: number; bos: number; yanlisDeneme: number; seri: number; bosDeneme: number };
const oran = (b: Bulgu) => (b.dogru + b.yanlis ? b.yanlis / (b.dogru + b.yanlis) : 0);
const onluk = (n: number) => Math.round(n / 10) * 10;
const hedefSoru = (b: Bulgu) => Math.min(300, Math.max(60, onluk(oran(b) * 250 + b.yanlisDeneme * 20)));

/** Yalnızca girilmiş bölümler sayılır, girilmeyen bölüm boş sayılmaz. */
export function dilAnalizi(denemeler: OneriDenemesi[]): Bulgu[] {
  const konular = new Map<string, Bulgu>(), seriBitti = new Set<string>();
  for (const d of [...denemeler].sort((a, b) => b.exam_date.localeCompare(a.exam_date))) {
    // İki yönlü çeviri tek konudur, denemede bir kez sayılır.
    const bu = new Map<string, { dogru: number; yanlis: number; bos: number }>();
    for (const s of d.exam_sections) {
      const bolum = bolumBul(d.kind, s.section_key);
      if (!bolum) continue;
      const konu = konuAdi(bolum.label), x = bu.get(konu) ?? { dogru: 0, yanlis: 0, bos: 0 };
      bu.set(konu, { dogru: x.dogru + s.correct, yanlis: x.yanlis + s.wrong, bos: x.bos + Math.max(0, bolum.total - s.correct - s.wrong) });
    }
    for (const [konu, s] of bu) {
      const b = konular.get(konu) ?? { konu, deneme: 0, dogru: 0, yanlis: 0, bos: 0, yanlisDeneme: 0, seri: 0, bosDeneme: 0 };
      b.deneme++; b.dogru += s.dogru; b.yanlis += s.yanlis; b.bos += s.bos;
      if (s.dogru + s.yanlis === 0) b.bosDeneme++;
      if (s.yanlis > 0) { b.yanlisDeneme++; if (!seriBitti.has(konu)) b.seri++; } else seriBitti.add(konu);
      konular.set(konu, b);
    }
  }
  return [...konular.values()];
}

const bulguYaz = (b: Bulgu) => `${b.deneme} denemede ${b.dogru} doğru, ${b.yanlis} yanlış, ${b.bos} boş. Yanlış oranı %${Math.round(oran(b) * 100)}${b.seri >= 2 ? `, ${b.seri} denemedir üst üste yanlış var` : ""}.`;

/** Teslim edilmemiş ya da eksik çözülmüş en yeni ödev: yenisi açılmaz, bu güncellenir. */
const acikOdev = <T extends OneriOdevi>(odevler: T[]): T | null =>
  odevler.filter((o) => !o.submitted_at || (o.target_count !== null && (o.solved ?? 0) < o.target_count)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;

/** Yeni hedef, önceki ödevin yanlış oranı kadar artmış hâlidir: 200 soru ve %20 yanlış, 240 soru eder. */
export const artanHedef = (hedef: number, yanlis: number, cevaplanan: number) =>
  Math.min(1000, Math.max(hedef + 10, onluk(hedef * (1 + (cevaplanan ? Math.min(1, yanlis / cevaplanan) : 0.2)))));

function dilOnerileri(denemeler: OneriDenemesi[], odevler: OneriOdevi[]): Oneri[] {
  const hepsi = dilAnalizi(denemeler);
  const zayif = (b: Bulgu) => b.deneme >= 2 && (b.yanlisDeneme >= 2 || b.bosDeneme >= 3);
  return hepsi.flatMap((b): (Oneri & { seri: number })[] => {
    const konununki = odevler.filter((o) => ayniKonu(o.topic, b.konu)).sort((x, y) => y.created_at.localeCompare(x.created_at));
    const son = konununki[0], acik = acikOdev(konununki);
    const oneri = (soru: number, neden: string, seri = b.seri) => [{ anahtar: b.konu, subject: "İngilizce", topic: b.konu, soru, neden, acik, seri }];
    if (acik) {
      if (!zayif(b) && !b.yanlis && !b.bos) return [];
      return oneri(Math.max(hedefSoru(b), acik.target_count ?? 0, acik.solved ?? 0), bulguYaz(b));
    }
    const bitis = son?.submitted_at?.slice(0, 10);
    if (son && bitis) {
      const hedef = son.target_count ?? (zayif(b) ? hedefSoru(b) : 60), cozulen = son.solved ?? 0;
      const sonra = dilAnalizi(denemeler.filter((d) => d.exam_date > bitis)).find((x) => x.konu === b.konu);
      if (sonra?.yanlis) {
        const yeni = artanHedef(hedef, sonra.yanlis, sonra.dogru + sonra.yanlis);
        return oneri(yeni, `${hedef} soruluk ödevden sonra: ${bulguYaz(sonra)}`, sonra.seri);
      }
      // Hedefsiz verilmiş ödevde çözülenler önerilen sayıdan düşülür.
      if (zayif(b) && cozulen < hedef) return oneri(hedef - cozulen, `Önceki ödevde ${cozulen} soru çözüldü. ${bulguYaz(b)}`);
    }
    return zayif(b) ? oneri(hedefSoru(b), bulguYaz(b)) : [];
  }).sort((a, b) => b.seri - a.seri || b.soru - a.soru).map(({ seri: _, ...o }) => o);
}

const DERS_KONUSU = "Denemede yanlış ve boş çıkan konular";
const DERS_ESKI: Record<string, string> = { turkce: "tyt-turkce", matematik: "tyt-matematik", sosyal: "tyt-sosyal", fen: "tyt-fen" };

/** Diğer derslerde bölüm ayrıntısı ders kadardır: son beş sonuca göre en çok puan kaçırılan dersler. */
function dersOnerileri(denemeler: OneriDenemesi[], odevler: OneriOdevi[]): Oneri[] {
  const dersler = new Map<string, { ad: string; deneme: number; dogru: number; yanlis: number; soru: number }>();
  for (const d of [...denemeler].sort((a, b) => b.exam_date.localeCompare(a.exam_date))) {
    for (const s of d.exam_sections) {
      // Branş ve genel denemelerde aynı ders birleşir.
      const key = d.kind === "tyt" ? DERS_ESKI[s.section_key] ?? s.section_key : s.section_key;
      const brans = bolumBul("brans", key), bolum = bolumBul(d.kind, s.section_key) ?? brans;
      if (!bolum) continue;
      const x = dersler.get(key) ?? { ad: brans?.label ?? `${TUR_ADI[d.kind]} ${bolum.label}`, deneme: 0, dogru: 0, yanlis: 0, soru: 0 };
      if (x.deneme === 5) continue;
      dersler.set(key, { ad: x.ad, deneme: x.deneme + 1, dogru: x.dogru + s.correct, yanlis: x.yanlis + s.wrong, soru: x.soru + Math.max(s.correct + s.wrong, (d.kind === "brans" && d.total) || bolum.total) });
    }
  }
  return [...dersler].map(([key, x]) => ({ key, ...x, kayip: 1 - x.dogru / x.soru })).filter((x) => x.deneme >= 2 && x.kayip >= 0.3)
    .sort((a, b) => b.kayip - a.kayip).slice(0, 4).map((x) => {
      const acik = acikOdev(odevler.filter((o) => o.topic === DERS_KONUSU && o.subject === x.ad));
      return {
        anahtar: x.key, subject: x.ad, topic: DERS_KONUSU, acik, soru: Math.max(acik?.target_count ?? 0, Math.min(200, Math.max(40, onluk(x.kayip * 200)))),
        neden: `Son ${x.deneme} denemede ${x.soru} sorudan ${x.dogru} doğru, ${x.yanlis} yanlış, ${x.soru - x.dogru - x.yanlis} boş.`,
      };
    });
}

/** Önce İngilizce, sonra diğer dersler. */
export function odevOnerileri(denemeler: OneriDenemesi[], odevler: OneriOdevi[], gun: string): Oneri[] {
  const gelen = denemeler.filter((d) => d.exam_date <= gun);
  return [...dilOnerileri(gelen.filter((d) => DIL.has(d.kind)), odevler), ...dersOnerileri(gelen.filter((d) => !DIL.has(d.kind)), odevler)];
}
