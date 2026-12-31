import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { useOturum } from "@/features/hesap/oturum";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { SINAVLAR, SINIFLAR, sinavAdi, sinifAdi } from "./sinavlar";

type Ogrenci = { id: string; full_name: string; exam_type: string; grade: string | null; user_id: string | null };
type Istek = { user_id: string; full_name: string; exam_type: string; grade: string | null };

export function KocSayfasi() {
  const uid = useOturum().session!.user.id;
  const queryClient = useQueryClient();
  const [arama, setArama] = useState("");
  const yenile = () => queryClient.invalidateQueries({ queryKey: ["koc", uid] });

  const ogrenciler = useQuery({
    queryKey: ["koc", uid, "ogrenciler"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, exam_type, grade, user_id").eq("coach_id", uid).order("full_name");
      if (error) throw error;
      return data as Ogrenci[];
    },
  });
  const istekler = useQuery({
    queryKey: ["koc", uid, "istekler"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_requests").select("user_id, full_name, exam_type, grade").eq("coach_id", uid).order("created_at");
      if (error) throw error;
      return data as Istek[];
    },
  });
  const ekle = useMutation({
    mutationFn: async (form: FormData) => {
      const { error } = await supabase.from("students").insert({
        coach_id: uid, full_name: String(form.get("ad")).trim(), exam_type: String(form.get("sinav")), grade: String(form.get("sinif")),
      });
      if (error) throw error;
    },
    onSuccess: yenile,
  });

  function gonder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    ekle.mutate(new FormData(form), { onSuccess: () => form.reset() });
  }

  const ara = arama.toLocaleLowerCase("tr");
  const liste = ogrenciler.data?.filter((o) => o.full_name.toLocaleLowerCase("tr").includes(ara)) ?? [];
  const hata = ogrenciler.error ?? istekler.error;

  return (
    <div className="grid gap-6">
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {Boolean(istekler.data?.length) && (
        <Card title="Onay bekleyen öğrenciler">
          <ul className="divide-y">
            {istekler.data!.map((i) => (
              <IstekSatiri key={i.user_id} istek={i} hesapsizlar={ogrenciler.data?.filter((o) => !o.user_id) ?? []} yenile={yenile} />
            ))}
          </ul>
        </Card>
      )}
      <Card title={`Öğrencilerim (${ogrenciler.data?.length ?? "…"})`}>
        <Input aria-label="Öğrenci ara" placeholder="Öğrenci ara" value={arama} onChange={(e) => setArama(e.target.value)} />
        <ul className="mt-2 divide-y">
          {liste.map((o) => (
            <li key={o.id} className="flex justify-between gap-3 py-3">
              <div><Link to={`/koc/ogrenci/${o.id}`} className="font-medium text-primary hover:underline">{o.full_name}</Link><p className="text-sm text-muted-foreground">{sinavAdi(o.exam_type)}{o.grade && ` · ${sinifAdi(o.grade)}`}</p></div>
              {!o.user_id && <span className="text-sm text-muted-foreground">Hesabı yok</span>}
            </li>
          ))}
        </ul>
        {ogrenciler.isSuccess && liste.length === 0 && <p className="py-3 text-sm text-muted-foreground">{arama ? "Eşleşen öğrenci yok." : "Henüz öğrenci eklemedin."}</p>}
      </Card>
      <Card title="Öğrenci ekle">
        <form onSubmit={gonder} className="grid items-end gap-4 sm:grid-cols-4">
          <Field label="Ad soyad"><Input name="ad" required minLength={2} maxLength={100} /></Field>
          <Field label="Sınav / alan"><Select name="sinav">{SINAVLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
          <Field label="Sınıf"><Select name="sinif">{SINIFLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
          <Button type="submit" disabled={ekle.isPending}>Ekle</Button>
        </form>
        {ekle.error && <Hata>{hataMetni(ekle.error)}</Hata>}
      </Card>
    </div>
  );
}

function IstekSatiri({ istek, hesapsizlar, yenile }: { istek: Istek; hesapsizlar: Ogrenci[]; yenile: () => void }) {
  // Aynı adlı hesapsız kayıt varsa onu öner: aynı öğrenci iki kez açılmasın.
  const ad = istek.full_name.trim().toLocaleLowerCase("tr");
  const onerilen = hesapsizlar.find((o) => o.full_name.trim().toLocaleLowerCase("tr") === ad)?.id ?? "";
  const [secim, setSecim] = useState<string | null>(null);
  const hedef = secim ?? onerilen;

  const karar = useMutation({
    mutationFn: async (onay: boolean) => {
      const { error } = onay
        ? await supabase.rpc("approve_student_request", { _user_id: istek.user_id, _student_id: hedef || null })
        : await supabase.from("student_requests").delete().eq("user_id", istek.user_id);
      if (error) throw error;
    },
    onSuccess: yenile,
  });

  return (
    <li className="grid gap-3 py-3 sm:grid-cols-[1fr_16rem_auto] sm:items-end">
      <div><p className="font-medium">{istek.full_name}</p><p className="text-sm text-muted-foreground">{sinavAdi(istek.exam_type)}{istek.grade && ` · ${sinifAdi(istek.grade)}`}</p></div>
      <Field label="Bağlanacak kayıt">
        <Select value={hedef} onChange={(e) => setSecim(e.target.value)}>
          <option value="">Yeni öğrenci aç</option>
          {hesapsizlar.map((o) => <option key={o.id} value={o.id}>{o.full_name}</option>)}
        </Select>
      </Field>
      <div className="flex gap-2">
        <Button disabled={karar.isPending} onClick={() => karar.mutate(true)}>Onayla</Button>
        <Button variant="outline" disabled={karar.isPending} onClick={() => karar.mutate(false)}>Reddet</Button>
      </div>
      {karar.error && <Hata>{hataMetni(karar.error)}</Hata>}
    </li>
  );
}
