import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Bell, BellRing, BookOpenCheck, CalendarCheck2, ChartNoAxesColumnIncreasing, ClipboardCheck, FileText, PartyPopper, UserPlus, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Hata } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import { cn, hataMetni } from "@/lib/utils";
import { BildirimAyarlari } from "./Ayarlar";

type Bildirim = { id: string; kind: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };
const SIMGE: Record<string, LucideIcon> = {
  odev: BookOpenCheck, program: CalendarCheck2, deneme: ChartNoAxesColumnIncreasing, rozet: Award, gun: PartyPopper, istek: UserPlus, basvuru: ClipboardCheck, dosya: FileText, rapor: FileText,
};

function neZaman(iso: string): string {
  const dk = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (dk < 1) return "şimdi";
  if (dk < 60) return `${dk} dk önce`;
  if (dk < 24 * 60) return `${Math.floor(dk / 60)} saat önce`;
  return new Date(iso).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long" });
}

export function Zil({ uid }: { uid: string }) {
  const queryClient = useQueryClient();
  const git = useNavigate();
  const queryKey = ["bildirimler", uid];
  const [acik, setAcik] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  const bildirimler = useQuery({
    queryKey,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("id, kind, title, body, link, read_at, created_at").order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      return data as Bildirim[];
    },
  });
  const liste = bildirimler.data ?? [];
  const yeni = liste.filter((b) => !b.read_at).length;
  const oku = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null).eq("user_id", uid);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  // Yeniler liste açıkken belli olsun diye okundu işareti kapanışta konur.
  const kapat = () => { setAcik(false); if (yeni) oku.mutate(); };
  const kapatRef = useRef(kapat);
  kapatRef.current = kapat;
  useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => { if (!kutu.current?.contains(e.target as Node)) kapatRef.current(); };
    const tus = (e: KeyboardEvent) => { if (e.key === "Escape") kapatRef.current(); };
    document.addEventListener("pointerdown", disari);
    document.addEventListener("keydown", tus);
    return () => { document.removeEventListener("pointerdown", disari); document.removeEventListener("keydown", tus); };
  }, [acik]);

  const ZilSimgesi = yeni ? BellRing : Bell;
  return (
    <div ref={kutu} className="relative">
      <Button size="icon" className="relative bg-white/10 shadow-none hover:bg-white/20 [&_svg]:size-5" aria-expanded={acik} aria-label={yeni ? `Bildirimler, ${yeni} yeni` : "Bildirimler"} onClick={() => (acik ? kapat() : setAcik(true))}>
        <ZilSimgesi />
        {yeni > 0 && <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-highlight px-1 text-xs font-bold text-highlight-foreground">{yeni >= 30 ? "30+" : yeni}</span>}
      </Button>
      {acik && (
        <section aria-label="Bildirimler" className="animate-belir fixed inset-x-3 top-16 z-50 max-h-[75vh] overflow-y-auto rounded-2xl border bg-card text-foreground shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-96">
          <div className="sticky top-0 flex items-center justify-between border-b bg-card py-2 pr-2 pl-4">
            <h2 className="font-bold">Bildirimler</h2>
            <Button size="icon" variant="ghost" aria-label="Kapat" onClick={kapat}><X /></Button>
          </div>
          <BildirimAyarlari uid={uid} />
          {bildirimler.error && <Hata>{hataMetni(bildirimler.error)}</Hata>}
          {bildirimler.isSuccess && liste.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Henüz bildirimin yok.</p>}
          <ul className="divide-y">
            {liste.map((b) => {
              const Simge = SIMGE[b.kind] ?? Bell;
              return (
                <li key={b.id}>
                  <button type="button" className={cn("flex w-full gap-3 px-4 py-3 text-left hover:bg-muted", !b.read_at && "bg-primary/6")} onClick={() => { kapat(); if (b.link) git(b.link); }}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Simge className="size-4" aria-hidden /></span>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block font-semibold">{b.title}</span>
                      {b.body && <span className="block break-words text-muted-foreground">{b.body}</span>}
                      <span className="block text-xs text-muted-foreground">{neZaman(b.created_at)}</span>
                    </span>
                    {!b.read_at && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-highlight" aria-label="Yeni" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
