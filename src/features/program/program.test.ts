import { expect, test } from "vitest";
import { acilacakPlan, gorevOzeti, sayiYaDaBos, sonucYaz, type Gorev } from "./program";

const plan = (id: string, start_date: string, end_date: string) => ({ id, title: id, start_date, end_date });

test("bugünü kapsayan program açılır, yoksa en yenisi", () => {
  const liste = [plan("yeni", "2027-02-01", "2027-03-01"), plan("simdi", "2026-12-01", "2027-01-31")];
  expect(acilacakPlan(liste, "2026-12-31")?.id).toBe("simdi");
  expect(acilacakPlan(liste, "2027-05-01")?.id).toBe("yeni");
  expect(acilacakPlan([], "2027-05-01")).toBeUndefined();
});
test("özetler boş ve sıfır alanları yazmaz", () => {
  const g = { topic_minutes: 40, question_count: 50, question_minutes: 0, review_minutes: 0 } as Gorev;
  expect(gorevOzeti(g)).toBe("konu 40 dk · 50 soru");
  expect(sonucYaz({ solved: 0, minutes: null })).toBe("");
  expect(sonucYaz({ solved: 45, minutes: 60 })).toBe("45 soru çözüldü · 60 dk çalışıldı");
  expect(sayiYaDaBos("")).toBeNull();
  expect(sayiYaDaBos("0")).toBe(0);
});
