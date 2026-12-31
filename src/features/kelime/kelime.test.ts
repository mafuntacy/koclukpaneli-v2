import { expect, test } from "vitest";
import { kelimeleriAyikla } from "./kelime";

test("yapıştırılan liste çiftlere ayrılır", () => {
  expect(kelimeleriAyikla("abandon - terk etmek\nwell-known\ttanınmış\ngive up = vazgeçmek\nkeen: istekli\n\nanlamsız\nAbandon - yine")).toEqual([
    { word: "abandon", meaning: "terk etmek" },
    { word: "well-known", meaning: "tanınmış" },
    { word: "give up", meaning: "vazgeçmek" },
    { word: "keen", meaning: "istekli" },
  ]);
});
