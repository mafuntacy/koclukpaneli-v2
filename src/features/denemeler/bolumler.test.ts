import { expect, test } from "vitest";
import { bolumler } from "./bolumler";

const toplam = (b: { total: number }[]) => b.reduce((t, x) => t + x.total, 0);

test("bölümlerin soru toplamları sınavla uyuşur", () => {
  expect(toplam(bolumler("tyt", "EA"))).toBe(120);
  expect(toplam(bolumler("lgs", "LGS"))).toBe(90);
  expect(toplam(bolumler("kazanim", "EA"))).toBe(90);
  for (const alan of ["EA", "SAY", "SOZ"] as const) expect(toplam(bolumler("ayt", alan)), alan).toBe(80);
  for (const dil of ["ydt", "yds", "yokdil", "kpds80"] as const) expect(toplam(bolumler(dil, "YDS")), dil).toBe(80);
  for (const eski of ["yds100", "yds2001", "kpds"] as const) expect(toplam(bolumler(eski, "YDT")), eski).toBe(100);
});

test("eski YDS ve KPDS'de soru numaraları bütün soruları bir kez kapsar ve bölüm toplamlarıyla uyuşur", () => {
  for (const eski of ["yds100", "yds2001", "kpds", "kpds80"] as const) {
    const hepsi = bolumler(eski, "YDT").flatMap((b) => {
      const no = (([ilk, son]) => Array.from({ length: son! - ilk! + 1 }, (_, i) => ilk! + i))(b.sorular!.split("-").map(Number));
      expect(no.length, b.label).toBe(b.total);
      return no;
    });
    expect(hepsi.sort((a, b) => a - b)).toEqual(Array.from({ length: eski === "kpds80" ? 80 : 100 }, (_, i) => i + 1));
  }
});
