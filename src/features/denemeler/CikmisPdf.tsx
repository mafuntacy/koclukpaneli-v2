import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { adiOku, cikmisBul, cikmisKesin, kismenAcik } from "./cikmis";

const ALAN = { fen: "Fen", sosyal: "Sosyal", saglik: "Sağlık" };

/** Takvimdeki deneme çıkmış bir sınavsa ÖSYM'deki soru kitapçığını açar. */
export function CikmisPdf({ ad }: { ad: string }) {
  return cikmisKesin(ad).map((c, _, hepsi) => (
    <a key={c.pdf} href={c.pdf} target="_blank" rel="noreferrer" aria-label={`${c.ad} PDF'ini indir`} className={buttonVariants({ size: "sm", variant: "outline" })}>
      <Download aria-hidden /> {hepsi.length > 1 && c.alan ? `${ALAN[c.alan]} PDF` : "PDF indir"}
    </a>
  ));
}

/** Koç ad yazarken PDF'in bulunup bulunmadığını söyler. */
export function CikmisIpucu({ ad }: { ad: string }) {
  const aranan = adiOku(ad);
  if (!aranan) return null;
  const bulunan = cikmisBul(ad);
  const kesin = cikmisKesin(ad).length > 0;
  return (
    <p role="status" className={`text-sm ${kesin ? "font-semibold text-success" : "text-muted-foreground"}`}>
      {kesin ? `PDF bulundu: ${bulunan.map((c) => c.ad).join(", ")}. Öğrenci takviminden indirebilir.`
        : bulunan.length ? `PDF için hangisi olduğunu ada ekle: ${bulunan.map((c) => c.ad).join(", ")}`
        : kismenAcik(aranan) ? "ÖSYM bu sınavın yalnızca %10'unu yayımladı, öğrenciye PDF gösterilmez."
        : "Bu adla tam bir PDF bulunamadı, öğrenciye PDF gösterilmez."}
    </p>
  );
}
