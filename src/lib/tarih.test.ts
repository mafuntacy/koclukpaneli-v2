import { expect, test } from "vitest";
import { gunEkle, haftaBasi, tarihYaz } from "./tarih";

test("hafta pazartesi başlar", () => {
  expect(haftaBasi("2026-12-31")).toBe("2026-12-28");
  expect(haftaBasi("2026-12-28")).toBe("2026-12-28");
  expect(haftaBasi("2027-01-03")).toBe("2026-12-28");
});
test("gün eklemek ay ve yıl sınırını geçer", () => {
  expect(gunEkle("2026-12-28", 7)).toBe("2027-01-04");
  expect(gunEkle("2027-03-01", -1)).toBe("2027-02-28");
  expect(tarihYaz("2026-12-31")).toBe("31.12.2026");
});
