import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, FolderOpen, Upload } from "lucide-react";
import { Bos, Card, Hata, Yukleniyor } from "@/components/ui/card";
import { SilDugmesi } from "@/components/ui/sil";
import { buttonVariants } from "@/components/ui/button";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { cn, hataMetni } from "@/lib/utils";
import { boyutYaz, dosyaYukle, KOVA, type Dosya } from "./dosya";

/** Koç PDF ekler, öğrenci açar. */
export function Dosyalar({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["dosyalar", ogrenci.id];
  const dosyalar = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_files").select("id, title, path, size, created_at").eq("student_id", ogrenci.id).order("created_at", { ascending: false });
      if (error) throw error;
      const liste = data as Dosya[];
      if (!liste.length) return [];
      // Bağlantılar bir saat geçerlidir ve hazır durur: telefonlar sonradan açılan pencereyi engeller.
      const imza = await supabase.storage.from(KOVA).createSignedUrls(liste.map((d) => d.path), 3600);
      if (imza.error) throw imza.error;
      const adres = new Map(imza.data.map((i) => [i.path, i.signedUrl]));
      return liste.map((d) => ({ ...d, adres: adres.get(d.path) }));
    },
    refetchInterval: 50 * 60_000,
  });
  const yenile = () => queryClient.invalidateQueries({ queryKey });
  const ekle = useMutation({ mutationFn: async (secilen: File[]) => { for (const d of secilen) await dosyaYukle(ogrenci.id, d); }, onSettled: yenile });
  const sil = useMutation({
    mutationFn: async (d: Dosya) => {
      const depo = await supabase.storage.from(KOVA).remove([d.path]);
      if (depo.error) throw depo.error;
      const { error } = await supabase.from("student_files").delete().eq("id", d.id);
      if (error) throw error;
    },
    onSettled: yenile,
  });
  const hata = dosyalar.error ?? ekle.error ?? sil.error;
  return (
    <Card title="Dosyalar" icon={FolderOpen} alt={koc ? "Eklediğin PDF'leri öğrenci de görür" : "Koçunun senin için eklediği PDF'ler"}
      action={koc && (
        <label className={cn(buttonVariants({ variant: "default" }), "cursor-pointer focus-within:ring-2 focus-within:ring-ring", ekle.isPending && "pointer-events-none opacity-50")}>
          <Upload /> {ekle.isPending ? "Yükleniyor" : "PDF ekle"}
          <input type="file" accept="application/pdf,.pdf" multiple className="sr-only" disabled={ekle.isPending} onChange={(e) => { const s = [...(e.target.files ?? [])]; e.target.value = ""; if (s.length) ekle.mutate(s); }} />
        </label>
      )}>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {dosyalar.isPending && <Yukleniyor />}
      {dosyalar.data?.length === 0 && <Bos>{koc ? "Bu öğrenciye henüz dosya eklemedin." : "Koçun henüz dosya eklemedi."}</Bos>}
      <ul className="divide-y">
        {dosyalar.data?.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-2 py-2.5">
            <a href={d.adres ?? undefined} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 basis-48 items-center gap-3 hover:text-primary">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><FileText className="size-5" aria-hidden /></span>
              <span className="min-w-0"><span className="block font-semibold wrap-anywhere">{d.title}</span><span className="block text-sm text-muted-foreground">{new Date(d.created_at).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" })}, {boyutYaz(d.size)}</span></span>
            </a>
            {koc && <SilDugmesi bekliyor={sil.isPending} sil={() => sil.mutate(d)} />}
          </li>
        ))}
      </ul>
    </Card>
  );
}
