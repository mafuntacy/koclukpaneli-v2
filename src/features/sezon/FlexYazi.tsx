import { cn } from "@/lib/utils";

const BUYUK = 100; // viewBox içindeki yazı boyu

/** Büyük harfin üstündeki nokta ve altındaki çengel için gereken pay (em). */
export const harfPayi = (s: string) => ({ ust: /[İÖÜĞ]/.test(s) ? 0.93 : 0.7, alt: /[ÇŞ]/.test(s) ? 0.22 : 0.01 });

/** Yazıyı satırın enine yayar, boyunu esnetir. uzat: harfin kaç kat uzayacağı. */
export function FlexYazi({ yazi, uzat, className }: { yazi: string; uzat: number; className?: string }) {
  const { ust, alt } = harfPayi(yazi);
  // En az dört harflik yer: kısa kelime aşırı genişlemesin.
  const en = Math.max(4, yazi.length) * 62;
  return (
    <svg viewBox={`0 0 ${en} ${(ust + alt) * BUYUK * uzat}`} className={cn("block w-full overflow-visible", className)} aria-hidden>
      <text x="0" y={ust * BUYUK} transform={`scale(1 ${uzat})`} textLength={en} lengthAdjust="spacingAndGlyphs" fontSize={BUYUK} fontWeight={800} className="font-display" fill="currentColor">{yazi}</text>
    </svg>
  );
}
