import { expect, test } from "vitest";
import { puanHesapla, sonNetler } from "./puan";

test("puan sınırlar içinde kalır ve net arttıkça artar", () => {
  const bos = puanHesapla("EA", {}, 50), iyi = puanHesapla("EA", { tr: 30, sos: 15, mat: 25, fen: 5, amat: 20, edb: 18 }, 85);
  expect(bos.tyt).toBeCloseTo(180.68);
  expect(iyi.alan).toBeGreaterThan(bos.alan);
  expect(iyi.alanSira!).toBeLessThan(500_000);
  expect(puanHesapla("SAY", { tr: 999, sos: 999, mat: 999, fen: 999, amat: 999, fiz: 999, kim: 999, bio: 999 }, 100).alan).toBeLessThanOrEqual(560);
});

test("netler son denemeden dolar", () => {
  const d = { id: "1", kind: "tyt" as const, name: "", exam_date: "2026-12-01", correct: null, wrong: null, total: null, note: null, entered_by_student: false,
    exam_sections: [{ section_key: "matematik", correct: 20, wrong: 4 }, { section_key: "tyt-geometri", correct: 5, wrong: 0 }] };
  expect(sonNetler("EA", [d])).toMatchObject({ mat: 24, tr: 0 });
});
