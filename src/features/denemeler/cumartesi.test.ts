import { expect, test } from "vitest";
import { cikmisKesin } from "./cikmis";
import { belirsizler, cumartesiler, planla, SIRALI, sinavBul } from "./cumartesi";

const k = (...adlar: string[]) => adlar.map((ad) => ({ ad, tarih: "2026-11-01" }));
const gunler = (n: number) => cumartesiler("2027-01-09", "2040-01-01").slice(0, n);

test("yalnız cumartesiler", () => {
  expect(cumartesiler("2027-01-03", "2027-01-23")).toEqual(["2027-01-09", "2027-01-16", "2027-01-23"]);
  expect(cumartesiler("2027-01-09", "2027-01-09")).toEqual(["2027-01-09"]);
});

test("verilmiş sınav elenir, yeniden verilmez", () => {
  const p = planla(k("2016 LYS-5 İngilizce", "2015 LYS-5", "YDS ARALIK 2019", "YÖKDİL 2020 SONBAHAR", "Joker 4"), gunler(SIRALI.length - 4));
  const adlar = p.map((s) => s.ad);
  expect(new Set(adlar).size).toBe(SIRALI.length - 4);
  for (const ad of ["2016 LYS-5", "2015 LYS-5", "2019 YDS Aralık", "2020 YÖKDİL Sonbahar Sosyal"]) expect(adlar).not.toContain(ad);
  expect(adlar).toContain("2020 YÖKDİL Sonbahar Fen");
  // KPDS yalnızca diğerleri bitince.
  const ilk = p.findIndex((s) => s.sinav.sinav === "kpds");
  expect(p.slice(ilk).every((s) => s.sinav.sinav === "kpds")).toBe(true);
  expect(p.length - ilk).toBe(8);
});

test("hepsi bitince ikinci tur başlar ve kaldığı yerden sürer", () => {
  const p = planla([], gunler(SIRALI.length + 2));
  expect(p[SIRALI.length]).toMatchObject({ tekrar: 2, ad: `${SIRALI[0]!.ad} (2. tur)` });
  const devam = planla(p.map((s) => ({ ad: s.ad, tarih: s.tarih })), gunler(1));
  expect(devam[0]).toMatchObject({ tekrar: 2, sinav: SIRALI[2] });
  // İkinci turda da PDF bulunur.
  for (const c of SIRALI) expect(cikmisKesin(`${c.ad} (2. tur)`), c.ad).toEqual([c]);
});

test("sınava kadar planda en güncel YDT'ler sona kalır", () => {
  const p = planla([], gunler(23), true);
  expect(p).toHaveLength(23);
  expect(p.slice(-2).map((s) => s.ad)).toEqual(["2025 YDT", "2026 YDT"]);
  expect(new Set(p.map((s) => s.ad)).size).toBe(23);
});

test("belirsiz ad bildirilir", () => {
  expect(belirsizler(k("2018 YDS", "2018 YDS", "Joker 4", "2015 LYS-5"))).toEqual(["2018 YDS"]);
  expect(belirsizler(k("2021 YDS", "2021 YDS İlkbahar", "2021 YDS Sonbahar"))).toEqual([]);
  expect(sinavBul("KPDS 2007 MAYIS")?.ad).toBe("2007 KPDS İlkbahar");
});
