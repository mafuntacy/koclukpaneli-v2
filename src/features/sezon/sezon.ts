import { bolumBul, TUR_ADI } from "@/features/denemeler/bolumler";
import { denemeNeti, type Deneme } from "@/features/denemeler/sonuc";
import { dilOgrencisi } from "@/features/ogrenciler/sekmeler";
import type { Sinav } from "@/features/ogrenciler/sinavlar";
import type { DenemeTuru } from "@/lib/net";
import { gunEkle } from "@/lib/tarih";

/** Özetin adı ve dönemi yalnızca buradan değişir. Davet, yayın bitişine kadar açılış ekranında durur. */
export const SEZON = { ad: "Netflex", slogan: "Flex with your scores.", yil: 2026, bas: "2026-01-01", son: "2026-12-31", davetSonu: "2027-01-31" } as const;
export const sezonAdi = `${SEZON.ad} ${SEZON.yil}`;

export type SezonKaydi = {
  gorevler: { completed: boolean; solved: number | null; minutes: number | null }[];
  odevler: { solved: number | null; minutes: number | null }[];
  /** Yeniden eskiye. */
  denemeler: Deneme[];
  girisler: string[];
  rozet: number;
  kelime: number;
};
export type Zirve = { tur: string; net: number; ad: string; artis: number; netler: number[] };
export type Unvan = { ad: string; neden: string };
export type SezonOzeti = {
  soru: number; dakika: number; gorev: number; odev: number; deneme: number; denemeSorusu: number;
  zirve: Zirve | null; guclu: { ad: string; tur: string; oran: number } | null;
  girisler: string[]; seri: number; rozet: number; kelime: number; unvan: Unvan;
  /** Gösterilecek çalışma kaydı olmayan öğrenci: sayı yerine yeni sezonun fragmanı gösterilir. */
  fragman: boolean;
};

const topla = <T,>(l: T[], f: (x: T) => number | null) => l.reduce((t, x) => t + (f(x) ?? 0), 0);

const EN_COK: Partial<Record<DenemeTuru, number>> = { tyt: 120, ayt: 160, ydt: 80, yds: 80, yokdil: 80, kpds80: 80, kpds: 100, yds100: 100, yds2001: 100, lgs: 90, kazanim: 90 };
const isaretlenen = (d: Deneme) => d.correct !== null ? d.correct + (d.wrong ?? 0) : topla(d.exam_sections, (b) => b.correct + b.wrong);
/** Boş bırakılmış ya da kitapçıktan çok soru yazılmış sonuçlar özete girmez. */
const gecerli = (d: Deneme) => isaretlenen(d) > 0 && isaretlenen(d) <= (EN_COK[d.kind] ?? d.total ?? 160);

/** En uzun giriş serisi. Sitedeki seri gibi: boş geçen pazar seriyi bozmaz. */
export function enUzunSeri(gunler: string[]): number {
  let en = 0, seri = 0, onceki = "";
  for (const g of [...new Set(gunler)].sort()) {
    const dun = gunEkle(g, -1);
    const pazar = new Date(`${dun}T00:00:00Z`).getUTCDay() === 0;
    seri = onceki && (onceki === dun || (pazar && onceki === gunEkle(g, -2))) ? seri + 1 : 1;
    en = Math.max(en, seri);
    onceki = g;
  }
  return en;
}

function zirveBul(denemeler: Deneme[]): Zirve | null {
  // Farklı sınavların netleri karşılaştırılmaz: en çok çözülen tür seçilir.
  const sayim = new Map<DenemeTuru, Deneme[]>();
  for (const d of denemeler) if (d.kind !== "brans" && d.kind !== "kazanim" && denemeNeti(d) > 0) sayim.set(d.kind, [...(sayim.get(d.kind) ?? []), d]);
  const secilen = [...sayim.values()].sort((a, b) => b.length - a.length)[0]?.toReversed();
  if (!secilen) return null;
  const netler = secilen.map(denemeNeti);
  const net = Math.max(...netler), sira = netler.indexOf(net);
  return { tur: secilen[0]!.kind === "genel" ? "deneme" : TUR_ADI[secilen[0]!.kind], net, ad: secilen[sira]!.name, artis: net - netler[0]!, netler };
}

function gucluBul(denemeler: Deneme[]): SezonOzeti["guclu"] {
  const t = new Map<string, { ad: string; tur: string; dogru: number; soru: number }>();
  for (const d of denemeler) for (const b of d.exam_sections) {
    const tanim = bolumBul(d.kind, b.section_key);
    if (!tanim || b.correct + b.wrong > tanim.total) continue;
    const k = `${d.kind}:${b.section_key}`;
    const x = t.get(k) ?? { ad: tanim.label.split(" / ").at(-1)!, tur: d.kind === "brans" || d.kind === "kazanim" ? "" : TUR_ADI[d.kind], dogru: 0, soru: 0 };
    t.set(k, { ...x, dogru: x.dogru + b.correct, soru: x.soru + tanim.total });
  }
  // Az soruyla çıkan yüksek oran yanıltır; yarının altındaki oran da övgü olmaz.
  const en = [...t.values()].filter((x) => x.soru >= 15).sort((a, b) => b.dogru / b.soru - a.dogru / a.soru || b.soru - a.soru)[0];
  return en && en.dogru / en.soru >= 0.5 ? { ad: en.ad, tur: en.tur, oran: Math.floor((100 * en.dogru) / en.soru) } : null;
}

function unvanBul(o: Omit<SezonOzeti, "unvan">): Unvan {
  if (o.fragman) return { ad: "Gizli Başrol", neden: "Henüz sahneye çıkmadın, perde senin için açılıyor." };
  const adaylar: [number, string, string][] = [
    [o.soru / 2500, "Soru Makinesi", "Soru bankaları seni görünce kapağını kapatıyor."],
    [o.deneme / 10, "Deneme Avcısı", "Bir deneme bitmeden gözün sıradakindeydi."],
    [(o.zirve?.artis ?? 0) / 15, "Net Roketi", "Netlerin kalkış yaptı, iniş planı yok."],
    [o.seri / 12, "Zincir Ustası", "Gün atlamadın, zinciri koparmadın."],
    [o.dakika / 2400, "Odak Canavarı", "Telefon çaldı, sen duymadın bile."],
    [o.gorev / 60, "Görev Bitirici", "Programında kutucuk bırakmadın."],
    [o.kelime / 40, "Kelime Avcısı", "Sözlük senden kelime öğreniyor."],
  ];
  const [puan, ad, neden] = adaylar.sort((a, b) => b[0] - a[0])[0]!;
  return puan >= 1 ? { ad, neden } : { ad: "Yükselen Yıldız", neden: "İlk sahneler çekildi, hikâye asıl şimdi açılıyor." };
}

export function sezonOzeti(k: SezonKaydi): SezonOzeti {
  const denemeler = k.denemeler.filter((d) => d.exam_date >= SEZON.bas && d.exam_date <= SEZON.son && gecerli(d));
  const o = {
    soru: topla(k.gorevler, (g) => g.solved) + topla(k.odevler, (h) => h.solved),
    dakika: topla(k.gorevler, (g) => g.minutes) + topla(k.odevler, (h) => h.minutes),
    gorev: k.gorevler.filter((g) => g.completed).length,
    odev: k.odevler.length,
    deneme: denemeler.length,
    denemeSorusu: topla(denemeler, isaretlenen),
    zirve: zirveBul(denemeler), guclu: gucluBul(denemeler),
    girisler: k.girisler, seri: enUzunSeri(k.girisler), rozet: k.rozet, kelime: k.kelime,
  };
  const tam = { ...o, fragman: o.soru < 50 && o.dakika < 60 && o.gorev < 5 && o.deneme === 0 };
  return { ...tam, unvan: unvanBul(tam) };
}

export type Sahne = "kapak" | "soru" | "sure" | "deneme" | "zirve" | "guclu" | "gunler" | "fragman" | "unvan" | "kart";
/** Yalnızca söyleyecek sözü olan sahneler gösterilir; sıfır ya da çok küçük sayı hiçbir yerde yazmaz. */
export function sahneler(o: SezonOzeti): Sahne[] {
  if (o.fragman) return ["kapak", "fragman", "unvan", "kart"];
  const hepsi: (Sahne | false)[] = [
    "kapak", o.soru >= 50 && "soru", o.dakika >= 60 && "sure", o.deneme > 0 && "deneme", o.zirve !== null && "zirve",
    o.guclu !== null && "guclu", (o.girisler.length >= 10 || o.seri >= 5) && "gunler", "unvan", "kart",
  ];
  return hepsi.filter((s) => s !== false);
}

export const sayi = (n: number) => Math.round(n).toLocaleString("tr-TR");
export const netKisa = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
export const saat = (dakika: number) => Math.floor(dakika / 60);

/** "64 YDT kitapçığı": soru sayısını öğrencinin bildiği bir ölçüye çevirir. */
export function kitapcik(soru: number, sinav: Sinav): string | null {
  const [ad, boy] = sinav === "LGS" ? ["LGS", 90] as const : dilOgrencisi(sinav) ? [sinav, 80] as const : ["TYT", 120] as const;
  const n = Math.floor(soru / boy);
  return n >= 2 ? `${sayi(n)} ${ad} kitapçığı` : null;
}

/** Paylaşılan karttaki en çok dört sayı. */
export function kartSayilari(o: SezonOzeti, netGoster: boolean): { deger: string; ad: string }[] {
  const hepsi = [
    o.soru >= 50 && { deger: sayi(o.soru), ad: "soru" },
    o.deneme > 0 && { deger: sayi(o.deneme), ad: "deneme" },
    netGoster && o.zirve && { deger: netKisa(o.zirve.net), ad: o.zirve.tur === "deneme" ? "en yüksek net" : `en yüksek ${o.zirve.tur} neti` },
    o.dakika >= 60 && { deger: sayi(saat(o.dakika)), ad: "saat çalışma" },
    o.gorev >= 5 && { deger: sayi(o.gorev), ad: "biten görev" },
    o.seri >= 5 && { deger: sayi(o.seri), ad: "gün seri" },
    o.odev >= 3 && { deger: sayi(o.odev), ad: "teslim edilen ödev" },
    o.soru < 50 && o.denemeSorusu > 0 && { deger: sayi(o.denemeSorusu), ad: "deneme sorusu" },
    o.rozet >= 2 && { deger: sayi(o.rozet), ad: "rozet" },
  ];
  return hepsi.filter((x) => x !== false && x !== null).slice(0, 4);
}
