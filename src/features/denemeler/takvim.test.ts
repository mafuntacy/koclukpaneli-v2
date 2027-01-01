import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { TUR_ADI } from "./bolumler";
import { takvimDurumu, type TakvimDenemesi } from "./takvim";

const t: TakvimDenemesi = { id: "1", exam_date: "2026-12-10", kind: "TYT", name: "3D", coach_status: null, marked_solved: false };

test("takvimdeki denemenin durumu", () => {
  expect(takvimDurumu(t, [], "2026-12-09")).toBe("yaklasiyor");
  expect(takvimDurumu(t, [], "2026-12-13")).toBe("bekliyor");
  expect(takvimDurumu(t, [], "2026-12-14")).toBe("cozulmedi");
  expect(takvimDurumu(t, [{ kind: "tyt", exam_date: "2026-12-12", name: "3D" }], "2026-12-20")).toBe("cozuldu");
  expect(takvimDurumu(t, [{ kind: "ayt", exam_date: "2026-12-12", name: "3D" }], "2026-12-20")).toBe("cozulmedi");
  expect(takvimDurumu({ ...t, marked_solved: true, coach_status: "missed" }, [], "2026-12-20")).toBe("cozulmedi");
});

test("art arda iki çıkmış sınavdan yalnız sonucu girilen çözülmüş sayılır", () => {
  const sonuc = [{ kind: "ydt" as const, exam_date: "2027-01-10", name: "ydt 2023" }];
  expect(takvimDurumu({ ...t, kind: "YDT", name: "2018 YDT", exam_date: "2027-01-09" }, sonuc, "2027-01-20")).toBe("cozulmedi");
  expect(takvimDurumu({ ...t, kind: "YDT", name: "2023 YDT", exam_date: "2027-01-10" }, sonuc, "2027-01-20")).toBe("cozuldu");
});

test("veritabanındaki tür adları TUR_ADI ile aynı", () => {
  const sql = readFileSync("supabase/migrations/20270101210000_deneme_hatirlatmalari.sql", "utf8").split("$$")[1]!;
  expect(Object.fromEntries([...sql.matchAll(/when '(\w+)' then '([^']+)'/g)].map((m) => [m[1], m[2]]))).toEqual(TUR_ADI);
});
