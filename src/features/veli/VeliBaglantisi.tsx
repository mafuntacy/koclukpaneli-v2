import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";

/** Koçun veliye göndereceği gizli bağlantı. */
export function VeliBaglantisi({ ogrenciId }: { ogrenciId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ["veli-baglantisi", ogrenciId];
  const [kopyalandi, setKopyalandi] = useState(false);
  const [sor, setSor] = useState<"yenile" | "kapat" | null>(null);
  const { data, error, isPending } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("parent_links").select("token").eq("student_id", ogrenciId).maybeSingle();
      if (error) throw error;
      return data as { token: string } | null;
    },
  });
  const islem = useMutation({
    mutationFn: async (tur: "ac" | "yenile" | "kapat") => {
      const tablo = supabase.from("parent_links");
      const { error } = await (tur === "ac" ? tablo.insert({ student_id: ogrenciId })
        : tur === "yenile" ? tablo.update({ token: crypto.randomUUID() }).eq("student_id", ogrenciId)
        : tablo.delete().eq("student_id", ogrenciId));
      if (error) throw error;
    },
    onSuccess: () => { setSor(null); setKopyalandi(false); return queryClient.invalidateQueries({ queryKey }); },
  });
  const adres = data && `${window.location.origin}/veli/${data.token}`;
  const hata = error ?? islem.error;

  return (
    <Card title="Veli bağlantısı" icon={Users}>
      <p className="mb-3 text-sm text-muted-foreground">Veli, giriş yapmadan haftalık görevleri, ödevleri ve son deneme netlerini görür. Notların ve telefon bilgileri görünmez.</p>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {!isPending && !error && !adres && <Button disabled={islem.isPending} onClick={() => islem.mutate("ac")}>Bağlantı oluştur</Button>}
      {adres && (
        <div className="grid gap-3">
          <Input readOnly aria-label="Veli bağlantısı adresi" value={adres} onFocus={(e) => e.target.select()} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigator.clipboard.writeText(adres).then(() => setKopyalandi(true), () => setKopyalandi(false))}>{kopyalandi ? "Kopyalandı" : "Kopyala"}</Button>
            <a className={buttonVariants({ variant: "outline" })} target="_blank" rel="noreferrer"
              href={`https://wa.me/?text=${encodeURIComponent(`Öğrencimizin haftalık çalışma özeti: ${adres}`)}`}>WhatsApp ile gönder</a>
            <Button variant="ghost" onClick={() => setSor("yenile")}>Yenile</Button>
            <Button variant="ghost" onClick={() => setSor("kapat")}>Kapat</Button>
          </div>
          {sor && (
            <div className="grid gap-2 text-sm">
              <p>{sor === "yenile" ? "Yeni bağlantı oluşur, veliye gönderdiğin eskisi artık açılmaz." : "Veli artık özeti göremez."}</p>
              <div className="flex gap-2">
                <Button disabled={islem.isPending} onClick={() => islem.mutate(sor)}>{sor === "yenile" ? "Evet, yenile" : "Evet, kapat"}</Button>
                <Button variant="ghost" onClick={() => setSor(null)}>Vazgeç</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
