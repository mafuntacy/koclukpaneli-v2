import { expect, test } from "vitest";
import { adiOku, cikmisBul, cikmisKesin } from "./cikmis";
import { CIKMIS, type CikmisSinav } from "./cikmisListe";

const liste: CikmisSinav[] = [
  { sinav: "yds", yil: 2015, donem: ["ilkbahar", "nisan"], ad: "2015 YDS İlkbahar", pdf: "https://a/1" },
  { sinav: "yds", yil: 2015, donem: ["sonbahar", "eylul"], ad: "2015 YDS Sonbahar", pdf: "https://a/2" },
  { sinav: "yds", yil: 2021, donem: ["ilkbahar", "1"], ad: "2021 YDS/1", pdf: "https://a/3" },
  { sinav: "yds", yil: 2021, donem: ["sonbahar", "2"], ad: "2021 YDS/2", pdf: "https://a/6" },
  { sinav: "ydt", yil: 2023, donem: [], ad: "2023 YDT", pdf: "https://a/4" },
  { sinav: "lys5", yil: 2015, donem: [], ad: "2015 LYS-5", pdf: "https://a/5" },
];
const pdf = (ad: string) => cikmisKesin(ad, liste)[0]?.pdf;

test("koçun yazdığı farklı biçimler aynı sınavı bulur", () => {
  for (const ad of ["2015 yds ilkbahar", "YDS 2015 İLKBAHAR", "2015 İlkbahar YDS", "YDS NİSAN 2015"]) expect(pdf(ad)).toBe("https://a/1");
  for (const ad of ["2021 YDS/1", "YDS-1 2021", "YDS 2021/1", "YDS 2021 İLKBAHAR"]) expect(pdf(ad)).toBe("https://a/3");
  expect(pdf("2020 YDT")).toBeUndefined();
  expect(pdf("YDT 2023")).toBe("https://a/4");
  expect(pdf("2015 LYS-5")).toBe("https://a/5");
  expect(pdf("2015 lys5")).toBe("https://a/5");
});

test("belirsiz ya da başka deneme PDF göstermez", () => {
  expect(cikmisBul("2015 YDS", liste)).toHaveLength(2);
  expect(pdf("2015 YDS")).toBeUndefined();
  expect(pdf("2015 YDS Aralık")).toBeUndefined();
  for (const ad of ["JOKER 4", "3D YDT 2", "e-YDS 2015 ilkbahar", "YDS 2015 2016", "Yargı YDT 2023", "YDT 2023 Joker 2"]) expect(adiOku(ad)).toBeNull();
});

test("listedeki her sınav kendi adıyla bulunur", () => {
  for (const c of CIKMIS) {
    expect(c.pdf).toMatch(/^https:\/\//);
    expect(cikmisKesin(c.ad), c.ad).toEqual([c]);
  }
});

test("takvimdeki gerçek adlar", () => {
  const sayi = (ad: string) => cikmisKesin(ad).length;
  for (const ad of ["YDT 2023", "2020 YDT", "2019 YDT", "2017 YDS SONBAHAR", "YDS ARALIK 2019", "2015 LYS-5", "2020 YDS", "YDS 2021 İLKBAHAR"]) expect(sayi(ad), ad).toBe(1);
  expect(cikmisKesin("2015 yds ilkbahar")[0]!.pdf).toContain("2015_YDS_ILKBAHAR_INGILIZCE");
  // YÖKDİL'de alan yazılmadıysa üç alan da gösterilir, dönem yazılmadıysa hiçbiri.
  expect(sayi("YÖKDİL 2020 SONBAHAR")).toBe(3);
  expect(sayi("YÖKDİL 2020")).toBe(0);
  expect(cikmisBul("YÖKDİL 2019")).toEqual([]);
  expect(sayi("YDS 2026")).toBe(0);
});

test("2014 öncesi üniversite sınavları", () => {
  const pdf = (ad: string) => cikmisKesin(ad).map((c) => c.pdf).join();
  for (const ad of ["2008 YDS", "YDS 2008 İngilizce", "2008 ÖSS Dil", "2008 ÖSYS YDS"]) expect(pdf(ad), ad).toContain("yds2008ingilizce.pdf");
  for (const ad of ["2012 LYS-5", "LYS 5 2012", "2012 LYS İngilizce"]) expect(pdf(ad), ad).toContain("/192.pdf");
  expect(pdf("2016 LYS-5 İngilizce")).toContain("LYS5_INGILIZCE26062016");
  for (const ad of ["2012 LYS", "2008 ÖSS", "1999 YDS", "2011 LYS-5", "2008 YDS sonbahar"]) expect(pdf(ad), ad).toBe("");
});

test("2000-2009 YDS'nin her yılı ve ayrı cevap anahtarı var", () => {
  for (let yil = 2000; yil <= 2009; yil++) {
    const [c] = cikmisKesin(`${yil} YDS`);
    expect(c?.anahtar, String(yil)).toMatch(/^https:/);
    expect(c!.anahtar).not.toBe(c!.pdf);
  }
  expect(cikmisKesin("2010 LYS-5")[0]!.anahtar).toContain("297.pdf");
});
