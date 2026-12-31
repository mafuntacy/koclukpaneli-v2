import { expect, test } from "vitest";
import { denemeNeti, netFarki, type Deneme } from "./sonuc";

const d = (kind: Deneme["kind"], bolumler: [string, number, number][], ek: Partial<Deneme> = {}): Deneme => ({
  id: "", kind, name: "", exam_date: "2026-01-01", correct: null, wrong: null, total: null, note: null, entered_by_student: false,
  exam_sections: bolumler.map(([section_key, correct, wrong]) => ({ section_key, correct, wrong })), ...ek,
});

test("bölümsüz eski sonuç toplamlardan hesaplanır", () => {
  expect(denemeNeti(d("lgs", [], { correct: 15, wrong: 3 }))).toBe(14);
});
test("eski toplam, eksik bölüm ayrıntısından önce gelir", () => {
  expect(denemeNeti(d("ydt", [["vocab", 3, 2]], { correct: 60, wrong: 20 }))).toBe(55);
});
test("fark aynı türdeki önceki denemeye göre bulunur", () => {
  const liste = [d("tyt", [["turkce", 30, 0]]), d("ayt", [["ayt-fizik", 5, 0]]), d("tyt", [["turkce", 25, 4]])];
  expect(netFarki(liste, 0)).toBe(6);
  expect(netFarki(liste, 1)).toBeNull();
});
test("branş denemesi başka dersle karşılaştırılmaz", () => {
  expect(netFarki([d("brans", [["matematik", 20, 0]]), d("brans", [["turkce", 10, 0]])], 0)).toBeNull();
});
