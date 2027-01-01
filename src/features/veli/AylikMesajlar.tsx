import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Avatar, Bos, Card, Etiket, Hata, Yukleniyor } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { siniflar, sinifYaz, useOgrencilerim } from "@/features/ogrenciler/useOgrencilerim";
import { PdfHazirla } from "@/features/rapor/PdfHazirla";
import { aralikBul, aralikKaydir, kayitVar, raporlariGetir, veliMesaji, waTelefon, type Aralik, type Rapor } from "@/features/rapor/rapor";
import { supabase } from "@/lib/supabase";
import { bugun } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";

/** Her ayın veli mesajları hazır gelir; koç gözden geçirip WhatsApp'tan kendisi gönderir. */
export function AylikMesajlar() {
  // Ay bitince açılan ilk rapor biten ayınkidir.
  const [ay, setAy] = useState(() => aralikKaydir(aralikBul("ay", bugun()), -1));
  const ogrenciler = useOgrencilerim();
  const liste = siniflar((ogrenciler.data ?? []).filter((o) => !o.league_hidden)).flatMap(([, l]) => l);
  const idler = liste.map((o) => o.id);
  const raporlar = useQuery({ queryKey: ["raporlar", idler, ay.bas, ay.son], enabled: idler.length > 0, queryFn: () => raporlariGetir(liste, ay) });
  const telefonlar = useQuery({
    queryKey: ["veli-telefonlari", idler],
    enabled: idler.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_contacts").select("student_id, parent_phone").in("student_id", idler);
      if (error) throw error;
      return new Map(data.map((t) => [t.student_id as string, waTelefon(t.parent_phone)]));
    },
  });
  const gonderilen = useQuery({
    queryKey: ["veli-mesajlari", idler, ay.bas],
    enabled: idler.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("parent_messages").select("student_id").eq("month", ay.bas).in("student_id", idler);
      if (error) throw error;
      return new Set(data.map((t) => t.student_id as string));
    },
  });
  const hazir = raporlar.data && telefonlar.data && gonderilen.data;
  const dolu = (raporlar.data ?? []).filter((r) => kayitVar(r, ay)), bos = (raporlar.data ?? []).filter((r) => !kayitVar(r, ay));
  const hata = ogrenciler.error ?? raporlar.error ?? telefonlar.error ?? gonderilen.error;
  return (
    <div className="grid gap-4">
      <div className="koyu-zemin rounded-3xl p-5 shadow-soft">
        <Link to="/koc" className="inline-flex items-center gap-1 text-sm font-semibold opacity-85 hover:opacity-100"><ChevronLeft className="size-4" aria-hidden /> Öğrencilerim</Link>
        <h1 className="mt-2 text-2xl font-extrabold">Aylık veli mesajları</h1>
        <p className="text-sm opacity-85">Mesajı gözden geçir, istersen değiştir, WhatsApp'tan gönder</p>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-2xl border bg-card p-1.5 shadow-soft">
        <Button variant="outline" size="icon" aria-label="Önceki ay" onClick={() => setAy(aralikKaydir(ay, -1))}><ChevronLeft /></Button>
        <p className="font-display text-center font-bold">{ay.ad}{hazir && dolu.length > 0 && <span className="block text-sm font-normal text-muted-foreground">{dolu.filter((r) => gonderilen.data.has(r.ogrenci.id)).length}/{dolu.length} gönderildi</span>}</p>
        <Button variant="outline" size="icon" aria-label="Sonraki ay" disabled={ay.son >= bugun()} onClick={() => setAy(aralikKaydir(ay, 1))}><ChevronRight /></Button>
      </div>
      {ay.son >= bugun() && <p className="text-sm text-muted-foreground">Bu ay henüz bitmedi, mesajlar bugüne kadarki kayıtları içerir.</p>}
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {!hata && !hazir && (ogrenciler.isPending || idler.length > 0) && <Yukleniyor />}
      {ogrenciler.data && idler.length === 0 && <Bos>Henüz öğrenci eklemedin.</Bos>}
      {hazir && dolu.length === 0 && <Bos>Bu ay kayıtlı çalışma yok.</Bos>}
      {hazir && dolu.map((r) => <Mesaj key={`${r.ogrenci.id}${ay.bas}`} rapor={r} ay={ay} telefon={telefonlar.data.get(r.ogrenci.id) ?? ""} gonderildi={gonderilen.data.has(r.ogrenci.id)} />)}
      {hazir && bos.length > 0 && dolu.length > 0 && <p className="text-sm text-muted-foreground">Bu ay kaydı olmadığı için mesajı hazırlanmayanlar: {bos.map((r) => r.ogrenci.full_name).join(", ")}</p>}
    </div>
  );
}

function Mesaj({ rapor, ay, telefon, gonderildi }: { rapor: Rapor; ay: Aralik; telefon: string; gonderildi: boolean }) {
  const queryClient = useQueryClient();
  const { id, full_name } = rapor.ogrenci;
  const [metin, setMetin] = useState(() => veliMesaji(rapor, ay));
  const isaretle = useMutation({
    mutationFn: async (gitti: boolean) => {
      const tablo = supabase.from("parent_messages");
      const { error } = await (gitti ? tablo.upsert({ student_id: id, month: ay.bas }) : tablo.delete().eq("student_id", id).eq("month", ay.bas));
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["veli-mesajlari"] }),
  });
  const kaydet = useMutation({
    mutationFn: async (numara: string) => {
      if (!/^905\d{9}$/.test(waTelefon(numara))) throw new Error("Cep telefonunu 05xx xxx xx xx biçiminde yaz.");
      const { error } = await supabase.from("student_contacts").upsert({ student_id: id, parent_phone: numara.trim() });
      if (error) throw error;
    },
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ["veli-telefonlari"] }), queryClient.invalidateQueries({ queryKey: ["veli-telefonu", id] })]),
  });
  const hata = isaretle.error ?? kaydet.error;
  return (
    <Card>
      <div className="grid gap-3">
        <div className="flex items-center gap-3">
          <Avatar ad={full_name} />
          <div className="min-w-0 flex-1"><h2 className="font-bold">{full_name}</h2><p className="text-sm text-muted-foreground">{sinifYaz(rapor.ogrenci)}</p></div>
          {gonderildi && <Etiket renk="iyi"><Check aria-hidden /> Gönderildi</Etiket>}
        </div>
        <Textarea aria-label={`${full_name} için mesaj`} className="field-sizing-content min-h-48" value={metin} onChange={(e) => setMetin(e.target.value)} />
        {!telefon && (
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); kaydet.mutate(String(new FormData(e.currentTarget).get("telefon"))); }}>
            <div className="flex-1"><Field label="Veli telefonu kayıtlı değil"><Input name="telefon" type="tel" required placeholder="05xx xxx xx xx" /></Field></div>
            <Button type="submit" variant="outline" disabled={kaydet.isPending}><Phone /> Kaydet</Button>
          </form>
        )}
        <div className="flex flex-wrap items-start gap-2">
          <a className={buttonVariants({ variant: gonderildi ? "outline" : "default" })} target="_blank" rel="noreferrer" onClick={() => isaretle.mutate(true)}
            href={`https://wa.me/${telefon}?text=${encodeURIComponent(metin)}`}><MessageCircle /> {telefon ? "WhatsApp'tan gönder" : "WhatsApp'ta kişi seç"}</a>
          <PdfHazirla variant="outline" hazirla={async () => (await import("@/features/rapor/pdf")).raporPdf([rapor], ay)} />
          {gonderildi && <Button variant="ghost" disabled={isaretle.isPending} onClick={() => isaretle.mutate(false)}>Gönderilmedi yap</Button>}
        </div>
        {hata && <Hata>{hataMetni(hata)}</Hata>}
      </div>
    </Card>
  );
}
