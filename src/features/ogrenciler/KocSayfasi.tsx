import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Search, TriangleAlert, UserCheck, UserPlus, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Avatar, Bos, Card, Etiket, Hata, Sayi, Yukleniyor } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { useHesap, useOturum } from "@/features/hesap/oturum";
import { Lig } from "@/features/lig/Lig";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz, gunYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { uyarilar, type Durum } from "./risk";
import { dilOgrencisi } from "./sekmeler";
import { SINAVLAR, SINIFLAR, sinavAdi, sinifAdi, type Sinav } from "./sinavlar";

type Ogrenci = { id: string; full_name: string; exam_type: Sinav; grade: string | null; user_id: string | null; league_hidden: boolean };
type Istek = { user_id: string; full_name: string; exam_type: string; grade: string | null };
const sinifYaz = (o: { exam_type: string; grade: string | null }) => [o.grade && sinifAdi(o.grade), sinavAdi(o.exam_type)].filter(Boolean).join(", ");

export function KocSayfasi() {
  const uid = useOturum().session!.user.id;
  const ad = useHesap().data!.koc!.display_name;
  const queryClient = useQueryClient();
  const [arama, setArama] = useState("");
  const [ekleAcik, setEkleAcik] = useState(false);
  const yenile = () => queryClient.invalidateQueries({ queryKey: ["koc", uid] });

  const ogrenciler = useQuery({
    queryKey: ["koc", uid, "ogrenciler"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, exam_type, grade, user_id, league_hidden").eq("coach_id", uid).order("full_name");
      if (error) throw error;
      return data as Ogrenci[];
    },
  });
  const durumlar = useQuery({
    queryKey: ["koc", uid, "durumlar"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("coach_overview");
      if (error) throw error;
      return new Map((data as Durum[]).map((d) => [d.student_id, d]));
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
    ekle.mutate(new FormData(form), { onSuccess: () => { form.reset(); setEkleAcik(false); } });
  }

  const hepsi = ogrenciler.data ?? [];
  const ara = arama.toLocaleLowerCase("tr");
  const liste = hepsi.filter((o) => o.full_name.toLocaleLowerCase("tr").includes(ara));
  const uyari = (o: Ogrenci) => { const d = durumlar.data?.get(o.id); return d && !o.league_hidden ? uyarilar(d, bugun(), Boolean(o.user_id)) : []; };
  const dikkat = hepsi.map((o) => ({ o, u: uyari(o) })).filter((x) => x.u.length > 0).sort((a, b) => b.u.length - a.u.length);
  const giren = [...(durumlar.data?.values() ?? [])].filter((d) => d.last_login === bugun()).length;
  const hata = ogrenciler.error ?? istekler.error ?? durumlar.error;

  return (
    <div className="grid gap-4">
      <section className="koyu-zemin rounded-3xl p-5 shadow-soft sm:p-7">
        <p className="text-sm opacity-80">{gunYaz(bugun())}</p>
        <h1 className="text-2xl leading-tight font-extrabold sm:text-3xl">Merhaba, {ad}</h1>
      </section>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Sayi dikey icon={Users} deger={ogrenciler.data?.length ?? "…"} ad="öğrenci" />
        <Sayi dikey icon={UserCheck} deger={durumlar.data ? giren : "…"} ad="bugün siteye giren" renk="iyi" />
        <Sayi dikey icon={TriangleAlert} deger={durumlar.data && ogrenciler.data ? dikkat.length : "…"} ad="ilgilenmen gereken" renk="vurgu" />
      </div>
      {Boolean(istekler.data?.length) && (
        <Card title="Onay bekleyen öğrenciler" icon={UserPlus} className="border-highlight">
          <ul className="divide-y">
            {istekler.data!.map((i) => (
              <IstekSatiri key={i.user_id} istek={i} hesapsizlar={hepsi.filter((o) => !o.user_id)} yenile={yenile} />
            ))}
          </ul>
        </Card>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Öğrencilerim" icon={Users} action={<Button variant={ekleAcik ? "outline" : "default"} aria-expanded={ekleAcik} onClick={() => setEkleAcik(!ekleAcik)}>{ekleAcik ? "Vazgeç" : <><UserPlus /> Ekle</>}</Button>}>
          {ekleAcik && (
            <form onSubmit={gonder} className="mb-4 grid items-end gap-3 rounded-2xl bg-muted/60 p-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Ad soyad"><Input name="ad" required minLength={2} maxLength={100} /></Field></div>
              <Field label="Sınav / alan"><Select name="sinav">{SINAVLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
              <Field label="Sınıf"><Select name="sinif">{SINIFLAR.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
              <Button type="submit" disabled={ekle.isPending}>Öğrenciyi ekle</Button>
              {ekle.error && <Hata>{hataMetni(ekle.error)}</Hata>}
            </form>
          )}
          <div className="relative">
            <Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden />
            <Input className="pl-9" aria-label="Öğrenci ara" placeholder="Öğrenci ara" value={arama} onChange={(e) => setArama(e.target.value)} />
          </div>
          {ogrenciler.isPending && <div className="mt-3"><Yukleniyor /></div>}
          <ul className="mt-2 divide-y">
            {liste.map((o) => {
              const son = durumlar.data?.get(o.id)?.last_login;
              return (
                <li key={o.id}>
                  <Link to={`/koc/ogrenci/${o.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/70">
                    <Avatar ad={o.full_name} />
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{o.full_name}</span><span className="block text-sm text-muted-foreground">{sinifYaz(o)}</span></span>
                    {!o.user_id ? <Etiket>Hesabı yok</Etiket> : son && <Etiket renk={son === bugun() ? "iyi" : "notr"}>{son === bugun() ? "Bugün girdi" : gunAyYaz(son)}</Etiket>}
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
          {ogrenciler.isSuccess && liste.length === 0 && <div className="mt-3"><Bos>{arama ? "Eşleşen öğrenci yok." : "Henüz öğrenci eklemedin."}</Bos></div>}
        </Card>
        <div className="grid min-w-0 gap-4">
          {ogrenciler.data && durumlar.data && (
            <Card title="İlgilenmen gerekenler" icon={TriangleAlert}>
              {dikkat.length === 0 && <Bos>Şu an her şey yolunda.</Bos>}
              <ul className="divide-y">
                {dikkat.slice(0, 8).map(({ o, u }) => (
                  <li key={o.id}>
                    <Link to={`/koc/ogrenci/${o.id}`} className="block py-2.5 hover:text-primary"><span className="font-semibold">{o.full_name}</span>{u.map((x) => <span key={x} className="block text-sm text-muted-foreground">{x}</span>)}</Link>
                  </li>
                ))}
              </ul>
              {dikkat.length > 8 && <p className="pt-2 text-sm text-muted-foreground">ve {dikkat.length - 8} öğrenci daha</p>}
            </Card>
          )}
          <KocLigi ogrenciler={hepsi.filter((o) => !o.league_hidden)} />
        </div>
      </div>
    </div>
  );
}

/** Koç ligi sınıf seçerek görür; her lig aynı sınıf ve alandaki öğrencilerden oluşur. */
function KocLigi({ ogrenciler }: { ogrenciler: Ogrenci[] }) {
  const siniflar = [...new Map(ogrenciler.map((o) => [sinifYaz(o), o])).entries()].sort(([a], [b]) => a.localeCompare(b, "tr", { numeric: true }));
  const [secili, setSecili] = useState("");
  const [ad, o] = siniflar.find(([k]) => k === secili) ?? siniflar[0] ?? [];
  if (!ad || !o) return null;
  return (
    <div className="grid gap-2">
      {siniflar.length > 1 && <Select aria-label="Lig sınıfı" value={ad} onChange={(e) => setSecili(e.target.value)}>{siniflar.map(([k]) => <option key={k}>{k}</option>)}</Select>}
      <Lig key={ad} ogrenciId={o.id} sinif={ad} kelimeVar={dilOgrencisi(o.exam_type)} />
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
      <div className="flex items-center gap-3"><Avatar ad={istek.full_name} /><div><p className="font-semibold">{istek.full_name}</p><p className="text-sm text-muted-foreground">{sinifYaz(istek)}</p></div></div>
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
