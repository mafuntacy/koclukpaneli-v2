import { CIKMIS, type CikmisSinav } from "./cikmisListe";

const HARF: Record<string, string> = { ı: "i", ş: "s", ğ: "g", ç: "c", ö: "o", ü: "u" };
const sade = (s: string) => ` ${s.normalize("NFC").toLocaleLowerCase("tr").replace(/[ışğçöü]/g, (h) => HARF[h]!).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;

const DONEMLER = new Set(["ilkbahar", "sonbahar", "ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik", "1", "2", "3", "4"]);
const ALANLAR = new Set(["fen", "sosyal", "saglik"]);
const DOLGU = new Set(["osym", "osys", "oss", "lys", "universite", "yabanci", "test", "testi", "yks", "cikmis", "soru", "sorular", "sorulari", "sinav", "sinavi", "donem", "donemi", "ingilizce", "dil", "bilimleri", "deneme", "denemesi", "orijinal", "gercek"]);

export type Aranan = { sinav: CikmisSinav["sinav"]; yil: number; donem: string[]; alan?: CikmisSinav["alan"] };

/** "2015 yds ilkbahar", "YDT 2023", "2015 LYS-5" gibi adları okur. Tanımadığı sözcük (yayınevi, e-YDS) varsa null döner. */
export function adiOku(ad: string): Aranan | null {
  const sinavlar: Aranan["sinav"][] = [], yillar: number[] = [], donem: string[] = [], alanlar: string[] = [];
  for (const k of sade(ad).replace(/ \d+ tur /, " ").replace(/ lys ?5 /, " lys5 ").trim().split(" ")) {
    if (k === "yds" || k === "ydt" || k === "yokdil" || k === "lys5" || k === "kpds") sinavlar.push(k);
    else if (/^20[0-3]\d$/.test(k)) yillar.push(Number(k));
    else if (DONEMLER.has(k)) donem.push(k);
    else if (ALANLAR.has(k)) alanlar.push(k);
    else if (!DOLGU.has(k)) return null;
  }
  // "2008 ÖSS Dil" o yılların YDS'si, "2012 LYS İngilizce" LYS-5'tir.
  if (!sinavlar.length && / (dil|ingilizce) /.test(sade(ad))) {
    if (/ oss /.test(sade(ad))) sinavlar.push("yds");
    else if (/ lys /.test(sade(ad))) sinavlar.push("lys5");
  }
  if (sinavlar.length !== 1 || yillar.length !== 1 || alanlar.length > 1) return null;
  return { sinav: sinavlar[0]!, yil: yillar[0]!, donem, alan: alanlar[0] as Aranan["alan"] };
}

/** Ada uyan çıkmış sınavlar. */
export function cikmisBul(ad: string, liste: CikmisSinav[] = CIKMIS): CikmisSinav[] {
  const a = adiOku(ad);
  if (!a) return [];
  return liste.filter((c) => c.sinav === a.sinav && c.yil === a.yil && a.donem.every((d) => c.donem.includes(d))
    && (!a.alan || c.alan === a.alan) && !(c.digerDonem && !a.donem.length));
}

/** Öğrenciye gösterilecekler: hepsi aynı oturumdansa (YÖKDİL'de üç alan) kesindir, değilse yanlış sınav çözülmesin diye boştur. */
export function cikmisKesin(ad: string, liste?: CikmisSinav[]): CikmisSinav[] {
  const b = cikmisBul(ad, liste);
  return b.every((c) => c.donem.join() === b[0]!.donem.join()) ? b : [];
}

/** ÖSYM'nin yalnızca %10'unu yayımladığı sınav mı? */
export const kismenAcik = (a: Aranan) => (a.sinav === "yds" || a.sinav === "yokdil") && a.yil >= 2022;

/** Adın hangi çıkmış sınav olduğu. Alanı yazılmamış YÖKDİL, sınıfın çözdüğü sosyal alanı sayılır. */
export function sinavBul(ad: string): CikmisSinav | undefined {
  const b = cikmisKesin(ad);
  return b.length > 1 ? b.find((c) => c.alan === "sosyal") : b[0];
}
