import { expect, test } from "vitest";
import { anaSayfa, type Hesap } from "./oturum";

const bos: Hesap = { yonetici: false, koc: null, ogrenci: null, istek: null };

test("her rol kendi sayfasına gider", () => {
  expect(anaSayfa(bos)).toBe("/baslangic");
  expect(anaSayfa({ ...bos, koc: { display_name: "A", status: "pending" } })).toBe("/baslangic");
  expect(anaSayfa({ ...bos, koc: { display_name: "A", status: "approved" }, yonetici: true })).toBe("/koc");
  expect(anaSayfa({ ...bos, yonetici: true })).toBe("/yonetici");
  expect(anaSayfa({ ...bos, ogrenci: { id: "1", coach_id: "k", full_name: "B", exam_type: "EA", grade: null } })).toBe("/ogrenci");
});
