import { expect, test } from "vitest";
import { SINAVLAR, SINIFLAR } from "@/features/ogrenciler/sinavlar";
import { ogrenciKonulari } from "./konular";

test("her sınav ve sınıfta konu anahtarları tekildir", () => {
  for (const { value: sinav } of SINAVLAR)
    for (const { value: sinif } of SINIFLAR) {
      const k = ogrenciKonulari(sinav, sinif).map((x) => x.key);
      expect(new Set(k).size, `${sinav} ${sinif}`).toBe(k.length);
    }
});
test("LGS öğrencisi TYT konusu görmez, diğerleri görür", () => {
  expect(ogrenciKonulari("LGS", "8").some((k) => k.key.startsWith("TYT|"))).toBe(false);
  expect(ogrenciKonulari("YDT", "12").some((k) => k.key === "TYT|turkce|Paragraf")).toBe(true);
});
test("mezun alan öğrencisi 11 ve 12. sınıf konularını görür", () => {
  const k = ogrenciKonulari("SAY", "Mezun").map((x) => x.key);
  expect(k.some((x) => x.startsWith("Fizik|11|"))).toBe(true);
  expect(k.some((x) => x.startsWith("Fizik|12|"))).toBe(true);
});
