import { Download, KeyRound } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { TUR_ADI } from "./bolumler";
import { adiOku, cikmisBul, cikmisKesin, kismenAcik } from "./cikmis";

const ALAN = { fen: "Fen", sosyal: "Sosyal", saglik: "Sağlık" };

/** Takvimdeki deneme çıkmış bir sınavsa ÖSYM'deki soru kitapçığını açar. Ayrı cevap anahtarı, öğrenciye deneme gününden önce gösterilmez. */
export function CikmisPdf({ ad, anahtar }: { ad: string; anahtar: boolean }) {
  const sinavlar = cikmisKesin(ad);
  const pdfler = sinavlar.map((c, _, hepsi) => (
    <a key={c.pdf} href={c.pdf} target="_blank" rel="noreferrer" aria-label={`${c.ad} PDF'ini indir`} className={buttonVariants({ size: "sm", variant: "outline" })}>
      <Download aria-hidden /> {hepsi.length > 1 && c.alan ? `${ALAN[c.alan]} PDF` : "PDF indir"}
    </a>
  ));
  const cevap = anahtar && sinavlar.length === 1 ? sinavlar[0]!.anahtar : undefined;
  return <>{pdfler}{cevap && <a href={cevap} target="_blank" rel="noreferrer" aria-label={`${sinavlar[0]!.ad} cevap anahtarı`} className={buttonVariants({ size: "sm", variant: "outline" })}><KeyRound aria-hidden /> Cevap anahtarı</a>}</>;
}

/** Koç ad yazarken PDF'in bulunup bulunmadığını söyler. */
export function CikmisIpucu({ ad }: { ad: string }) {
  const aranan = adiOku(ad);
  if (!aranan) return null;
  const bulunan = cikmisBul(ad);
  const kesin = cikmisKesin(ad).length > 0;
  return (
    <p role="status" className={`text-sm ${kesin ? "font-semibold text-success" : "text-muted-foreground"}`}>
      {kesin ? `PDF bulundu: ${bulunan.map((c) => c.ad).join(", ")}. Öğrenci takviminden indirebilir.${aranan.sinav === "yds" && aranan.yil < 2010 ? ` 100 soruluk, türü "${TUR_ADI[aranan.yil <= 2002 ? "yds2001" : "yds100"]}" seç.` : ""}`
        : bulunan.length ? `PDF için hangisi olduğunu ada ekle: ${bulunan.map((c) => c.ad).join(", ")}`
        : kismenAcik(aranan) ? "ÖSYM bu sınavın yalnızca %10'unu yayımladı, öğrenciye PDF gösterilmez."
        : "Bu adla tam bir PDF bulunamadı, öğrenciye PDF gösterilmez."}
    </p>
  );
}
