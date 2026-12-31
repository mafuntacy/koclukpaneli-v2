import { expect, test } from "vitest";
import type { DenemeTuru } from "@/lib/net";
import { artanHedef, dilAnalizi, konuAdi, odevOnerileri, type OneriDenemesi, type OneriOdevi } from "./oneri";

const d = (exam_date: string, bolumler: Record<string, [number, number]>, kind: DenemeTuru = "ydt"): OneriDenemesi =>
  ({ kind, exam_date, total: null, exam_sections: Object.entries(bolumler).map(([section_key, [correct, wrong]]) => ({ section_key, correct, wrong })) });
const o = (x: Partial<OneriOdevi>): OneriOdevi => ({ id: "o", subject: "İngilizce", topic: "Dilbilgisi", target_count: 200, solved: null, submitted_at: null, created_at: "2026-10-01", ...x });
const GUN = "2026-11-23";

// Beklenen sayılar eski sitenin kendi testlerinden alınmıştır.
test("denemeler yüzde ortalamasıyla değil toplamla birleşir", () => {
  const [x, ...kalan] = odevOnerileri([d("2026-09-01", { grammar: [4, 1] }), d("2026-11-01", { grammar: [4, 6] })], [], GUN);
  expect(kalan).toEqual([]);
  expect(x).toMatchObject({ topic: "Dilbilgisi", soru: 160, acik: null });
  expect(x!.neden).toContain("8 doğru, 7 yanlış");
});
test("aynı konu YDT, YDS ve YÖKDİL'de birleşir, iki yönlü çeviri tek sayılır", () => {
  expect(dilAnalizi([d("2026-10-01", { grammar: [8, 2] }), d("2026-10-02", { "yds-grammar": [7, 3] }, "yds"), d("2026-10-03", { "yokdil-grammar": [10, 4] }, "yokdil")])).toMatchObject([{ konu: "Dilbilgisi", deneme: 3, yanlis: 9 }]);
  expect(dilAnalizi(["2026-10-01", "2026-10-02"].map((g) => d(g, { "translation-en-tr": [4, 2], "translation-tr-en": [5, 1] })))).toMatchObject([{ konu: "Çeviri", deneme: 2, yanlis: 6 }]);
  expect(["situational expressions", "Kelime Sorusu", "Cloze Test"].map(konuAdi)).toEqual(["Verilen Durumda Söylenecek Sözü Bulma", "Kelime Bilgisi", "Cloze Test"]);
});
test("tek deneme öneri üretmez, gelecekteki deneme sayılmaz", () => {
  expect(odevOnerileri([d("2026-10-01", { grammar: [5, 5] }), d("2026-12-01", { grammar: [5, 5] })], [], GUN)).toEqual([]);
});
test("süren ödev varsa yenisi yerine o güncellenir", () => {
  const denemeler = [d("2026-10-05", { grammar: [8, 2] }), d("2026-10-06", { grammar: [7, 3] })];
  const eski = o({ id: "eski", topic: "Dil Bilgisi", solved: 10, target_count: 60 }), biten = o({ id: "biten", solved: 60, target_count: 60, submitted_at: "2026-10-04T12:00:00Z", created_at: "2026-10-03" });
  expect(odevOnerileri(denemeler, [biten, eski], GUN)).toMatchObject([{ acik: { id: "eski" } }]);
  expect(odevOnerileri(denemeler, [o({ target_count: 200 })], GUN)).toMatchObject([{ soru: 200 }]);
});
test("ödevden sonraki denemede yanlış sürüyorsa hedef oranında artar", () => {
  const biten = o({ solved: 200, submitted_at: "2026-10-02T12:00:00Z" });
  expect(odevOnerileri([d("2026-10-03", { grammar: [4, 1] }), d("2026-10-04", { grammar: [10, 0] })], [biten], GUN)).toMatchObject([{ soru: 210, acik: null }]);
  expect([artanHedef(200, 1, 5), artanHedef(200, 6, 60), artanHedef(200, 10, 20), artanHedef(60, 0, 10)]).toEqual([240, 220, 300, 70]);
});
test("diğer derslerde en çok kaçırılanlar önerilir, branş denemesi aynı derse eklenir", () => {
  const l = odevOnerileri([d("2026-10-01", { matematik: [6, 9], turkce: [36, 4] }, "tyt"), d("2026-10-02", { "tyt-matematik": [9, 6] }, "brans")], [], GUN);
  expect(l).toMatchObject([{ subject: "TYT Matematik", soru: 150 }]);
  expect(l[0]!.neden).toBe("Son 2 denemede 60 sorudan 15 doğru, 15 yanlış, 30 boş.");
});
