import { expect, test } from "vitest";
import { takvimDurumu, type TakvimDenemesi } from "./takvim";

const t: TakvimDenemesi = { id: "1", exam_date: "2026-12-10", kind: "TYT", name: "3D", coach_status: null, marked_solved: false };

test("takvimdeki denemenin durumu", () => {
  expect(takvimDurumu(t, [], "2026-12-09")).toBe("yaklasiyor");
  expect(takvimDurumu(t, [], "2026-12-13")).toBe("bekliyor");
  expect(takvimDurumu(t, [], "2026-12-14")).toBe("cozulmedi");
  expect(takvimDurumu(t, [{ kind: "tyt", exam_date: "2026-12-12" }], "2026-12-20")).toBe("cozuldu");
  expect(takvimDurumu(t, [{ kind: "ayt", exam_date: "2026-12-12" }], "2026-12-20")).toBe("cozulmedi");
  expect(takvimDurumu({ ...t, marked_solved: true, coach_status: "missed" }, [], "2026-12-20")).toBe("cozulmedi");
});
