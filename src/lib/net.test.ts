import { expect, test } from "vitest";
import { netHesapla, toplamNet } from "./net";

test("YDS, YÖKDİL ve KPDS'de yanlış doğruyu götürmez", () => {
  expect(netHesapla("yds", { correct: 60, wrong: 20 })).toBe(60);
  expect(netHesapla("kpds", { correct: 70, wrong: 30 })).toBe(70);
  expect(netHesapla("kpds80", { correct: 50, wrong: 30 })).toBe(50);
  expect(netHesapla("yokdil", { correct: 0, wrong: 80 })).toBe(0);
});
test("LGS'de 3 yanlış 1 doğruyu götürür", () => {
  expect(netHesapla("lgs", { correct: 15, wrong: 3 })).toBe(14);
});
test("diğer türlerde 4 yanlış 1 doğruyu götürür", () => {
  expect(netHesapla("ydt", { correct: 60, wrong: 20 })).toBe(55);
  expect(netHesapla("tyt", { correct: 2, wrong: 4 })).toBe(1);
});
test("bölüm netleri toplanır", () => {
  expect(toplamNet("tyt", [{ correct: 30, wrong: 4 }, { correct: 10, wrong: 2 }])).toBe(38.5);
  expect(toplamNet("ayt", [])).toBe(0);
});
