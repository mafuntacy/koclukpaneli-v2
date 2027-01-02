import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, CalendarCheck2, Clock3, Flame, ListChecks, Settings2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata, Sayi, Yukleniyor } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { netYaz } from "@/features/denemeler/sonuc";
import { useDenemeler } from "@/features/denemeler/useDenemeler";
import { SINAVLAR, SINIFLAR, type Ogrenci } from "@/features/ogrenciler/sinavlar";
import { sayiYaDaBos } from "@/features/program/program";
import { useSayilar } from "@/features/rozetler/rozet";
import { BasvuruKarti } from "@/features/sayac/BasvuruKarti";
import { SezonDaveti } from "@/features/sezon/SezonDaveti";
import { VeliBaglantisi } from "@/features/veli/VeliBaglantisi";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { Hedefler } from "./Hedefler";
import { useHedef, type Hedef } from "./veriler";

/** Koçun öğrenci sayfasındaki ilk sekme. */
export function KocOzeti({ ogrenci }: { ogrenci: Ogrenci }) {
  const sayilar = useSayilar(ogrenci.id);
  const denemeler = useDenemeler(ogrenci.id);
  const s = sayilar.data;
  const hata = sayilar.error ?? denemeler.error;
  return (
    <div className="grid gap-4">
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
        <Sayi icon={Flame} deger={s?.streak ?? "…"} ad="gün seri" renk="vurgu" />
        <Sayi icon={ListChecks} deger={s?.week_solved ?? "…"} ad="son 7 günde soru" />
        <Sayi icon={CalendarCheck2} deger={s?.tasks_done ?? "…"} ad="biten görev" renk="iyi" />
        <Sayi icon={BookOpenCheck} deger={s?.homework_done ?? "…"} ad="teslim edilen ödev" renk="iyi" />
        <Sayi icon={Clock3} deger={s ? `${netYaz(Math.round(s.minutes / 6) / 10)} sa` : "…"} ad="toplam çalışma" />
      </div>
      <SezonDaveti adres={`/koc/ogrenci/${ogrenci.id}/sezon`} koc />
      <Hedefler ogrenci={ogrenci} denemeler={denemeler.data ?? []} baslik="Hedefler" />
      <BasvuruKarti ogrenci={ogrenci} koc />
      <BilgiFormu ogrenci={ogrenci} />
      <VeliBaglantisi ogrenciId={ogrenci.id} />
    </div>
  );
}

function BilgiFormu({ ogrenci }: { ogrenci: Ogrenci }) {
  const [acik, setAcik] = useState(false);
  const hedef = useHedef(ogrenci.id);
  return (
    <Card title="Bilgiler ve hedefler" icon={Settings2} alt="Ad, sınıf, alan, hedef netler ve lig ayarı" action={<Button size="sm" variant="outline" aria-expanded={acik} onClick={() => setAcik(!acik)}>{acik ? "Kapat" : "Düzenle"}</Button>}>
      {acik && (hedef.error ? <Hata>{hataMetni(hedef.error)}</Hata> : hedef.data ? <Form ogrenci={ogrenci} hedef={hedef.data} bitti={() => setAcik(false)} /> : <Yukleniyor />)}
    </Card>
  );
}

function Form({ ogrenci, hedef: h, bitti }: { ogrenci: Ogrenci; hedef: Hedef; bitti: () => void }) {
  const queryClient = useQueryClient();
  const kaydet = useMutation({
    mutationFn: async (f: FormData) => {
      const metin = (k: string) => String(f.get(k)).trim() || null;
      const { error } = await supabase.from("students").update({
        full_name: metin("ad"), exam_type: metin("sinav"), grade: metin("sinif"),
        target_net: sayiYaDaBos(f.get("net")), tyt_target_net: sayiYaDaBos(f.get("tyt")), ayt_target_net: sayiYaDaBos(f.get("ayt")),
        target_university: metin("okul"), target_department: metin("bolum"), target_score: sayiYaDaBos(f.get("puan")), target_rank: sayiYaDaBos(f.get("sira")),
        league_hidden: f.get("lig") === "on",
      }).eq("id", ogrenci.id);
      if (error) throw error;
    },
    onSuccess: async () => { await queryClient.invalidateQueries(); bitti(); },
  });
  const sayisal = (ad: string, etiket: string, deger: number | null, en: number) =>
    <Field label={etiket}><Input name={ad} type="number" inputMode="decimal" step="any" min={0} max={en} defaultValue={deger ?? ""} /></Field>;
  const alan = ogrenci.exam_type === "EA" || ogrenci.exam_type === "SAY" || ogrenci.exam_type === "SOZ";
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); kaydet.mutate(new FormData(e.currentTarget)); }}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Ad soyad"><Input name="ad" required minLength={2} maxLength={100} defaultValue={ogrenci.full_name} /></Field>
        <Field label="Sınav / alan"><Select name="sinav" defaultValue={ogrenci.exam_type}>{SINAVLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
        <Field label="Sınıf"><Select name="sinif" defaultValue={ogrenci.grade ?? ""}><option value="">Belirtilmedi</option>{SINIFLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
        {sayisal("net", alan ? "Genel hedef net" : `${ogrenci.exam_type} hedef neti`, h.target_net, 200)}
        {sayisal("tyt", "TYT hedef neti", h.tyt_target_net, 120)}
        {sayisal("ayt", "AYT hedef neti", h.ayt_target_net, 80)}
        <Field label="Hedef üniversite ya da okul"><Input name="okul" maxLength={150} defaultValue={h.target_university ?? ""} /></Field>
        <Field label="Hedef bölüm"><Input name="bolum" maxLength={150} defaultValue={h.target_department ?? ""} /></Field>
        {sayisal("puan", "Hedef puan", h.target_score, 600)}
        <Field label="Hedef sıralama"><Input name="sira" type="number" inputMode="numeric" min={1} max={5000000} defaultValue={h.target_rank ?? ""} /></Field>
      </div>
      <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" name="lig" className="size-5 accent-primary" defaultChecked={h.league_hidden} /> Sınıf liginde gösterme (mezun ya da deneme hesabı)</label>
      {kaydet.error && <Hata>{hataMetni(kaydet.error)}</Hata>}
      <div><Button type="submit" disabled={kaydet.isPending}>Kaydet</Button></div>
    </form>
  );
}
