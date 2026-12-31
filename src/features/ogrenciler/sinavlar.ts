import { GRADES as SINIFLAR } from "@/features/konular/mufredat";

export { SINIFLAR };
export const sinifAdi = (v: string) => SINIFLAR.find((s) => s.value === v)?.label ?? v;

export const SINAVLAR = [
  { value: "LGS", label: "LGS" },
  { value: "YDT", label: "YDT" },
  { value: "YDS", label: "YDS" },
  { value: "EA", label: "Eşit Ağırlık" },
  { value: "SAY", label: "Sayısal" },
  { value: "SOZ", label: "Sözel" },
] as const;

export type Sinav = (typeof SINAVLAR)[number]["value"];
export const sinavAdi = (v: string) => SINAVLAR.find((s) => s.value === v)?.label ?? v;

export type Ogrenci = { id: string; coach_id: string; full_name: string; exam_type: Sinav; grade: string | null };
