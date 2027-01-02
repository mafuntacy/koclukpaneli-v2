import { Play } from "lucide-react";
import { Link } from "react-router";
import { bugun } from "@/lib/tarih";
import { FlexYazi } from "./FlexYazi";
import { SEZON, sezonAdi } from "./sezon";

/** Yıl özetine götüren afiş. Süresi dolunca kendiliğinden kalkar. */
export function SezonDaveti({ adres, koc }: { adres: string; koc?: boolean }) {
  if (bugun() > SEZON.davetSonu) return null;
  return (
    <Link to={adres} className="group flex items-center gap-4 overflow-hidden rounded-3xl bg-[#ffb238] p-4 text-[#1c1440] shadow-soft transition active:scale-[0.99] sm:p-5">
      <span className="w-28 shrink-0 text-[#d6277f] sm:w-40"><FlexYazi yazi={SEZON.ad.toLocaleUpperCase("tr")} uzat={0.6} /><FlexYazi yazi={SEZON.ad.toLocaleUpperCase("tr")} uzat={1.5} className="mt-1" /></span>
      <span className="min-w-0 flex-1">
        <span className="font-display block text-lg leading-tight font-extrabold sm:text-xl">{koc ? `${sezonAdi} özeti` : `${SEZON.yil} sezonun yayında`}</span>
        <span className="block text-sm">{koc ? "Öğrencinin gördüğü yıl özetini aç" : "Yılını izle, kartını paylaş"}</span>
      </span>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#1c1440] text-white"><Play className="size-5 fill-current" aria-hidden /></span>
    </Link>
  );
}
