import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { SINAVLAR, SINIFLAR } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { anaSayfa, useHesap, useOturum } from "./oturum";

export function BaslangicSayfasi() {
  const uid = useOturum().session!.user.id;
  const hesap = useHesap().data!;
  const [rol, setRol] = useState<"ogrenci" | "koc">("ogrenci");
  const queryClient = useQueryClient();
  const yenile = () => queryClient.invalidateQueries({ queryKey: ["hesap", uid] });

  const koclar = useQuery({
    queryKey: ["onayli-koclar"],
    queryFn: async () => {
      const { data, error } = await supabase.from("coaches").select("user_id, display_name").eq("status", "approved").order("display_name");
      if (error) throw error;
      return data;
    },
  });
  const basvur = useMutation({
    mutationFn: async (form: FormData) => {
      const ad = String(form.get("ad")).trim();
      const { error } = rol === "koc"
        ? await supabase.from("coaches").insert({ user_id: uid, display_name: ad })
        : await supabase.from("student_requests").insert({
            user_id: uid, coach_id: String(form.get("koc")), full_name: ad,
            exam_type: String(form.get("sinav")), grade: String(form.get("sinif")),
          });
      if (error) throw error;
    },
    onSuccess: yenile,
  });
  const vazgec = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("student_requests").delete().eq("user_id", uid);
      if (error) throw error;
    },
    onSuccess: yenile,
  });

  if (anaSayfa(hesap) !== "/baslangic") return <Navigate to={anaSayfa(hesap)} replace />;
  if (hesap.koc)
    return <Card title="Koç başvurun">{hesap.koc.status === "pending" ? "Başvurun yönetici onayı bekliyor." : "Başvurun onaylanmadı. Yöneticiyle görüş."}</Card>;
  if (hesap.istek)
    return (
      <Card title="İsteğin gönderildi">
        <p className="mb-4 text-sm">Koçun onayladığında panelin açılacak.</p>
        <Button variant="outline" disabled={vazgec.isPending} onClick={() => vazgec.mutate()}>İsteği geri çek</Button>
        {vazgec.error && <Hata>{hataMetni(vazgec.error)}</Hata>}
      </Card>
    );

  function gonder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    basvur.mutate(new FormData(e.currentTarget));
  }

  return (
    <Card title="Hoş geldin, seni tanıyalım">
      <form onSubmit={gonder} className="grid max-w-md gap-4">
        <Field label="Ben">
          <Select value={rol} onChange={(e) => setRol(e.target.value as typeof rol)}>
            <option value="ogrenci">Öğrenciyim</option>
            <option value="koc">Koçum</option>
          </Select>
        </Field>
        <Field label="Ad soyad"><Input name="ad" required minLength={2} maxLength={100} autoComplete="name" /></Field>
        {rol === "ogrenci" && (
          <>
            <Field label="Koçun">
              <Select name="koc" required defaultValue="">
                <option value="" disabled>{koclar.isPending ? "Yükleniyor…" : "Seç"}</option>
                {koclar.data?.map((k) => <option key={k.user_id} value={k.user_id}>{k.display_name}</option>)}
              </Select>
            </Field>
            <Field label="Sınav / alan"><Select name="sinav">{SINAVLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
            <Field label="Sınıf"><Select name="sinif">{SINIFLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
          </>
        )}
        {koclar.error && <Hata>{hataMetni(koclar.error)}</Hata>}
        {basvur.error && <Hata>{hataMetni(basvur.error)}</Hata>}
        <Button type="submit" disabled={basvur.isPending}>Gönder</Button>
      </form>
    </Card>
  );
}
