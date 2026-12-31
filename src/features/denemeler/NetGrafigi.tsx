import { TrendingUp } from "lucide-react";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { tarihYaz } from "@/lib/tarih";
import { TUR_ADI } from "./bolumler";
import { denemeNeti, netYaz, type Deneme } from "./sonuc";

const G = 640, Y = 220, SOL = 44, SAG = 16, UST = 18, ALT = 34;

/** Tek türün net gelişimi. Aynı sayılar altındaki deneme listesinde de yazılıdır. liste: yeniden eskiye. */
export function NetGrafigi({ liste }: { liste: Deneme[] }) {
  const turler = [...new Set(liste.map((d) => d.kind))].filter((t) => t !== "brans" && liste.filter((d) => d.kind === t).length > 1);
  const [secili, setSecili] = useState(turler[0]);
  const [uzerinde, setUzerinde] = useState<number | null>(null);
  const tur = secili && turler.includes(secili) ? secili : turler[0];
  if (!tur) return null;
  const noktalar = liste.filter((d) => d.kind === tur).slice(0, 15).reverse().map((d) => ({ ad: d.name, tarih: d.exam_date, net: denemeNeti(d) }));
  const netler = noktalar.map((n) => n.net);
  const adim = [1, 2, 5, 10, 20, 25, 50].find((a) => (Math.max(...netler) - Math.min(...netler)) / a <= 4) ?? 50;
  const alt = Math.floor(Math.min(...netler) / adim) * adim, ust = Math.max(alt + adim, Math.ceil(Math.max(...netler) / adim) * adim);
  const x = (i: number) => SOL + (i * (G - SOL - SAG)) / (noktalar.length - 1);
  const y = (n: number) => UST + ((ust - n) * (Y - UST - ALT)) / (ust - alt);
  const cizgi = noktalar.map((n, i) => `${i ? "L" : "M"}${x(i)},${y(n.net)}`).join("");
  const son = noktalar.length - 1;
  const secim = uzerinde === null ? null : noktalar[uzerinde];
  const gez = (e: PointerEvent<SVGSVGElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - k.left) / k.width) * G;
    setUzerinde(Math.max(0, Math.min(son, Math.round(((px - SOL) / (G - SOL - SAG)) * son))));
  };
  const tus = (e: KeyboardEvent) => {
    const yon = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (yon) { e.preventDefault(); setUzerinde((u) => Math.max(0, Math.min(son, (u ?? son + (yon < 0 ? 1 : 0)) + yon))); }
  };
  return (
    <Card title="Net gelişimi" icon={TrendingUp} alt={`Son ${noktalar.length} ${TUR_ADI[tur]} denemesi`}>
      {turler.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {turler.map((t) => <Button key={t} size="sm" variant={t === tur ? "default" : "outline"} aria-pressed={t === tur} onClick={() => { setSecili(t); setUzerinde(null); }}>{TUR_ADI[t]}</Button>)}
        </div>
      )}
      <div className="relative max-w-3xl">
        <svg viewBox={`0 0 ${G} ${Y}`} className="w-full touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:outline-ring" role="img" tabIndex={0}
          aria-label={`${TUR_ADI[tur]} netleri: ${noktalar.map((n) => `${tarihYaz(n.tarih)} ${netYaz(n.net)}`).join(", ")}`}
          onPointerMove={gez} onPointerDown={gez} onPointerLeave={() => setUzerinde(null)} onKeyDown={tus} onBlur={() => setUzerinde(null)}>
          {Array.from({ length: Math.round((ust - alt) / adim) + 1 }, (_, i) => alt + i * adim).map((d) => (
            <g key={d}>
              <line x1={SOL} x2={G - SAG} y1={y(d)} y2={y(d)} className="stroke-border" strokeWidth="1" />
              <text x={SOL - 8} y={y(d)} dominantBaseline="central" textAnchor="end" className="fill-muted-foreground text-[22px] sm:text-[12px]">{d}</text>
            </g>
          ))}
          <path d={`${cizgi}L${x(son)},${Y - ALT}L${x(0)},${Y - ALT}Z`} className="fill-primary/8" />
          {uzerinde !== null && <line x1={x(uzerinde)} x2={x(uzerinde)} y1={UST} y2={Y - ALT} className="stroke-muted-foreground" strokeWidth="1" />}
          <path d={cizgi} fill="none" className="stroke-primary" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          {[...new Set([son, uzerinde ?? son])].map((i) => <circle key={i} cx={x(i)} cy={y(noktalar[i]!.net)} r="6" className="fill-primary stroke-card" strokeWidth="3" />)}
          <text x={SOL} y={Y - 6} className="fill-muted-foreground text-[22px] sm:text-[12px]">{tarihYaz(noktalar[0]!.tarih)}</text>
          <text x={G - SAG} y={Y - 6} textAnchor="end" className="fill-muted-foreground text-[22px] sm:text-[12px]">{tarihYaz(noktalar[son]!.tarih)}</text>
        </svg>
        {secim && (
          <div className="pointer-events-none absolute top-0 rounded-xl border bg-card px-3 py-2 text-sm shadow-soft" style={x(uzerinde!) > G / 2 ? { right: `${100 - (x(uzerinde!) / G) * 100 + 2}%` } : { left: `${(x(uzerinde!) / G) * 100 + 2}%` }}>
            <p className="font-bold">{netYaz(secim.net)} net</p>
            <p className="max-w-40 truncate text-xs text-muted-foreground">{secim.ad}</p>
            <p className="text-xs text-muted-foreground">{tarihYaz(secim.tarih)}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
