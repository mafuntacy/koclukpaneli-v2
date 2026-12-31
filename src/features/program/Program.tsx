import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Copy, Plus, WandSparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bos, Card, Etiket, Hata, Ilerleme, Yukleniyor } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { SilDugmesi } from "@/components/ui/sil";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz, gunEkle, gunYaz, haftaBasi } from "@/lib/tarih";
import { PdfHazirla } from "@/features/rapor/PdfHazirla";
import { cn, hataMetni } from "@/lib/utils";
import { GorevFormu, PlanFormu } from "./formlar";
import { HazirPlanKarti } from "./HazirPlanFormu";
import { acilacakPlan, gorevOzeti, sayiYaDaBos, sonucYaz, type Gorev, type Plan } from "./program";

const GOREV_ALANLARI = "task_date, subject, topic, topic_minutes, question_minutes, question_count, review_minutes, note";
type Form = { tur: "plan"; plan: Plan | null } | { tur: "hazir" } | { tur: "gorev"; gorev: Gorev | null; gun: string };

async function butunGorevler(planId: string): Promise<Gorev[]> {
  const hepsi: Gorev[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await supabase.from("study_tasks").select(`id, ${GOREV_ALANLARI}, completed, solved, minutes`)
      .eq("plan_id", planId).order("task_date").order("legacy_id").order("id").range(i, i + 999);
    if (error) throw error;
    hepsi.push(...(data as unknown as Gorev[]));
    if (data.length < 1000) return hepsi;
  }
}

/** koc: programı düzenler. Öğrenci görevleri işaretler ve sonucunu yazar. */
export function Program({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const [secili, setSecili] = useState<string | null>(null);
  const [hafta, setHafta] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);

  const planlar = useQuery({
    queryKey: ["planlar", ogrenci.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("study_plans").select("id, title, start_date, end_date")
        .eq("student_id", ogrenci.id).order("start_date", { ascending: false });
      if (error) throw error;
      return data as Plan[];
    },
  });
  const plan = planlar.data?.find((p) => p.id === secili) ?? acilacakPlan(planlar.data ?? [], bugun());
  // Bugün programın dışındaysa programın ilk haftası açılır.
  const pazartesi = hafta ?? haftaBasi(plan && (bugun() < plan.start_date || bugun() > plan.end_date) ? plan.start_date : bugun());
  const pazar = gunEkle(pazartesi, 6);

  const gorevler = useQuery({
    queryKey: ["gorevler", plan?.id, pazartesi],
    enabled: Boolean(plan),
    queryFn: async () => {
      const { data, error } = await supabase.from("study_tasks").select(`id, ${GOREV_ALANLARI}, completed, solved, minutes`)
        .eq("plan_id", plan!.id).gte("task_date", pazartesi).lte("task_date", pazar).order("task_date").order("legacy_id").order("id");
      if (error) throw error;
      return data as unknown as Gorev[];
    },
  });
  const yenile = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["gorevler", plan?.id] }),
    queryClient.invalidateQueries({ queryKey: ["planlar", ogrenci.id] }),
  ]);

  const planSil = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("study_plans").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { setSecili(null); setHafta(null); return yenile(); },
  });
  const kopyala = useMutation({
    mutationFn: async () => {
      const bas = gunEkle(pazartesi, 7);
      const { count, error } = await supabase.from("study_tasks").select("id", { count: "exact", head: true })
        .eq("plan_id", plan!.id).gte("task_date", bas).lte("task_date", gunEkle(bas, 6));
      if (error) throw error;
      if (count) throw new Error("Sonraki haftada zaten görev var, üzerine kopyalanmadı.");
      const yeni = (gorevler.data ?? [])
        .map((g) => ({
          plan_id: plan!.id, task_date: gunEkle(g.task_date, 7), subject: g.subject, topic: g.topic, topic_minutes: g.topic_minutes,
          question_minutes: g.question_minutes, question_count: g.question_count, review_minutes: g.review_minutes, note: g.note,
        }))
        .filter((g) => g.task_date <= plan!.end_date);
      if (!yeni.length) throw new Error("Sonraki hafta programın bitiş tarihinden sonra. Önce programın bitişini uzat.");
      const ekle = await supabase.from("study_tasks").insert(yeni);
      if (ekle.error) throw ekle.error;
    },
    onSuccess: async () => { await yenile(); setHafta(gunEkle(pazartesi, 7)); },
  });

  if (planlar.isPending) return <Yukleniyor />;
  if (planlar.error) return <Hata>{hataMetni(planlar.error)}</Hata>;
  if (form?.tur === "plan")
    return <PlanFormu ogrenci={ogrenci} plan={form.plan} kapat={() => setForm(null)}
      bitti={async (id) => { await yenile(); setSecili(id); setHafta(null); setForm(null); }} />;
  if (form?.tur === "hazir")
    return <HazirPlanKarti ogrenci={ogrenci} kapat={() => setForm(null)} bitti={async (id) => { await yenile(); setSecili(id); setHafta(null); setForm(null); }} />;
  if (form?.tur === "gorev" && plan)
    return <GorevFormu ogrenci={ogrenci} plan={plan} gorev={form.gorev} gun={form.gun} kapat={() => setForm(null)}
      bitti={async () => { await yenile(); setForm(null); }} />;
  if (!plan)
    return (
      <Card title="Program" icon={CalendarDays}>
        <Bos>{koc ? "Bu öğrencinin henüz programı yok." : "Koçun henüz program hazırlamadı."}</Bos>
        {koc && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => setForm({ tur: "hazir" })}><WandSparkles /> Hazır plan ver</Button>
            <Button variant="outline" onClick={() => setForm({ tur: "plan", plan: null })}>Boş program oluştur</Button>
          </div>
        )}
      </Card>
    );

  const liste = gorevler.data ?? [];
  const biten = liste.filter((g) => g.completed).length;
  const cozulen = liste.reduce((t, g) => t + (g.solved ?? 0), 0);
  const gunler = Array.from({ length: 7 }, (_, i) => gunEkle(pazartesi, i))
    .filter((g) => (koc && g >= plan.start_date && g <= plan.end_date) || liste.some((x) => x.task_date === g));
  const hata = gorevler.error ?? planSil.error ?? kopyala.error;
  const gec = (h: string | null) => { kopyala.reset(); setHafta(h); };

  return (
    <Card title={plan.title} icon={CalendarDays} alt={`${gunAyYaz(plan.start_date)} ile ${gunAyYaz(plan.end_date)} arası`}>
      {planlar.data.length > 1 && (
        <div>
          <Field label="Program">
            <Select value={plan.id} onChange={(e) => { setSecili(e.target.value); gec(null); }}>
              {planlar.data.map((p) => <option key={p.id} value={p.id}>{p.title} ({gunAyYaz(p.start_date)})</option>)}
            </Select>
          </Field>
        </div>
      )}
      {koc && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => setForm({ tur: "plan", plan: null })}><Plus /> Yeni program</Button>
          <Button variant="outline" onClick={() => setForm({ tur: "hazir" })}><WandSparkles /> Hazır plan</Button>
          <Button variant="outline" onClick={() => setForm({ tur: "plan", plan })}>Programı düzenle</Button>
          <SilDugmesi key={plan.id} ad="Programı sil" bekliyor={planSil.isPending} sil={() => planSil.mutate(plan.id)} />
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl bg-muted/60 p-1.5">
        <Button variant="outline" size="icon" aria-label="Önceki hafta" onClick={() => gec(gunEkle(pazartesi, -7))}><ChevronLeft /></Button>
        <p className="font-display text-center font-bold">{gunAyYaz(pazartesi)} - {gunAyYaz(pazar)}</p>
        <Button variant="outline" size="icon" aria-label="Sonraki hafta" onClick={() => gec(gunEkle(pazartesi, 7))}><ChevronRight /></Button>
      </div>
      {pazartesi !== haftaBasi(bugun()) && <Button variant="ghost" className="mt-1 w-full" onClick={() => gec(haftaBasi(bugun()))}>Bu haftaya dön</Button>}
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {gorevler.isPending && <div className="mt-4"><Yukleniyor /></div>}
      {gorevler.isSuccess && liste.length > 0 && (
        <>
          <p className="mt-3 mb-2 text-sm text-muted-foreground">{liste.length} görevden {biten} tanesi tamamlandı{cozulen > 0 && `, ${cozulen} soru çözüldü`}.</p>
          <Ilerleme deger={biten} en={liste.length} ad="Tamamlanan görevler" />
        </>
      )}
      {gorevler.isSuccess && liste.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <PdfHazirla key={`${plan.id}${pazartesi}`} variant="outline" ad="Bu haftanın PDF'i" hazirla={async () => (await import("@/features/rapor/pdf")).programPdf(ogrenci, plan, liste)} />
          <PdfHazirla key={plan.id} variant="outline" ad="Bütün programın PDF'i" hazirla={async () => (await import("@/features/rapor/pdf")).programPdf(ogrenci, plan, await butunGorevler(plan.id))} />
        </div>
      )}
      {gorevler.isSuccess && gunler.length === 0 && <div className="mt-4"><Bos>Bu hafta görev yok.</Bos></div>}
      {gorevler.isSuccess && gunler.map((gun) => (
        <section key={gun} className={cn("mt-3 rounded-2xl border px-4 py-2", gun === bugun() && "border-primary/50 bg-primary/5")}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="py-1.5 font-bold">{gunYaz(gun)}{gun === bugun() && <Etiket renk="ana" className="ml-2">Bugün</Etiket>}</h3>
            {koc && <Button variant="ghost" aria-label={`${gunYaz(gun)} için görev ekle`} onClick={() => setForm({ tur: "gorev", gorev: null, gun })}><Plus /> Görev</Button>}
          </div>
          <ul className="divide-y">
            {liste.filter((g) => g.task_date === gun).map((g) => (
              <li key={g.id} className="py-3">
                {koc ? <KocGorevi gorev={g} duzenle={() => setForm({ tur: "gorev", gorev: g, gun })} yenile={yenile} /> : <OgrenciGorevi gorev={g} yenile={yenile} />}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {koc && liste.length > 0 && (
        <Button variant="outline" className="mt-4 w-full" disabled={kopyala.isPending} onClick={() => kopyala.mutate()}><Copy /> Bu haftayı sonraki haftaya kopyala</Button>
      )}
    </Card>
  );
}

function GorevMetni({ gorev: g }: { gorev: Gorev }) {
  return (
    <>
      <span className="block font-semibold">{g.subject}: {g.topic}</span>
      {gorevOzeti(g) && <span className="block text-sm text-muted-foreground">{gorevOzeti(g)}</span>}
      {g.note && <span className="block text-sm">Not: {g.note}</span>}
      {sonucYaz(g) && <span className="block text-sm text-primary">{sonucYaz(g)}</span>}
    </>
  );
}

function KocGorevi({ gorev, duzenle, yenile }: { gorev: Gorev; duzenle: () => void; yenile: () => Promise<unknown> }) {
  const sil = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("study_tasks").delete().eq("id", gorev.id);
      if (error) throw error;
    },
    onSuccess: yenile,
  });
  return (
    <details>
      <summary className="flex cursor-pointer items-start justify-between gap-3">
        <span><GorevMetni gorev={gorev} /></span>
        <Etiket renk={gorev.completed ? "iyi" : "notr"}>{gorev.completed ? "Tamamlandı" : "Bekliyor"} <ChevronDown aria-hidden /></Etiket>
      </summary>
      {sil.error && <Hata>{hataMetni(sil.error)}</Hata>}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="outline" onClick={duzenle}>Düzenle</Button>
        <SilDugmesi bekliyor={sil.isPending} sil={() => sil.mutate()} />
      </div>
    </details>
  );
}

function OgrenciGorevi({ gorev, yenile }: { gorev: Gorev; yenile: () => Promise<unknown> }) {
  const [acik, setAcik] = useState(false);
  const kaydet = useMutation({
    mutationFn: async (v: { tamam: boolean; soru: number | null; dakika: number | null }) => {
      const { error } = await supabase.rpc("log_study_task", { _task_id: gorev.id, _completed: v.tamam, _solved: v.soru, _minutes: v.dakika });
      if (error) throw error;
    },
    onSuccess: async () => { await yenile(); setAcik(false); },
  });
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-primary" checked={gorev.completed} disabled={kaydet.isPending}
          onChange={(e) => kaydet.mutate({ tamam: e.target.checked, soru: gorev.solved || null, dakika: gorev.minutes || null })} />
        <span><GorevMetni gorev={gorev} /></span>
      </label>
      {kaydet.error && <Hata>Kaydedilemedi: {hataMetni(kaydet.error)}</Hata>}
      {!acik && <Button variant="ghost" className="ml-5" onClick={() => setAcik(true)}>{sonucYaz(gorev) ? "Sonucu değiştir" : "Sonuç yaz"}</Button>}
      {acik && (
        <form className="mt-2 grid grid-cols-2 gap-3 pl-8" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          kaydet.mutate({ tamam: true, soru: sayiYaDaBos(f.get("soru")), dakika: sayiYaDaBos(f.get("dakika")) });
        }}>
          <Field label="Çözdüğüm soru"><Input name="soru" type="number" inputMode="numeric" min={0} max={5000} defaultValue={gorev.solved || ""} /></Field>
          <Field label="Süre (dakika)"><Input name="dakika" type="number" inputMode="numeric" min={0} max={10000} defaultValue={gorev.minutes || ""} /></Field>
          <div className="col-span-2 flex gap-2">
            <Button type="submit" disabled={kaydet.isPending}>Kaydet ve tamamla</Button>
            <Button variant="ghost" onClick={() => setAcik(false)}>Vazgeç</Button>
          </div>
        </form>
      )}
    </div>
  );
}
