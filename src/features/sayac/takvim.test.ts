import { expect, test } from "vitest";
import { basvuruDurumu, kalan, sinavlari, sinavYili } from "./takvim";

test("sınav yılı sınıfa ve döneme göre", () => {
  expect(sinavYili({ exam_type: "EA", grade: "12" }, "2026-12-31")).toBe(2027);
  expect(sinavYili({ exam_type: "EA", grade: "Mezun" }, "2027-03-01")).toBe(2027);
  expect(sinavYili({ exam_type: "EA", grade: "11" }, "2026-12-31")).toBe(2028);
  expect(sinavYili({ exam_type: "LGS", grade: "8" }, "2026-12-31")).toBe(2027);
  expect(sinavlari("EA")).toEqual(["TYT", "AYT", "YDT"]);
  expect(sinavlari("LGS")).toEqual(["LGS"]);
});

test("kalan süre", () => {
  const simdi = Date.parse("2027-06-18T09:14:59+03:00");
  expect(kalan("2027-06-19T10:15:00+03:00", simdi)).toEqual({ bitti: false, gun: 1, saat: 1, dakika: 0, saniye: 1 });
  expect(kalan("2027-06-18T09:00:00+03:00", simdi).bitti).toBe(true);
});

test("başvuru dönemi", () => {
  const d = { starts_at: "2027-02-04T00:00:00+03:00", ends_at: "2027-03-02T23:59:00+03:00" };
  const an = (s: string) => basvuruDurumu(d, Date.parse(s));
  expect(an("2027-02-03T23:59:00+03:00")).toMatchObject({ acik: false, metin: "Başvurular 1 gün sonra başlıyor." });
  expect(an("2027-02-04T00:00:01+03:00").acik).toBe(true);
  expect(an("2027-03-02T12:00:00+03:00").metin).toBe("Bugün son gün!");
  expect(an("2027-03-03T00:00:00+03:00").bitti).toBe(true);
});
