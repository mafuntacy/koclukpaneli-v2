import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export const Logo = ({ className }: { className?: string }) => (
  <span className={cn("font-display flex items-center gap-2.5 text-lg font-extrabold", className)}>
    <span className="grid size-9 place-items-center rounded-xl bg-highlight text-highlight-foreground"><GraduationCap className="size-5" aria-hidden /></span>
    Koçluk Paneli
  </span>
);
