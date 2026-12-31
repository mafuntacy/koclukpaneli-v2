import type { Sinav } from "@/features/ogrenciler/sinavlar";

export type TakvimSatiri = { key: "TYT" | "AYT" | "YDT" | "LGS" | "YKS_BASVURU"; year: number; starts_at: string; ends_at: string | null };
type Kisi = { exam_type: Sinav; grade: string | null };

/** Sınava gireceği yıl. Veritabanındaki yks_year ile aynı kural; LGS öğrencisi 8. sınıf sayılır. */
export function sinavYili({ exam_type, grade }: Kisi, gun: string): number {
  const yil = Number(gun.slice(0, 4)) + (Number(gun.slice(5, 7)) >= 7 ? 1 : 0);
  return yil + (exam_type === "LGS" ? 0 : ({ "11": 1, "10": 2, "9": 3 }[grade ?? ""] ?? 0));
}

/** Öğrencinin gireceği sınavlar; YDS'nin yılda birkaç tarihi olduğu için sayacı yoktur. */
export function sinavlari(sinav: Sinav): TakvimSatiri["key"][] {
  if (sinav === "LGS") return ["LGS"];
  return sinav === "YDS" ? [] : ["TYT", "AYT", "YDT"];
}

export function kalan(hedef: string, simdi: number) {
  const sn = Math.max(0, Math.floor((Date.parse(hedef) - simdi) / 1000));
  return { bitti: sn === 0, gun: Math.floor(sn / 86400), saat: Math.floor(sn / 3600) % 24, dakika: Math.floor(sn / 60) % 60, saniye: sn % 60 };
}

const gunNo = (ms: number) => Math.floor((ms + 3 * 3600_000) / 86400_000);

/** Başvuru dönemi: gün farkları Türkiye saatine göre sayılır. */
export function basvuruDurumu(d: { starts_at: string; ends_at: string | null }, simdi: number): { acik: boolean; bitti: boolean; metin: string } {
  const bas = Date.parse(d.starts_at), son = Date.parse(d.ends_at ?? d.starts_at);
  if (simdi < bas) return { acik: false, bitti: false, metin: `Başvurular ${gunNo(bas) - gunNo(simdi)} gün sonra başlıyor.` };
  if (simdi > son) return { acik: false, bitti: true, metin: "Başvuru dönemi sona erdi." };
  const n = gunNo(son) - gunNo(simdi);
  return { acik: true, bitti: false, metin: n === 0 ? "Bugün son gün!" : `Başvurular açık, son güne ${n} gün kaldı.` };
}
