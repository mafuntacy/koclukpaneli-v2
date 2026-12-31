import { expect, test } from "vitest";
import { uyarilar, type Durum } from "./risk";

const iyi: Durum = { student_id: "1", last_login: null, recent_total: 4, recent_done: 3, missed_homework: 0, last_exam: "2026-12-25", net_kind: "tyt", net_change: 2 };

test("koç uyarıları", () => {
  expect(uyarilar(iyi, "2026-12-31", true)).toEqual([]);
  expect(uyarilar({ ...iyi, recent_done: 1, missed_homework: 2, net_change: -3.25, last_exam: "2026-12-01" }, "2026-12-31", true)).toHaveLength(4);
  expect(uyarilar({ ...iyi, recent_done: 0, missed_homework: 2 }, "2026-12-31", false)).toEqual([]);
});
