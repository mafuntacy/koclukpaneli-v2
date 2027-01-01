import { expect, test } from "vitest";
import { aralikBul, aralikKaydir, ayOrtalamalari, dersOzeti, netEgilimi, raporOzeti, sureYaz, veliMesaji, waTelefon, type Rapor } from "./rapor";

const g = (task_date: string, completed: boolean, solved: number | null = null) => ({ task_date, completed, solved, minutes: solved, subject: "TYT Türkçe", topic: "Paragraf" });
const d = (exam_date: string, kind: "tyt" | "brans", correct: number) => ({ id: exam_date, kind, name: "D", exam_date, correct, wrong: 4, total: null, exam_sections: [] });
const r: Rapor = {
  ogrenci: { id: "1", full_name: "A B", exam_type: "EA", grade: "12" },
  gorevler: [g("2026-12-28", true, 40), g("2026-12-29", false), g("2027-01-03", false)],
  odevler: [{ subject: "AYT Tarih", topic: "x", due_date: "2026-12-30", target_count: 20, solved: 20, minutes: 30, submitted_at: "x" }, { subject: "AYT Tarih", topic: "y", due_date: "2026-12-30", target_count: 20, solved: null, minutes: null, submitted_at: null }],
  denemeler: [d("2026-11-01", "tyt", 60), d("2026-12-01", "brans", 10), d("2026-12-30", "tyt", 70)],
};

test("dönem sınırları ve kaydırma", () => {
  expect(aralikBul("hafta", "2026-12-31")).toMatchObject({ bas: "2026-12-28", son: "2027-01-03" });
  expect(aralikBul("ay", "2026-12-31")).toMatchObject({ bas: "2026-12-01", son: "2026-12-31", ad: "Aralık 2026" });
  expect(aralikKaydir(aralikBul("ay", "2026-12-31"), 1)).toMatchObject({ bas: "2027-01-01", son: "2027-01-31" });
  expect(aralikBul("donem", "2027-02-01")).toMatchObject({ bas: "2026-09-01", son: "2027-08-31" });
});
test("özet günü gelmemiş görevi saymaz, teslim edilen ödevi katar", () =>
  expect(raporOzeti(r, { bas: "2026-12-28", son: "2027-01-03" }, "2026-12-31")).toEqual({ soru: 60, dakika: 70, biten: 1, gorev: 2, uyum: 50, teslim: 1, odev: 2, deneme: 1 }));
test("ders özeti ve net eğilimi", () => {
  expect(dersOzeti(r).map((x) => [x.ders, x.soru, x.gorev])).toEqual([["TYT Türkçe", 40, 3], ["AYT Tarih", 20, 0]]);
  expect(netEgilimi(r.denemeler)).toEqual({ tur: "tyt", noktalar: [{ tarih: "2026-11-01", net: 59 }, { tarih: "2026-12-30", net: 69 }] });
  expect(netEgilimi(r.denemeler.slice(0, 2))).toBeNull();
});
test("telefon ve süre biçimi", () => {
  expect(["0532 111 22 33", "+90 532 111 22 33", "5321112233", null].map(waTelefon)).toEqual(["905321112233", "905321112233", "905321112233", ""]);
  expect([45, 60, 135].map(sureYaz)).toEqual(["45 dk", "1 sa", "2 sa 15 dk"]);
});
test("aylık veli mesajı ortalamayı önceki ayla karşılaştırır", () => {
  const ay = aralikBul("ay", "2026-12-15");
  expect(ayOrtalamalari(r, ay)).toEqual([{ tur: "tyt", adet: 1, ort: 69, onceki: 59 }]);
  const m = veliMesaji(r, ay);
  expect(m).toContain("A B için Aralık 2026 raporu");
  expect(m).toContain("• Deneme: 2\n   TYT: ortalama 69 net (1 deneme, Kasım ortalaması 59)");
  expect(m).not.toContain("süresi");
});
