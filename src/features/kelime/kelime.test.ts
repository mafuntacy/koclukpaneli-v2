import { expect, test } from "vitest";
import { aramaBicimleri, kelimeleriAyikla } from "./kelime";

test("yapıştırılan liste çiftlere ayrılır", () => {
  expect(kelimeleriAyikla("abandon - terk etmek\nwell-known\ttanınmış\ngive up = vazgeçmek\nkeen: istekli\n\n3. vast\nAbandon - yine")).toEqual([
    { word: "abandon", meaning: "terk etmek" },
    { word: "well-known", meaning: "tanınmış" },
    { word: "give up", meaning: "vazgeçmek" },
    { word: "keen", meaning: "istekli" },
    { word: "vast", meaning: "" },
  ]);
});

test("çekimli kelime sözlükte köküyle de aranır", () => {
  expect(aramaBicimleri("To Give up")).toEqual(["give up"]);
  expect(aramaBicimleri("carried out")).toContain("carry out");
  expect(aramaBicimleri("stopped")).toContain("stop");
  expect(aramaBicimleri("making")).toContain("make");
  expect(aramaBicimleri("bus")).toEqual(["bus"]);
});
