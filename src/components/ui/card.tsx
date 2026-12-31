import type { ReactNode } from "react";

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-xs">
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}
export const Hata = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="text-sm text-destructive">{children}</p>
);
