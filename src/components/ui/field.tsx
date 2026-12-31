import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const kutu = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";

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
