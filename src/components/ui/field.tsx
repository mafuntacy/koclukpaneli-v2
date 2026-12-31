import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const kutu = "h-11 w-full rounded-xl border border-input bg-card px-3 text-base transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring sm:text-sm";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input className={cn(kutu, className)} {...p} />;
export const Select = ({ className, ...p }: ComponentProps<"select">) => <select className={cn(kutu, className)} {...p} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea className={cn(kutu, "h-auto min-h-28 py-2", className)} {...p} />;
