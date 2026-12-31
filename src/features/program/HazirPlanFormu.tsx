import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata, Yukleniyor } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { sinavYili } from "@/features/sayac/takvim";
import { useTakvim } from "@/features/sayac/useTakvim";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz, gunEkle, haftaBasi } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { gunlukYuk, hazirPlanAdi, hazirPlanKur, hazirPlanlar, planiTasi, type HazirPlanId, type YeniGorev } from "./hazirPlan";
import type { Plan } from "./program";

const EN_COK_GUN = 366;
type Kaynak = Plan & { students: { full_name: string } | null };

async function planGorevleri(planId: string): Promise<YeniGorev[]> {
  const hepsi: YeniGorev[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await supabase.from("study_tasks").select("task_date, subject, topic, topic_minutes, question_minutes, question_count, review_minutes, note")
      .eq("plan_id", planId).order("task_date").order("legacy_id").order("id").range(i, i + 999);
    if (error) throw error;
    hepsi.push(...(data as YeniGorev[]));
    if (data.length < 1000) return hepsi;
  }
}

/** Hazır planlardan ya da koçun daha önce hazırladığı programlardan, bir ya da çok öğrenciye program kurar. */
export function HazirPlanFormu({ ogrenciler, bitti }: { ogrenciler: Ogrenci[]; bitti: (planlar: string[]) => void | Promise<void> }) {
  const queryClient = useQueryClient();
  const tek = ogrenciler.length === 1 ? ogrenciler[0]! : null;
  const secenekler = [...new Set(ogrenciler.flatMap((o) => hazirPlanlar(o.exam_type)))];
  const [secim, setSecim] = useState("");
  const kaynak = secim || secenekler[0]!;
  const [bas, setBas] = useState(() => (haftaBasi(bugun()) === bugun() ? bugun() : gunEkle(haftaBasi(bugun()), 7)));
  const [son, setSon] = useState("");
  const [ad, setAd] = useState<string | null>(null);
  const [atla, setAtla] = useState(true);

  const takvim = useTakvim();
  const kayitlilar = useQuery({
    queryKey: ["plan-kaynaklari"],
    queryFn: async () => {
      const { data, error } = await supabase.from("study_plans").select("id, title, start_date, end_date, students(full_name)").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data as unknown as Kaynak[];
    },
  });
  const kopya = kayitlilar.data?.find((p) => p.id === kaynak);
  const kopyaGorevleri = useQuery({ queryKey: ["plan-gorevleri", kaynak], enabled: Boolean(kopya), queryFn: () => planGorevleri(kaynak) });
  const ilerleme = useQuery({
    queryKey: ["biten-konular", tek?.id],
    enabled: Boolean(tek),
    queryFn: async () => {
      const { data, error } = await supabase.from("topic_progress").select("topic_key").eq("student_id", tek!.id).eq("status", "mastered");
      if (error) throw error;
      return data.map((k) => k.topic_key as string);
    },
  });

  // Sınavdan üç gün önce biter: son günler dinlenmeye kalır.
  const o = ogrenciler[0]!;
  const sinav = takvim.data?.find((t) => t.key === (o.exam_type === "LGS" ? "LGS" : "TYT") && t.year === sinavYili(o, bugun()));
  const varsayilanSon = sinav && o.exam_type !== "YDS" ? gunEkle(sinav.starts_at.slice(0, 10), -3) : gunEkle(bas, 83);
  const sinirliSon = varsayilanSon <= bas || varsayilanSon > gunEkle(bas, EN_COK_GUN - 1) ? gunEkle(bas, 83) : varsayilanSon;
  const bitis = kopya ? gunEkle(bas, Math.round((Date.parse(kopya.end_date) - Date.parse(kopya.start_date)) / 86_400_000)) : son || sinirliSon;
  const gecerli = Boolean(bas) && bitis >= bas && bitis <= gunEkle(bas, EN_COK_GUN);
  const biten = atla ? ilerleme.data ?? [] : [];
  const gorevler = !gecerli ? [] : kopya ? planiTasi(kopyaGorevleri.data ?? [], kopya.start_date, bas) : secenekler.includes(kaynak as HazirPlanId) ? hazirPlanKur(kaynak as HazirPlanId, bas, bitis, new Set(biten)) : [];
  const baslik = ad ?? (kopya ? kopya.title : `Hazır plan: ${hazirPlanAdi(kaynak as HazirPlanId)}`);
  const yuk = gunlukYuk(gorevler);

  const kur = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_plan", { _student_ids: ogrenciler.map((x) => x.id), _title: baslik.trim(), _start: bas, _end: bitis, _tasks: gorevler });
      if (error) throw error;
      return data as string[];
    },
    onSuccess: async (planlar) => {
      await Promise.all(["planlar", "plan-kaynaklari", "yakin-gorevler"].map((k) => queryClient.invalidateQueries({ queryKey: [k] })));
      await bitti(planlar);
    },
  });
  const hata = kayitlilar.error ?? kopyaGorevleri.error ?? ilerleme.error ?? takvim.error ?? kur.error;
  if (takvim.isPending || (tek && ilerleme.isPending)) return <Yukleniyor />;
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); kur.mutate(); }}>
      <Field label="Hangi plan?">
        <Select value={kaynak} onChange={(e) => { setSecim(e.target.value); setAd(null); }}>
          <optgroup label="Hazır planlar">{secenekler.map((s) => <option key={s} value={s}>{hazirPlanAdi(s)}</option>)}</optgroup>
          {Boolean(kayitlilar.data?.length) && <optgroup label="Daha önce hazırladıkların">{kayitlilar.data!.map((p) => <option key={p.id} value={p.id}>{p.students?.full_name}: {p.title} ({gunAyYaz(p.start_date)})</option>)}</optgroup>}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Başlangıç"><Input type="date" required value={bas} onChange={(e) => setBas(e.target.value)} /></Field>
        <Field label="Bitiş"><Input type="date" required min={bas} max={bas && gunEkle(bas, EN_COK_GUN)} disabled={Boolean(kopya)} value={bitis} onChange={(e) => setSon(e.target.value)} /></Field>
      </div>
      <Field label="Program adı"><Input required maxLength={100} value={baslik} onChange={(e) => setAd(e.target.value)} /></Field>
      {tek && !kopya && Boolean(ilerleme.data?.length) && (
        <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" className="size-5 accent-primary" checked={atla} onChange={(e) => setAtla(e.target.checked)} /> Tamamladığı {ilerleme.data!.length} konuyu yeniden verme, yalnızca tekrarda sor</label>
      )}
      {gorevler.length > 0 && (
        <div className="rounded-2xl bg-muted/60 p-4 text-sm">
          <p className="font-semibold">{gorevler.length} görev, günde ortalama {Math.floor(yuk / 60)} saat {yuk % 60} dakika</p>
          {!kopya && <p className="text-muted-foreground">Pazar günleri deneme ve analiz var. Konular ilk dörtte üçte biter, sonrası genel tekrar.</p>}
          {yuk > 420 && <p className="mt-1 font-medium text-destructive">Süre kısa olduğu için günlük yük ağır. Bitişi uzatabilir ya da sonradan görev silebilirsin.</p>}
          <ul className="mt-2 grid gap-1">{gorevler.slice(0, 5).map((g, i) => <li key={i} className="text-muted-foreground">{gunAyYaz(g.task_date)} · {g.subject}: {g.topic}</li>)}</ul>
        </div>
      )}
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      <div><Button type="submit" disabled={kur.isPending || gorevler.length === 0}>{kur.isPending ? "Kaydediliyor" : tek ? "Programı ver" : `${ogrenciler.length} öğrenciye ver`}</Button></div>
    </form>
  );
}

export const HazirPlanKarti = ({ ogrenci, kapat, bitti }: { ogrenci: Ogrenci; kapat: () => void; bitti: (id: string) => Promise<void> }) => (
  <Card title="Hazır plan" action={<Button variant="outline" onClick={kapat}>Vazgeç</Button>}>
    <HazirPlanFormu ogrenciler={[ogrenci]} bitti={([id]) => bitti(id!)} />
  </Card>
);
