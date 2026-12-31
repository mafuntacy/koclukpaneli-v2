import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { SilDugmesi } from "@/components/ui/sil";
import { DersKonuAlanlari } from "@/features/konular/DersKonuAlanlari";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { sayiYaDaBos, sonucYaz } from "@/features/program/program";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle, gunYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";

type Odev = {
  id: string; subject: string; topic: string; target_count: number | null; due_date: string; note: string | null;
  solved: number | null; minutes: number | null; submitted_at: string | null;
};

/** koc: ödev verir ve düzenler. Öğrenci son güne kadar teslim eder, sonucunu değiştirebilir. */
export function Odevler({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["odevler", ogrenci.id];
  const [form, setForm] = useState<{ odev: Odev | null } | null>(null);
  const odevler = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("homework").select("id, subject, topic, target_count, due_date, note, solved, minutes, submitted_at")
        .eq("student_id", ogrenci.id).order("due_date", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Odev[];
    },
  });
  const yenile = () => queryClient.invalidateQueries({ queryKey });

  if (form) return <OdevFormu ogrenci={ogrenci} odev={form.odev} kapat={() => setForm(null)} bitti={async () => { await yenile(); setForm(null); }} />;
  if (odevler.isPending) return <p>Yükleniyor…</p>;
  if (odevler.error) return <Hata>{hataMetni(odevler.error)}</Hata>;
  // Açık ödevlerde en yakın teslim günü üstte durur.
  const acik = odevler.data.filter((o) => o.due_date >= bugun()).reverse();
  const gecmis = odevler.data.filter((o) => o.due_date < bugun());
  const satir = (o: Odev) => <OdevSatiri key={o.id} odev={o} koc={koc} yenile={yenile} duzenle={() => setForm({ odev: o })} />;

  return (
    <Card title="Ödevler">
      {koc && <Button className="mb-3" onClick={() => setForm({ odev: null })}>Ödev ver</Button>}
      {acik.length === 0 && <p className="text-sm text-muted-foreground">Süresi devam eden ödev yok.</p>}
      <ul className="divide-y">{acik.map(satir)}</ul>
      {gecmis.length > 0 && (
        <details className="mt-3 border-t pt-3">
          <summary className="cursor-pointer font-medium">Geçmiş ödevler <span className="text-sm font-normal text-muted-foreground">({gecmis.filter((o) => o.submitted_at).length}/{gecmis.length} teslim edildi)</span></summary>
          <ul className="divide-y">{gecmis.map(satir)}</ul>
        </details>
      )}
    </Card>
  );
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
          <p className="font-medium">{o.subject}: {o.topic}</p>
          <p className="text-sm text-muted-foreground">{o.target_count && `${o.target_count} soru · `}Son gün: {gunYaz(o.due_date)}</p>
          {o.note && <p className="text-sm">Not: {o.note}</p>}
          {o.submitted_at && sonucYaz(o) && <p className="text-sm text-primary">{sonucYaz(o)}</p>}
        </div>
        <span className={`shrink-0 text-sm ${o.submitted_at ? "font-medium text-primary" : suresiVar ? "text-muted-foreground" : "text-destructive"}`}>
          {o.submitted_at ? "Teslim edildi" : suresiVar ? "Bekliyor" : "Teslim edilmedi"}
        </span>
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
