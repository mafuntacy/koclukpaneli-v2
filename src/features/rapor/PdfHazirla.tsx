import { useMutation } from "@tanstack/react-query";
import { Download, FileText, MessageCircle, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Hata } from "@/components/ui/card";
import { hataMetni } from "@/lib/utils";

type Hazir = { dosya: File; adres: string };

/**
 * PDF önce hazırlanır, sonra indirilir ya da paylaşılır: telefonlar paylaşma penceresini
 * yalnızca doğrudan bir dokunuşun ardından açar.
 */
export function PdfHazirla({ hazirla, ad = "PDF hazırla", mesaj, telefon, variant = "default", disabled }: {
  hazirla: () => Promise<File>; ad?: string; mesaj?: string; telefon?: string; variant?: "default" | "outline"; disabled?: boolean;
}) {
  const [hazir, setHazir] = useState<Hazir | null>(null);
  useEffect(() => () => { if (hazir) URL.revokeObjectURL(hazir.adres); }, [hazir]);
  const yap = useMutation({ mutationFn: hazirla, onSuccess: (dosya) => setHazir({ dosya, adres: URL.createObjectURL(dosya) }) });
  const paylas = useMutation({
    mutationFn: async (dosya: File) => {
      try { await navigator.share({ files: [dosya], ...(mesaj && { text: mesaj }) }); } catch (e) { if ((e as Error).name !== "AbortError") throw e; }
    },
  });
  const paylasilir = hazir && Boolean(navigator.canShare?.({ files: [hazir.dosya] }));
  const hata = yap.error ?? paylas.error;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {!hazir && <Button variant={variant} disabled={yap.isPending || disabled} onClick={() => yap.mutate()}><FileText /> {yap.isPending ? "Hazırlanıyor" : ad}</Button>}
        {hazir && <a className={buttonVariants({ variant: "default" })} href={hazir.adres} download={hazir.dosya.name}><Download /> PDF'i indir</a>}
        {hazir && paylasilir && <Button variant="outline" disabled={paylas.isPending} onClick={() => paylas.mutate(hazir.dosya)}><Share2 /> Paylaş</Button>}
        {mesaj && <a className={buttonVariants({ variant: "outline" })} target="_blank" rel="noreferrer" href={`https://wa.me/${telefon ?? ""}?text=${encodeURIComponent(mesaj)}`}><MessageCircle /> {telefon ? "Veliye WhatsApp mesajı" : "WhatsApp mesajı"}</a>}
      </div>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
    </div>
  );
}
