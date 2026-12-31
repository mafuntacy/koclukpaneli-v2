import { expect, test } from "vitest";
import { ogrenciKonulari } from "@/features/konular/konular";
import { SINAVLAR } from "@/features/ogrenciler/sinavlar";
import { gunlukYuk, hazirPlanKur, hazirPlanlar, planiTasi } from "./hazirPlan";

const BAS = "2027-01-04", SON = "2027-06-16";

test("her sınavın her hazır planı tarihler içinde kalır ve bütün konuları işler", () => {
  for (const s of SINAVLAR) for (const id of hazirPlanlar(s.value)) {
    const g = hazirPlanKur(id, BAS, SON);
    expect(g.length, id).toBeGreaterThan(200);
    expect(g.length, id).toBeLessThan(4000);
    expect(g.every((x) => x.task_date >= BAS && x.task_date <= SON), id).toBe(true);
    expect(gunlukYuk(g), id).toBeLessThan(480);
  }
  const tyt = new Set(hazirPlanKur("tyt", BAS, SON).map((g) => `${g.subject}|${g.topic}`));
  for (const k of ogrenciKonulari("EA", "Mezun").filter((k) => k.key.startsWith("TYT|"))) expect(tyt.has(`${k.grup}|${k.baslik}`), k.key).toBe(true);
});
test("pazar deneme günüdür, karmada TYT ve AYT sırayla gelir", () => {
  const pazar = hazirPlanKur("karma-SAY", BAS, SON).filter((g) => g.subject === "Deneme" && new Date(g.task_date).getUTCDay() === 0).map((g) => g.topic);
  expect(pazar.slice(0, 2)).toEqual(["TYT denemesi", "AYT Sayısal denemesi"]);
});
test("tamamlanan konu yeniden konu çalışması olarak verilmez", () => {
  const g = hazirPlanKur("tyt", BAS, SON, new Set(["TYT|turkce|Paragraf"]));
  expect(g.some((x) => x.topic === "Paragraf")).toBe(false);
  expect(g.some((x) => x.topic === "Paragraf (tekrar)")).toBe(true);
});
test("kısa program ve taşınan program bozulmaz", () => {
  expect(hazirPlanKur("ydt", BAS, BAS).length).toBeGreaterThan(0);
  const [g] = planiTasi(hazirPlanKur("ydt", BAS, BAS), BAS, "2027-02-01");
  expect(g!.task_date).toBe("2027-02-01");
});
