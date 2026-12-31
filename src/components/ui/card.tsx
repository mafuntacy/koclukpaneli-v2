import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type KartProps = { title?: string; alt?: ReactNode; icon?: LucideIcon; action?: ReactNode; className?: string; id?: string; children?: ReactNode };

export function Card({ title, alt, icon: Icon, action, className, id, children }: KartProps) {
  return (
    <section id={id} className={cn("min-w-0 scroll-mt-20 rounded-2xl border bg-card p-4 shadow-soft sm:p-5", className)}>
      {title && (
        <div className="mb-4 flex items-center gap-3">
          {Icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden /></span>}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-tight font-bold">{title}</h2>
            {alt && <p className="text-sm text-muted-foreground">{alt}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export const Hata = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="my-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{children}</p>
);

export const Bos = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl border border-dashed bg-muted/40 px-4 py-5 text-center text-sm text-muted-foreground">{children}</p>
);

export const Yukleniyor = () => (
  <div role="status" aria-label="Yükleniyor" className="grid animate-pulse gap-3">
    <div className="h-20 rounded-2xl bg-muted" /><div className="h-32 rounded-2xl bg-muted" />
  </div>
);

const RENK = {
  notr: "bg-muted text-muted-foreground",
  ana: "bg-primary/10 text-primary",
  iyi: "bg-success/12 text-success",
  vurgu: "bg-highlight/25 text-highlight-foreground",
  kotu: "bg-destructive/10 text-destructive",
} as const;
export type Renk = keyof typeof RENK;

export const Etiket = ({ renk = "notr", children, className }: { renk?: Renk; children: ReactNode; className?: string }) => (
  <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5", RENK[renk], className)}>{children}</span>
);

export function Ilerleme({ deger, en, ad, className }: { deger: number; en: number; ad: string; className?: string }) {
  const oran = en > 0 ? Math.max(0, Math.min(1, deger / en)) * 100 : 0;
  return (
    <div role="progressbar" aria-label={ad} aria-valuemin={0} aria-valuemax={en} aria-valuenow={Math.min(deger, en)} className={cn("h-2.5 overflow-hidden rounded-full bg-muted", className)}>
      <div className="h-full rounded-full bg-linear-to-r from-primary to-[oklch(0.62_0.12_178)] transition-[width] duration-500" style={{ width: `${oran}%` }} />
    </div>
  );
}

/** dikey: telefonda yan yana üç kutu sığsın diye simge üstte durur. */
export function Sayi({ icon: Icon, deger, ad, renk = "ana", dikey }: { icon: LucideIcon; deger: ReactNode; ad: string; renk?: Renk; dikey?: boolean }) {
  return (
    <div className={cn("flex min-w-0 gap-x-3 gap-y-2 rounded-2xl border bg-card p-3 shadow-soft", dikey ? "flex-col sm:flex-row sm:items-center" : "items-center")}>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", RENK[renk])}><Icon className="size-5" aria-hidden /></span>
      <div className="min-w-0">
        <p className="font-display text-xl leading-tight font-bold">{deger}</p>
        <p className="text-xs leading-tight text-muted-foreground">{ad}</p>
      </div>
    </div>
  );
}

export function Avatar({ ad, className }: { ad: string; className?: string }) {
  const harf = ad.trim().split(/\s+/).map((k) => k[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join("").toLocaleUpperCase("tr");
  return <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-deep-2 to-primary text-sm font-bold text-primary-foreground", className)}>{harf}</span>;
}
