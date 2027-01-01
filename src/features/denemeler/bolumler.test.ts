import { expect, test } from "vitest";
import { bolumler } from "./bolumler";

const toplam = (b: { total: number }[]) => b.reduce((t, x) => t + x.total, 0);

test("bölümlerin soru toplamları sınavla uyuşur", () => {
  expect(toplam(bolumler("tyt", "EA"))).toBe(120);
  expect(toplam(bolumler("lgs", "LGS"))).toBe(90);
  expect(toplam(bolumler("kazanim", "EA"))).toBe(90);
  for (const alan of ["EA", "SAY", "SOZ"] as const) expect(toplam(bolumler("ayt", alan)), alan).toBe(80);
  for (const dil of ["ydt", "yds", "yokdil", "kpds80"] as const) expect(toplam(bolumler(dil, "YDS")), dil).toBe(80);
  expect(toplam(bolumler("kpds", "YDT"))).toBe(100);
});
