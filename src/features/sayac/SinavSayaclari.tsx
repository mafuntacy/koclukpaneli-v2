import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { bugun } from "@/lib/tarih";
import { kalan, sinavlari, sinavYili, type TakvimSatiri } from "./takvim";
import { useSimdi, useTakvim } from "./useTakvim";

const iki = (n: number) => String(n).padStart(2, "0");
const gunYaz = (iso: string) => new Date(iso).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", weekday: "short", hour: "2-digit", minute: "2-digit" });

/** Koyu zemin üstünde durur. */
export function SinavSayaclari({ ogrenci }: { ogrenci: Ogrenci }) {
  const takvim = useTakvim().data;
  const yil = sinavYili(ogrenci, bugun());
  const anahtarlar = sinavlari(ogrenci.exam_type);
  if (!takvim || !anahtarlar.length) return null;
  const satirlar = anahtarlar.flatMap((k) => takvim.find((t) => t.key === k && t.year === yil) ?? []);
  if (!satirlar.length)
    return (
      <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
        <p className="font-display text-lg font-bold">{ogrenci.exam_type === "LGS" ? "LGS" : "YKS"} {yil}</p>
        <p className="text-sm opacity-85">Sınav Haziran {yil}'de. Kesin gün açıklanınca sayaç burada başlayacak.</p>
      </div>
    );
  return (
    <div className={`grid gap-2 sm:gap-3 ${satirlar.length > 1 ? "sm:grid-cols-2" : ""} ${satirlar.length > 2 ? "lg:grid-cols-3" : ""}`}>
      {satirlar.map((s) => <Sayac key={s.key} satir={s} />)}
    </div>
  );
}

function Sayac({ satir }: { satir: TakvimSatiri }) {
  const k = kalan(satir.starts_at, useSimdi());
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15" role="timer" aria-label={`${satir.key} sınavına ${k.gun} gün kaldı`}>
      <div>
        <p className="font-display text-lg leading-tight font-bold">{satir.key}</p>
        <p className="text-xs opacity-80">{gunYaz(satir.starts_at)}</p>
      </div>
      {k.bitti ? <p className="font-semibold">Başarılar! 🍀</p> : (
        <div className="text-right">
          <p className="font-display text-3xl leading-none font-extrabold text-highlight tabular-nums">{k.gun}<span className="ml-1 text-sm font-semibold">gün</span></p>
          <p className="mt-1 text-sm tabular-nums opacity-85">{iki(k.saat)}:{iki(k.dakika)}:{iki(k.saniye)}</p>
        </div>
      )}
    </div>
  );
}
