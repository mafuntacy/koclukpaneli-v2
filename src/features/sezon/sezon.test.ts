import { expect, test } from "vitest";
import type { Deneme } from "@/features/denemeler/sonuc";
import { enUzunSeri, kartSayilari, kitapcik, sahneler, sezonOzeti, type SezonKaydi } from "./sezon";

const bos: SezonKaydi = { gorevler: [], odevler: [], denemeler: [], girisler: [], rozet: 0, kelime: 0 };
const d = (exam_date: string, kind: Deneme["kind"], correct: number, wrong: number, ek: Partial<Deneme> = {}): Deneme =>
  ({ id: exam_date, kind, name: `Deneme ${exam_date}`, exam_date, correct, wrong, total: 80, note: null, entered_by_student: false, exam_sections: [], ...ek });

test("kaydı olmayan öğrenciye sayı değil fragman gösterilir", () => {
  const o = sezonOzeti({ ...bos, girisler: ["2026-12-01", "2026-12-02"] });
  expect(o.fragman).toBe(true);
  expect(sahneler(o)).toEqual(["kapak", "fragman", "unvan", "kart"]);
  expect(kartSayilari(o, true)).toEqual([]);
});
test("tek denemesi olan öğrencide boş sahne açılmaz", () => {
  const o = sezonOzeti({ ...bos, denemeler: [d("2026-11-01", "tyt", 50, 10)] });
  expect(sahneler(o)).toEqual(["kapak", "deneme", "zirve", "unvan", "kart"]);
  expect(o.zirve).toMatchObject({ net: 47.5, artis: 0 });
  expect(o.unvan.ad).toBe("Yükselen Yıldız");
});
test("görev ve ödev soruları toplanır", () => {
  const o = sezonOzeti({ ...bos, gorevler: [{ completed: true, solved: 40, minutes: 50 }, { completed: false, solved: 10, minutes: null }], odevler: [{ solved: 100, minutes: 30 }] });
  expect(o).toMatchObject({ soru: 150, dakika: 80, gorev: 1, odev: 1 });
});
test("dönem dışı, boş ve kitapçıktan fazla soru yazılmış sonuçlar sayılmaz", () => {
  const o = sezonOzeti({ ...bos, denemeler: [d("2027-01-02", "ydt", 80, 0), d("2026-12-01", "ydt", 60, 8), d("2026-11-20", "ydt", 164, 0), d("2026-11-10", "ydt", 0, 0), d("2026-11-01", "ydt", 40, 20), d("0025-09-18", "ydt", 70, 0)] });
  expect(o.deneme).toBe(2);
  expect(o.zirve).toMatchObject({ tur: "YDT", net: 58, artis: 23, netler: [35, 58] });
});
test("net zirvesi en çok çözülen türden gelir", () => {
  const o = sezonOzeti({ ...bos, denemeler: [d("2026-12-03", "yds", 75, 5), d("2026-12-02", "ydt", 50, 0), d("2026-12-01", "ydt", 45, 0)] });
  expect(o.zirve).toMatchObject({ tur: "YDT", net: 50 });
});
test("en güçlü bölüm az soruyla ya da düşük oranla seçilmez", () => {
  const b = (section_key: string, correct: number, wrong: number) => ({ section_key, correct, wrong });
  const sinav = (gun: string) => d(gun, "ydt", 30, 30, { exam_sections: [b("vocab", 5, 0), b("reading", 12, 3), b("grammar", 2, 8)] });
  expect(sezonOzeti({ ...bos, denemeler: [sinav("2026-12-01")] }).guclu).toMatchObject({ ad: "Paragraf Soruları", oran: 80 });
  expect(sezonOzeti({ ...bos, denemeler: [sinav("2026-12-01"), sinav("2026-11-01"), sinav("2026-10-01")] }).guclu).toMatchObject({ ad: "Kelime Bilgisi", oran: 100 });
});
test("pazar boşluğu seriyi bozmaz, başka gün bozar", () => {
  expect(enUzunSeri(["2026-12-04", "2026-12-05", "2026-12-07", "2026-12-08"])).toBe(4);
  expect(enUzunSeri(["2026-12-08", "2026-12-10"])).toBe(1);
  expect(enUzunSeri([])).toBe(0);
});
test("net gizlenince karttan çıkar", () => {
  const o = sezonOzeti({ ...bos, denemeler: [d("2026-11-01", "tyt", 50, 10)] });
  expect(kartSayilari(o, true).some((x) => x.ad.includes("net"))).toBe(true);
  expect(kartSayilari(o, false).some((x) => x.ad.includes("net"))).toBe(false);
});
test("kitapçık karşılığı öğrencinin sınavına göre", () => {
  expect(kitapcik(800, "YDT")).toBe("10 YDT kitapçığı");
  expect(kitapcik(250, "SAY")).toBe("2 TYT kitapçığı");
  expect(kitapcik(100, "SAY")).toBeNull();
});
