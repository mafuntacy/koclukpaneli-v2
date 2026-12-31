import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Hata } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import { cn, hataMetni } from "@/lib/utils";
import { cihazAcik, cihazDestegi, cihaziAc, cihaziKapat } from "./cihaz";

type Durum = { push_key: string | null; email_ready: boolean; email: boolean; cihaz: boolean };

function useBildirimAyari(uid: string) {
  const queryClient = useQueryClient();
  const queryKey = ["bildirim-ayari", uid];
  const ayar = useQuery({
    queryKey,
    queryFn: async () => {
      const [{ data, error }, cihaz] = await Promise.all([supabase.rpc("notification_status"), cihazAcik()]);
      if (error) throw error;
      return { ...(data as Omit<Durum, "cihaz">), cihaz };
    },
  });
  const degistir = useMutation({
    mutationFn: async (v: { cihaz: boolean } | { email: boolean }) => {
      if ("cihaz" in v) return v.cihaz ? cihaziAc(ayar.data!.push_key!) : cihaziKapat();
      const { error } = await supabase.from("notification_settings").upsert({ user_id: uid, email: v.email });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
  return { ayar, degistir };
}

function Anahtar({ ad, alt, acik, bekliyor, degis }: { ad: string; alt: string; acik: boolean; bekliyor: boolean; degis: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={acik} disabled={bekliyor} onClick={degis} className="flex w-full items-center gap-3 py-2 text-left disabled:opacity-60">
      <span className="min-w-0 flex-1 text-sm"><span className="block font-semibold">{ad}</span><span className="block text-muted-foreground">{alt}</span></span>
      <span aria-hidden className={cn("flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors", acik ? "justify-end bg-primary" : "bg-input")}><span className="size-5 rounded-full bg-white shadow" /></span>
    </button>
  );
}

/** Zil menüsündeki telefon ve e-posta seçenekleri. */
export function BildirimAyarlari({ uid }: { uid: string }) {
  const { ayar, degistir } = useBildirimAyari(uid);
  const dene = useMutation({ mutationFn: async () => { const { error } = await supabase.rpc("send_test_notification"); if (error) throw error; } });
  const destek = cihazDestegi();
  const d = ayar.data;
  const hata = ayar.error ?? degistir.error ?? dene.error;
  if (!d && !hata) return null;
  return (
    <div className="border-b bg-muted/40 px-4 py-2">
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {d?.push_key && destek === "var" && <Anahtar ad="Bu cihaza bildirim gönder" alt={d.cihaz ? "Açık, site kapalıyken de gelir" : "Yeni ödev, program ve hatırlatmalar"} acik={d.cihaz} bekliyor={degistir.isPending} degis={() => degistir.mutate({ cihaz: !d.cihaz })} />}
      {destek === "ana-ekrana-ekle" && <IphoneTarifi />}
      {destek === "engelli" && <p className="py-2 text-sm text-muted-foreground">Bu tarayıcıda bildirim engellenmiş. Tarayıcının site ayarlarından izin verirsen buradan açabilirsin.</p>}
      {d?.email_ready && <Anahtar ad="E-postayla da gönder" alt="Ödev, program ve deneme haberleri" acik={d.email} bekliyor={degistir.isPending} degis={() => degistir.mutate({ email: !d.email })} />}
      {d?.cihaz && <Button size="sm" variant="outline" className="mb-2" disabled={dene.isPending || dene.isSuccess} onClick={() => dene.mutate()}>{dene.isSuccess ? "Gönderildi, bir dakika içinde gelir" : "Deneme bildirimi gönder"}</Button>}
    </div>
  );
}

const IphoneTarifi = () => <p className="py-2 text-sm text-muted-foreground">iPhone'da bildirim almak için: Safari'de <b>Paylaş</b> düğmesine bas, <b>Ana Ekrana Ekle</b>'yi seç. Sonra siteyi ana ekrandaki simgeden açıp bildirimi buradan aç.</p>;

const DAVET = "bildirim-daveti-kapali";

/** Bildirimi henüz açmamış kişiye bir kez gösterilir. */
export function BildirimDaveti({ uid }: { uid: string }) {
  const [kapali, setKapali] = useState(() => localStorage.getItem(DAVET) === "1");
  const { ayar, degistir } = useBildirimAyari(uid);
  const destek = cihazDestegi();
  if (kapali || !ayar.data?.push_key || ayar.data.cihaz || (destek !== "var" && destek !== "ana-ekrana-ekle")) return null;
  const kapat = () => { localStorage.setItem(DAVET, "1"); setKapali(true); };
  return (
    <section aria-label="Bildirim daveti" className="flex items-start gap-3 rounded-2xl border border-highlight bg-highlight/10 p-4">
      <BellRing className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Haberler telefonuna gelsin</p>
        {destek === "var" ? <p className="text-sm text-muted-foreground">Site kapalıyken de yeni gelişmeleri ve hatırlatmaları görürsün.</p> : <IphoneTarifi />}
        {degistir.error && <Hata>{hataMetni(degistir.error)}</Hata>}
        {destek === "var" && <Button size="sm" className="mt-2" disabled={degistir.isPending} onClick={() => degistir.mutate({ cihaz: true })}>Bildirimleri aç</Button>}
      </div>
      <Button size="icon" variant="ghost" aria-label="Daveti kapat" onClick={kapat}><X /></Button>
    </section>
  );
}
