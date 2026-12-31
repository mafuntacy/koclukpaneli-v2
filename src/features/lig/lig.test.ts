import { expect, test } from "vitest";
import { ayAdi, sezonAylari } from "./lig";

test("sezon eylülde başlar", () => {
  expect(sezonAylari("2027-02-10")).toEqual(["2027-02-01", "2027-01-01", "2026-12-01", "2026-11-01", "2026-10-01", "2026-09-01"]);
  expect(sezonAylari("2026-09-01")).toEqual(["2026-09-01"]);
  expect(sezonAylari("2027-08-31")).toHaveLength(12);
  expect(ayAdi("2026-12-01")).toBe("Aralık 2026");
});
