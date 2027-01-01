import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, Etiket, Hata, type Renk } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle, gunYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { denemeTurleri, TUR_ADI } from "./bolumler";
import { CikmisIpucu, CikmisPdf } from "./CikmisPdf";
import type { Deneme } from "./sonuc";
import { takvimDurumu, type TakvimDenemesi } from "./takvim";

const DURUM: Record<ReturnType<typeof takvimDurumu>, [string, Renk]> = {
  cozuldu: ["Çözüldü", "iyi"], cozulmedi: ["Çözülmedi", "kotu"], yaklasiyor: ["Yaklaşıyor", "ana"], bekliyor: ["Sonuç bekleniyor", "vurgu"],
};

/** Koç deneme planlar; öğrenci günü gelen denemeyi "çözdüm" diye işaretler. */
export function DenemeTakvimi({ ogrenci, koc, denemeler }: { ogrenci: Ogrenci; koc: boolean; denemeler: Deneme[] }) {
  const queryClient = useQueryClient();
  const [ad, setAd] = useState("");
  const queryKey = ["deneme-takvimi", ogrenci.id];
  const takvim = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("exam_schedule").select("id, exam_date, kind, name, coach_status, marked_solved").eq("student_id", ogrenci.id).order("exam_date");
      if (error) throw error;
      return data as TakvimDenemesi[];
    },
  });
  const yenile = () => queryClient.invalidateQueries({ queryKey });
  const islem = useMutation({
    mutationFn: async (v: { tur: "isaret"; id: string; cozuldu: boolean } | { tur: "durum"; id: string; durum: string | null } | { tur: "sil"; id: string } | { tur: "ekle"; form: FormData }) => {
      const tablo = supabase.from("exam_schedule");
      const { error } = await (v.tur === "isaret" ? supabase.rpc("mark_scheduled_exam", { _id: v.id, _solved: v.cozuldu })
        : v.tur === "durum" ? tablo.update({ coach_status: v.durum }).eq("id", v.id)
        : v.tur === "sil" ? tablo.delete().eq("id", v.id)
        : tablo.insert({ student_id: ogrenci.id, exam_date: String(v.form.get("tarih")), kind: String(v.form.get("tur")), name: String(v.form.get("ad")).trim() }));
      if (error) throw error;
    },
    onSuccess: yenile,
  });
  if (takvim.isPending || (!koc && !takvim.data?.length)) return null;
  const hepsi = takvim.data ?? [];
  const yakin = hepsi.filter((t) => t.exam_date >= gunEkle(bugun(), -7));
  const eski = hepsi.filter((t) => t.exam_date < gunEkle(bugun(), -7)).reverse();
  const hata = takvim.error ?? islem.error;
  const satir = (t: TakvimDenemesi) => {
    const durum = takvimDurumu(t, denemeler, bugun());
    return (
      <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
        <div className="min-w-0 flex-1 basis-40"><p className="font-semibold">{t.name}</p><p className="text-sm text-muted-foreground">{t.kind} · {gunYaz(t.exam_date)}</p></div>
        <Etiket renk={DURUM[durum][1]}>{DURUM[durum][0]}</Etiket>
        <CikmisPdf ad={t.name} anahtar={koc || t.exam_date <= bugun()} />
        {koc && (
          <>
            <Select className="h-9 w-32" aria-label={`${t.name} durumu`} value={t.coach_status ?? ""} onChange={(e) => islem.mutate({ tur: "durum", id: t.id, durum: e.target.value || null })}>
              <option value="">Otomatik</option><option value="solved">Çözüldü</option><option value="missed">Çözülmedi</option>
            </Select>
            <Button size="icon" variant="ghost" aria-label={`${t.name} denemesini takvimden sil`} disabled={islem.isPending} onClick={() => islem.mutate({ tur: "sil", id: t.id })}><Trash2 /></Button>
          </>
        )}
        {!koc && !t.coach_status && t.exam_date <= bugun() && (t.marked_solved || durum !== "cozuldu") && (
          <Button size="sm" variant={t.marked_solved ? "ghost" : "outline"} disabled={islem.isPending} onClick={() => islem.mutate({ tur: "isaret", id: t.id, cozuldu: !t.marked_solved })}>{t.marked_solved ? "İşareti kaldır" : "Çözdüm"}</Button>
        )}
      </li>
    );
  };
  return (
    <Card title={koc ? "Deneme takvimi" : "Deneme takvimim"} icon={CalendarClock} alt="Sonucu üç gün içinde girilmeyen deneme çözülmedi sayılır">
      {koc && (
        <form className="mb-3 grid items-end gap-3 sm:grid-cols-[auto_auto_1fr_auto]" onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          const f = e.currentTarget;
          islem.mutate({ tur: "ekle", form: new FormData(f) }, { onSuccess: () => { f.reset(); setAd(""); } });
        }}>
          <Field label="Tarih"><Input name="tarih" type="date" required defaultValue={bugun()} /></Field>
          <Field label="Tür"><Select name="tur">{denemeTurleri(ogrenci.exam_type).map((t) => <option key={t}>{TUR_ADI[t]}</option>)}</Select></Field>
          <Field label="Deneme adı"><Input name="ad" required maxLength={150} onChange={(e) => setAd(e.target.value)} /></Field>
          <Button type="submit" className="h-11" disabled={islem.isPending}>Ekle</Button>
          <div className="empty:hidden sm:col-span-full"><CikmisIpucu ad={ad} /></div>
        </form>
      )}
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {yakin.length === 0 && <p className="text-sm text-muted-foreground">Yaklaşan deneme yok.</p>}
      <ul className="divide-y">{yakin.map(satir)}</ul>
      {eski.length > 0 && <details className="mt-2 border-t pt-3"><summary className="text-sm font-semibold text-primary">Eski denemeler ({eski.length})</summary><ul className="divide-y">{eski.map(satir)}</ul></details>}
    </Card>
  );
}
