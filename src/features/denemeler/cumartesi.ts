import { gunEkle } from "@/lib/tarih";
import { TUR_ADI } from "./bolumler";
import { cikmisBul, cikmisKesin } from "./cikmis";
import { CIKMIS, type CikmisSinav } from "./cikmisListe";

/** Öğrencilerin takviminden ya da sonuçlarından gelen deneme adı. */
export type PlanKaydi = { ad: string; tarih: string };
export type PlanSatiri = { tarih: string; tur: string; ad: string; sinav: CikmisSinav; tekrar: number };

/** Takvimde ve sonuç formunda kullanılan tür. */
export function sinavTuru(c: CikmisSinav): string {
  if (c.sinav === "kpds") return c.yil === 2012 ? TUR_ADI.kpds80 : TUR_ADI.kpds;
  if (c.sinav === "yokdil") return TUR_ADI.yokdil;
  if (c.sinav === "yds") return c.yil >= 2013 ? TUR_ADI.yds : c.yil <= 2002 ? TUR_ADI.yds2001 : TUR_ADI.yds100;
  return TUR_ADI.ydt;
}

// Önce YDT'ye en çok benzeyenler, en son KPDS. Aynı grupta yeniden eskiye.
const grup = (c: CikmisSinav) => (c.sinav === "lys5" || c.sinav === "ydt" ? 0 : c.sinav === "yds" ? (c.yil >= 2013 ? 1 : 2) : c.sinav === "yokdil" ? 3 : 4);
const DONEM_SIRASI = ["aralik", "sonbahar", "haziran", "temmuz", "ilkbahar"];
const donemSirasi = (c: CikmisSinav) => DONEM_SIRASI.findIndex((d) => c.donem.includes(d));
export const SIRALI = [...CIKMIS].sort((a, b) => grup(a) - grup(b) || b.yil - a.yil || donemSirasi(a) - donemSirasi(b));
/** Sınava en yakın haftalara saklanan en güncel YDT'ler. */
const saklanir = (c: CikmisSinav) => c.sinav === "ydt" && c.yil >= 2025;

/** Adın hangi çıkmış sınav olduğu. Alanı yazılmamış YÖKDİL, sınıfın çözdüğü sosyal alanı sayılır. */
export function sinavBul(ad: string): CikmisSinav | undefined {
  const b = cikmisKesin(ad);
  return b.length > 1 ? b.find((c) => c.alan === "sosyal") : b[0];
}
/** "2017 LYS-5 (2. tur)" ikinci turdur; yazmıyorsa ilk. */
const turNo = (ad: string) => Number(/\((\d+)\. tur\)/.exec(ad)?.[1] ?? 1);

/** Her sınavın en son kaçıncı turda verildiği; hiç verilmeyen listede yoktur. */
export function bitenTurlar(kayitlar: PlanKaydi[]): Map<CikmisSinav, number> {
  const m = new Map<CikmisSinav, number>();
  for (const { ad } of kayitlar) {
    const c = sinavBul(ad);
    if (c) m.set(c, Math.max(m.get(c) ?? 0, turNo(ad)));
  }
  return m;
}
/** Hangi sınav olduğu anlaşılmayan adlar, örn. "2018 YDS". Adayların hepsi zaten verilmişse sorun yoktur. */
export function belirsizler(kayitlar: PlanKaydi[]): string[] {
  const biten = bitenTurlar(kayitlar);
  return [...new Set(kayitlar.map((k) => k.ad).filter((ad) => !sinavBul(ad) && cikmisBul(ad).some((c) => !biten.has(c))))];
}

export function cumartesiler(bas: string, son: string): string[] {
  const gunler: string[] = [];
  const ilk = gunEkle(bas, (6 - new Date(`${bas}T00:00:00Z`).getUTCDay() + 7) % 7);
  for (let g = ilk; g <= son; g = gunEkle(g, 7)) gunler.push(g);
  return gunler;
}

/**
 * Tarihlere sırayla sınav dağıtır: çözülmeyen çıkmış sınavlar, sonra KPDS, hepsi bitince baştan.
 * sinavaKadar: plan YDT'ye kadar sürüyorsa en güncel YDT'ler son haftalara bırakılır.
 */
export function planla(kayitlar: PlanKaydi[], tarihler: string[], sinavaKadar = false): PlanSatiri[] {
  const biten = bitenTurlar(kayitlar);
  let tur = Math.min(...SIRALI.map((c) => biten.get(c) ?? 0)) + 1;
  const sira: { sinav: CikmisSinav; tekrar: number }[] = [];
  let bekleyen = SIRALI.filter((c) => (biten.get(c) ?? 0) < tur);
  const sakli = sinavaKadar && bekleyen.length > tarihler.length ? bekleyen.filter(saklanir).reverse() : [];
  if (sakli.length && tarihler.length > sakli.length * 3) {
    bekleyen = bekleyen.filter((c) => !sakli.includes(c));
    bekleyen = [...bekleyen.slice(0, tarihler.length - sakli.length), ...sakli];
  }
  while (sira.length < tarihler.length) {
    const t = tur;
    sira.push(...bekleyen.map((sinav) => ({ sinav, tekrar: t })));
    tur++;
    bekleyen = SIRALI.filter((c) => (biten.get(c) ?? 0) < tur);
  }
  return tarihler.map((tarih, i) => {
    const { sinav, tekrar } = sira[i]!;
    return { tarih, tekrar, sinav, tur: sinavTuru(sinav), ad: tekrar > 1 ? `${sinav.ad} (${tekrar}. tur)` : sinav.ad };
  });
}
