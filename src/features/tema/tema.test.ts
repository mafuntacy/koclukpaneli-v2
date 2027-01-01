import { expect, test } from "vitest";
import { temaCoz } from "./tema";

test("kayıtlı renk okunur, tanınmayan değer turkuaza döner", () => {
  expect(temaCoz("mor")).toBe("mor");
  expect(temaCoz(null)).toBe("turkuaz");
  expect(temaCoz("gri")).toBe("turkuaz");
});
