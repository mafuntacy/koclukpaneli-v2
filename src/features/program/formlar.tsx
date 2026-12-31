import { useMutation } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { DersKonuAlanlari } from "@/features/konular/DersKonuAlanlari";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle, haftaBasi } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import type { Gorev, Plan } from "./program";

const formVerisi = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return new FormData(e.currentTarget); };

export function PlanFormu({ ogrenci, plan, kapat, bitti }: { ogrenci: Ogrenci; plan: Plan | null; kapat: () => void; bitti: (id: string) => Promise<void> }) {
  const kaydet = useMutation({
    mutationFn: async (f: FormData) => {
      const satir = { title: String(f.get("ad")).trim(), start_date: String(f.get("bas")), end_date: String(f.get("son")) };
      if (satir.end_date < satir.start_date) throw new Error("Bitiş tarihi başlangıçtan önce olamaz.");
      if (plan) {
        // Tarih kısalırsa dışarıda kalan görevler gözden kaybolmasın.
        const { count, error } = await supabase.from("study_tasks").select("id", { count: "exact", head: true })
          .eq("plan_id", plan.id).or(`task_date.lt.${satir.start_date},task_date.gt.${satir.end_date}`);
        if (error) throw error;
        if (count) throw new Error(`Bu tarihlerin dışında kalan ${count} görev var. Önce onları taşı ya da sil.`);
      }
      const { data, error } = await (plan
        ? supabase.from("study_plans").update(satir).eq("id", plan.id)
        : supabase.from("study_plans").insert({ ...satir, student_id: ogrenci.id })).select("id").single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: bitti,
  });
  const bas = plan?.start_date ?? haftaBasi(bugun());
  return (
    <Card title={plan ? "Programı düzenle" : "Program oluştur"}>
      <form className="grid gap-4" onSubmit={(e) => kaydet.mutate(formVerisi(e))}>
        <Field label="Program adı"><Input name="ad" required maxLength={100} defaultValue={plan?.title ?? "Çalışma programı"} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Başlangıç"><Input name="bas" type="date" required defaultValue={bas} /></Field>
          <Field label="Bitiş"><Input name="son" type="date" required defaultValue={plan?.end_date ?? gunEkle(bas, 27)} /></Field>
        </div>
        {kaydet.error && <Hata>{hataMetni(kaydet.error)}</Hata>}
        <Dugmeler bekliyor={kaydet.isPending} kapat={kapat} />
      </form>
    </Card>
  );
}

export function GorevFormu({ ogrenci, plan, gorev, gun, kapat, bitti }: { ogrenci: Ogrenci; plan: Plan; gorev: Gorev | null; gun: string; kapat: () => void; bitti: () => Promise<void> }) {
  const kaydet = useMutation({
    mutationFn: async (f: FormData) => {
      const satir = {
        task_date: String(f.get("tarih")), subject: String(f.get("ders")).trim(), topic: String(f.get("konu")).trim(), note: String(f.get("not")).trim() || null,
        topic_minutes: Number(f.get("topic_minutes")), question_count: Number(f.get("question_count")),
        question_minutes: Number(f.get("question_minutes")), review_minutes: Number(f.get("review_minutes")),
      };
      const { error } = await (gorev
        ? supabase.from("study_tasks").update(satir).eq("id", gorev.id)
        : supabase.from("study_tasks").insert({ ...satir, plan_id: plan.id }));
      if (error) throw error;
    },
    onSuccess: bitti,
  });
  const sayi = (ad: "topic_minutes" | "question_count" | "question_minutes" | "review_minutes", etiket: string, enCok: number) => (
    <Field label={etiket}><Input name={ad} type="number" inputMode="numeric" min={0} max={enCok} defaultValue={gorev?.[ad] || ""} /></Field>
  );
  return (
    <Card title={gorev ? "Görevi düzenle" : "Görev ekle"}>
      <form className="grid gap-4" onSubmit={(e) => kaydet.mutate(formVerisi(e))}>
        <Field label="Gün"><Input name="tarih" type="date" required min={plan.start_date} max={plan.end_date} defaultValue={gorev?.task_date ?? gun} /></Field>
        <DersKonuAlanlari ogrenci={ogrenci} ders={gorev?.subject} konu={gorev?.topic} />
        <div className="grid grid-cols-2 items-end gap-4 sm:grid-cols-4">
          {sayi("topic_minutes", "Konu çalışması (dk)", 1000)}
          {sayi("question_count", "Soru sayısı", 5000)}
          {sayi("question_minutes", "Soru çözümü (dk)", 1000)}
          {sayi("review_minutes", "Tekrar (dk)", 1000)}
        </div>
        <Field label="Not (isteğe bağlı)"><Input name="not" maxLength={500} defaultValue={gorev?.note ?? ""} /></Field>
        {kaydet.error && <Hata>{hataMetni(kaydet.error)}</Hata>}
        <Dugmeler bekliyor={kaydet.isPending} kapat={kapat} />
      </form>
    </Card>
  );
}

const Dugmeler = ({ bekliyor, kapat }: { bekliyor: boolean; kapat: () => void }) => (
  <div className="flex gap-2">
    <Button type="submit" disabled={bekliyor}>Kaydet</Button>
    <Button variant="outline" onClick={kapat}>Vazgeç</Button>
  </div>
);
