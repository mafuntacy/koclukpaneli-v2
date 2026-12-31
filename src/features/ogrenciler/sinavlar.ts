export { GRADES as SINIFLAR } from "@/features/konular/mufredat";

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
