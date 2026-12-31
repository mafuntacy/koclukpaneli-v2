import { expect, test, vi } from "vitest";
vi.mock("@/lib/supabase", () => ({ supabase: {} }));
import { boyutYaz, dosyaBasligi, ogrenciBul } from "./dosya";

const liste = ["Işıl Çağ", "Ali Can", "Ali Can Öz"].map((full_name) => ({ full_name }));
test("öğrenci dosya adından bulunur", () => {
  expect(ogrenciBul("Işıl Çağ - Haftalık - 2026-05-01.pdf", liste)?.full_name).toBe("Işıl Çağ");
  expect(ogrenciBul("isil_cag-haftalik.pdf", liste)?.full_name).toBe("Işıl Çağ");
  expect(ogrenciBul("ALİ CAN ÖZ karne.pdf", liste)?.full_name).toBe("Ali Can Öz");
  expect(ogrenciBul("Ali Canan.pdf", liste)).toBeNull();
  expect(ogrenciBul("ali can.pdf", [...liste, { full_name: "Ali Can" }])).toBeNull();
});
test("başlık ve boyut", () => {
  expect(dosyaBasligi("a_b  c.PDF")).toBe("a b c");
  expect([500, 1_572_864].map(boyutYaz)).toEqual(["1 KB", "1,5 MB"]);
});
