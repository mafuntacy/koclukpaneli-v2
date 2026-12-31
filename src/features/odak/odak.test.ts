import { expect, test } from "vitest";
import { BOS, gecen, saatYaz } from "./odak";

test("odak süresi duraklatmaları toplar", () => {
  expect(gecen(BOS, 5000)).toBe(0);
  expect(gecen({ ...BOS, birikmis: 60, basladi: 1000 }, 31_000)).toBe(90);
  expect(saatYaz(1500)).toBe("25:00");
  expect(saatYaz(3661)).toBe("1:01:01");
});
