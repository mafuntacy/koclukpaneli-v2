import { supabase } from "@/lib/supabase";

export const KOVA = "ogrenci-dosyalari";
export const EN_COK_BOYUT = 20 * 1024 * 1024;
export type Dosya = { id: string; title: string; path: string; size: number; created_at: string };

const HARF: Record<string, string> = { ı: "i", ş: "s", ğ: "g", ç: "c", ö: "o", ü: "u" };
/** Dosya adlarında Türkçe harfler ve boşluklar bozulmuş olabilir. */
const sade = (s: string) => ` ${s.normalize("NFC").toLocaleLowerCase("tr").replace(/[ışğçöü]/g, (h) => HARF[h]!).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;

/** Adı dosya adında geçen öğrenci; iki kişi aynı ölçüde uyuyorsa seçim koça kalır. */
export function ogrenciBul<T extends { full_name: string }>(dosyaAdi: string, ogrenciler: T[]): T | null {
  const ad = sade(dosyaAdi);
  const uyan = ogrenciler.filter((o) => ad.includes(sade(o.full_name))).sort((a, b) => sade(b.full_name).length - sade(a.full_name).length);
  return uyan[0] && (!uyan[1] || sade(uyan[1].full_name).length < sade(uyan[0].full_name).length) ? uyan[0] : null;
}

export const dosyaBasligi = (ad: string) => ad.replace(/\.pdf$/i, "").replace(/[_\s]+/g, " ").trim().slice(0, 150) || "Dosya";
export const boyutYaz = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`);

export async function dosyaYukle(ogrenciId: string, dosya: File): Promise<void> {
  if (!/\.pdf$/i.test(dosya.name)) throw new Error("Yalnızca PDF dosyası eklenebilir.");
  if (dosya.size > EN_COK_BOYUT) throw new Error("Dosya 20 MB'tan büyük olamaz.");
  const path = `${ogrenciId}/${crypto.randomUUID()}.pdf`;
  const yukle = await supabase.storage.from(KOVA).upload(path, dosya, { contentType: "application/pdf" });
  if (yukle.error) throw yukle.error;
  const { error } = await supabase.from("student_files").insert({ student_id: ogrenciId, title: dosyaBasligi(dosya.name), path, size: dosya.size });
  if (!error) return;
  await supabase.storage.from(KOVA).remove([path]);
  throw error;
}
