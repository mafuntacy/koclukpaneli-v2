import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bos, Card, Etiket, Hata, Yukleniyor } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { SilDugmesi } from "@/components/ui/sil";
import { useDenemeler } from "@/features/denemeler/useDenemeler";
import { DersKonuAlanlari } from "@/features/konular/DersKonuAlanlari";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { sayiYaDaBos, sonucYaz } from "@/features/program/program";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle, gunYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { OdevOnerileri } from "./OdevOnerileri";
import { useOdevler, type Odev } from "./useOdevler";

/** koc: ödev verir ve düzenler. Öğrenci son güne kadar teslim eder, sonucunu değiştirebilir. */
export function Odevler({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["odevler", ogrenci.id];
  const [form, setForm] = useState<{ odev: Odev | null } | null>(null);
  const odevler = useOdevler(ogrenci.id);
  const yenile = () => queryClient.invalidateQueries({ queryKey });

  if (form) return <OdevFormu ogrenci={ogrenci} odev={form.odev} kapat={() => setForm(null)} bitti={async () => { await yenile(); setForm(null); }} />;
  if (odevler.isPending) return <Yukleniyor />;
  if (odevler.error) return <Hata>{hataMetni(odevler.error)}</Hata>;
  // Açık ödevlerde en yakın teslim günü üstte durur.
  const acik = odevler.data.filter((o) => o.due_date >= bugun()).reverse();
  const gecmis = odevler.data.filter((o) => o.due_date < bugun());
  const satir = (o: Odev) => <OdevSatiri key={o.id} odev={o} koc={koc} yenile={yenile} duzenle={() => setForm({ odev: o })} />;

  return (
    <div className="grid gap-4">
    {koc && <KocOnerileri ogrenciId={ogrenci.id} odevler={odevler.data} />}
    <Card title="Ödevler" icon={BookOpenCheck} action={koc && <Button onClick={() => setForm({ odev: null })}><Plus /> Ödev ver</Button>}>
      {acik.length === 0 && <Bos>Süresi devam eden ödev yok.</Bos>}
      <ul className="divide-y">{acik.map(satir)}</ul>
      {gecmis.length > 0 && (
        <details className="mt-3 border-t pt-3">
          <summary className="flex items-center gap-2 font-semibold">Geçmiş ödevler <span className="flex-1 text-sm font-normal text-muted-foreground">{gecmis.filter((o) => o.submitted_at).length}/{gecmis.length} teslim edildi</span><ChevronDown className="size-4" aria-hidden /></summary>
          <ul className="divide-y">{gecmis.map(satir)}</ul>
        </details>
      )}
    </Card>
    </div>
  );
}

function KocOnerileri({ ogrenciId, odevler }: { ogrenciId: string; odevler: Odev[] }) {
  const denemeler = useDenemeler(ogrenciId);
  if (denemeler.error) return <Hata>{hataMetni(denemeler.error)}</Hata>;
  return denemeler.data ? <OdevOnerileri ogrenciId={ogrenciId} denemeler={denemeler.data} odevler={odevler} /> : null;
}

function OdevSatiri({ odev: o, koc, yenile, duzenle }: { odev: Odev; koc: boolean; yenile: () => Promise<unknown>; duzenle: () => void }) {
  const [acik, setAcik] = useState(false);
  const suresiVar = o.due_date >= bugun();
  const teslim = useMutation({
    mutationFn: async (f: FormData) => {
      const { error } = await supabase.rpc("submit_homework", { _id: o.id, _solved: Number(f.get("soru")), _minutes: sayiYaDaBos(f.get("dakika")) });
      if (error) throw error;
    },
    onSuccess: async () => { await yenile(); setAcik(false); },
  });
  const sil = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("homework").delete().eq("id", o.id);
      if (error) throw error;
    },
    onSuccess: yenile,
  });
  const hata = teslim.error ?? sil.error;
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{o.subject}: {o.topic}</p>
          <p className="text-sm text-muted-foreground">{o.target_count && `${o.target_count} soru · `}Son gün: {gunYaz(o.due_date)}</p>
          {o.note && <p className="text-sm">Not: {o.note}</p>}
          {o.submitted_at && sonucYaz(o) && <p className="text-sm text-primary">{sonucYaz(o)}</p>}
        </div>
        <Etiket renk={o.submitted_at ? "iyi" : suresiVar ? "vurgu" : "kotu"}>{o.submitted_at ? "Teslim edildi" : suresiVar ? "Bekliyor" : "Teslim edilmedi"}</Etiket>
      </div>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {koc && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="outline" onClick={duzenle}>Düzenle</Button>
          <SilDugmesi bekliyor={sil.isPending} sil={() => sil.mutate()} />
        </div>
      )}
      {!koc && suresiVar && !acik && <Button className="mt-2" variant={o.submitted_at ? "outline" : "default"} onClick={() => setAcik(true)}>{o.submitted_at ? "Sonucu değiştir" : "Teslim et"}</Button>}
      {!koc && acik && (
        <form className="mt-2 grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); teslim.mutate(new FormData(e.currentTarget)); }}>
          <Field label="Çözdüğüm soru"><Input name="soru" type="number" inputMode="numeric" required min={0} max={5000} defaultValue={o.submitted_at ? o.solved ?? "" : ""} /></Field>
          <Field label="Süre (dakika)"><Input name="dakika" type="number" inputMode="numeric" min={0} max={10000} defaultValue={o.minutes || ""} /></Field>
          <div className="col-span-2 flex gap-2">
            <Button type="submit" disabled={teslim.isPending}>Kaydet</Button>
            <Button variant="ghost" onClick={() => setAcik(false)}>Vazgeç</Button>
          </div>
        </form>
      )}
    </li>
  );
}

function OdevFormu({ ogrenci, odev, kapat, bitti }: { ogrenci: Ogrenci; odev: Odev | null; kapat: () => void; bitti: () => Promise<void> }) {
  const kaydet = useMutation({
    mutationFn: async (f: FormData) => {
      const satir = {
        subject: String(f.get("ders")).trim(), topic: String(f.get("konu")).trim(), due_date: String(f.get("tarih")),
        target_count: sayiYaDaBos(f.get("hedef")), note: String(f.get("not")).trim() || null,
      };
      const { error } = await (odev
        ? supabase.from("homework").update(satir).eq("id", odev.id)
        : supabase.from("homework").insert({ ...satir, student_id: ogrenci.id }));
      if (error) throw error;
    },
    onSuccess: bitti,
  });
  return (
    <Card title={odev ? "Ödevi düzenle" : "Ödev ver"}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); kaydet.mutate(new FormData(e.currentTarget)); }}>
        <DersKonuAlanlari ogrenci={ogrenci} ders={odev?.subject} konu={odev?.topic} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Soru sayısı (isteğe bağlı)"><Input name="hedef" type="number" inputMode="numeric" min={1} max={5000} defaultValue={odev?.target_count ?? ""} /></Field>
          <Field label="Son teslim günü"><Input name="tarih" type="date" required min={odev ? undefined : bugun()} defaultValue={odev?.due_date ?? gunEkle(bugun(), 7)} /></Field>
        </div>
        <Field label="Not (isteğe bağlı)"><Input name="not" maxLength={500} defaultValue={odev?.note ?? ""} /></Field>
        {kaydet.error && <Hata>{hataMetni(kaydet.error)}</Hata>}
        <div className="flex gap-2">
          <Button type="submit" disabled={kaydet.isPending}>Kaydet</Button>
          <Button variant="outline" onClick={kapat}>Vazgeç</Button>
        </div>
      </form>
    </Card>
  );
}
