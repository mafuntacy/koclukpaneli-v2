import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookA, Check, Languages, Layers, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Bos, Card, Etiket, Hata, Ilerleme, Sayi, Yukleniyor } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { cevir, kelimeleriAyikla, tekrarZamani, type Kelime } from "./kelime";

const EN_FAZLA = 50;

/** koc: listeyi yalnızca görür. Öğrenci ekler, tekrar eder ve siler. */
export function Kelimeler({ ogrenci, koc }: { ogrenci: Ogrenci; koc: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["kelimeler", ogrenci.id];
  const [arama, setArama] = useState("");
  const kelimeler = useQuery({
    queryKey,
    queryFn: async () => {
      // Sunucu tek istekte en çok 1000 satır döndürür.
      const hepsi: Kelime[] = [];
      for (let i = 0; ; i += 1000) {
        const { data, error } = await supabase.from("vocabulary").select("id, word, meaning, level, next_review, created_at")
          .eq("student_id", ogrenci.id).order("created_at", { ascending: false }).order("id").range(i, i + 999);
        if (error) throw error;
        hepsi.push(...(data as Kelime[]));
        if (data.length < 1000) return hepsi;
      }
    },
  });
  const yenile = () => queryClient.invalidateQueries({ queryKey });
  const sil = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vocabulary").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: yenile,
  });

  if (kelimeler.isPending) return <Yukleniyor />;
  if (kelimeler.error) return <Hata>{hataMetni(kelimeler.error)}</Hata>;
  const liste = kelimeler.data;
  const bekleyen = tekrarZamani(liste, bugun());
  const ara = arama.toLocaleLowerCase("tr");
  const gorunen = liste.filter((k) => `${k.word} ${k.meaning}`.toLocaleLowerCase("tr").includes(ara));
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Sayi dikey icon={BookA} deger={liste.length} ad="kelime" />
        <Sayi dikey icon={Layers} deger={bekleyen.length} ad="tekrar bekliyor" renk="vurgu" />
        <Sayi dikey icon={Check} deger={liste.filter((k) => k.level === 5).length} ad="iyi biliniyor" renk="iyi" />
      </div>
      {!koc && <Calisma bekleyen={bekleyen} bos={!liste.length} yenile={yenile} />}
      {!koc && <KelimeEkle ogrenci={ogrenci} mevcut={liste} yenile={yenile} />}
      <Card title={koc ? "Kelime listesi" : "Kelimelerim"} icon={BookA}>
        {liste.length > 5 && (
          <div className="relative mb-2">
            <Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden />
            <Input className="pl-9" aria-label="Kelime ara" placeholder="Kelime ara" value={arama} onChange={(e) => setArama(e.target.value)} />
          </div>
        )}
        {sil.error && <Hata>{hataMetni(sil.error)}</Hata>}
        {gorunen.length === 0 && <Bos>{arama ? "Eşleşen kelime yok." : koc ? "Öğrenci henüz kelime eklemedi." : "Henüz kelime eklemedin."}</Bos>}
        <ul className="divide-y">
          {gorunen.map((k) => (
            <li key={k.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words" lang="en">{k.word}</p>
                <p className="text-sm break-words text-muted-foreground">{k.meaning}</p>
              </div>
              <div className="text-right">
                <span className="flex justify-end gap-0.5" role="img" aria-label={`Seviye ${k.level}, en fazla 5`}>
                  {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`size-2 rounded-full ${n <= k.level ? "bg-primary" : "bg-border"}`} />)}
                </span>
                <p className="mt-1 text-xs text-muted-foreground">{k.next_review <= bugun() ? "tekrar et" : gunAyYaz(k.next_review)}</p>
              </div>
              {!koc && <Button variant="ghost" size="icon" aria-label={`${k.word} kelimesini sil`} disabled={sil.isPending} onClick={() => sil.mutate(k.id)}><Trash2 /></Button>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Calisma({ bekleyen, bos, yenile }: { bekleyen: Kelime[]; bos: boolean; yenile: () => Promise<unknown> }) {
  const [acik, setAcik] = useState(false);
  const [yapilan, setYapilan] = useState(0);
  const kelime = bekleyen[0];
  const cevapla = useMutation({
    mutationFn: async (bildi: boolean) => {
      const { error } = await supabase.rpc("review_word", { _id: kelime!.id, _known: bildi });
      if (error) throw error;
    },
    onSuccess: async () => { setAcik(false); setYapilan((n) => n + 1); await yenile(); },
  });
  if (!kelime)
    return bos ? null : (
      <Card><p className="text-center font-semibold">🎉 Bugünkü tekrarların bitti{yapilan > 0 && `, ${yapilan} kelime çalıştın`}.</p></Card>
    );
  return (
    <section className="koyu-zemin rounded-2xl p-5 text-center shadow-soft" aria-label="Kelime tekrarı">
      <div className="flex items-center justify-between text-sm opacity-85"><span>Tekrar zamanı</span><span>{yapilan + 1} / {yapilan + bekleyen.length}</span></div>
      <Ilerleme className="mt-2 bg-white/15" deger={yapilan} en={yapilan + bekleyen.length} ad="Tekrar ilerlemesi" />
      <p className="font-display mt-8 text-3xl font-bold break-words" lang="en">{kelime.word}</p>
      <p className="mt-3 min-h-7 text-lg text-highlight" aria-live="polite">{acik && kelime.meaning}</p>
      <div className="mt-6 flex justify-center gap-3">
        {!acik ? <Button variant="highlight" onClick={() => setAcik(true)}>Anlamını göster</Button> : (
          <>
            <Button className="bg-white/15 hover:bg-white/25" disabled={cevapla.isPending} onClick={() => cevapla.mutate(false)}><X /> Bilemedim</Button>
            <Button variant="highlight" disabled={cevapla.isPending} onClick={() => cevapla.mutate(true)}><Check /> Bildim</Button>
          </>
        )}
      </div>
      {cevapla.error && <Hata>{hataMetni(cevapla.error)}</Hata>}
    </section>
  );
}

type Satir = { word: string; meaning: string };
const TURENG = (k: string) => `https://tureng.com/tr/turkce-ingilizce/${encodeURIComponent(k)}`;

function KelimeEkle({ ogrenci, mevcut, yenile }: { ogrenci: Ogrenci; mevcut: Kelime[]; yenile: () => Promise<unknown> }) {
  const [toplu, setToplu] = useState(false);
  const [bilgi, setBilgi] = useState("");
  const ekle = useMutation({
    mutationFn: async (kelimeler: Satir[]) => {
      const { error } = await supabase.from("vocabulary").insert(kelimeler.map((k) => ({ word: k.word.trim(), meaning: k.meaning.trim(), student_id: ogrenci.id })));
      if (error) throw error.code === "23505" ? new Error("Bu kelime listende zaten var.") : error;
      return kelimeler.length;
    },
    onSuccess: async (n) => { setBilgi(`${n} kelime eklendi.`); await yenile(); },
  });
  const kaydet = (k: Satir[], bitti: () => void) => ekle.mutate(k, { onSuccess: bitti });
  return (
    <Card title="Kelime ekle" icon={Plus} alt="Türkçesini sözlükten biz buluruz, istersen değiştir" action={<Button size="sm" variant="outline" onClick={() => { setToplu(!toplu); setBilgi(""); ekle.reset(); }}>{toplu ? "Tek tek ekle" : "Toplu ekle"}</Button>}>
      {toplu ? <TopluEkle mevcut={mevcut} bekliyor={ekle.isPending} kaydet={kaydet} /> : <TekEkle bekliyor={ekle.isPending} kaydet={kaydet} />}
      {ekle.error && <Hata>{hataMetni(ekle.error)}</Hata>}
      {bilgi && !ekle.error && <p role="status" className="mt-3 text-sm font-medium text-success">{bilgi}</p>}
    </Card>
  );
}

type EkleProps = { bekliyor: boolean; kaydet: (k: Satir[], bitti: () => void) => void };

function TekEkle({ bekliyor, kaydet }: EkleProps) {
  const [kelime, setKelime] = useState("");
  const [anlam, setAnlam] = useState("");
  // Öğrencinin kendi yazdığı anlamın üstüne sözlük karşılığı yazılmaz.
  const [elle, setElle] = useState(false);
  const [durum, setDurum] = useState<"" | "bulundu" | "yok">("");
  const kutu = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (elle) return;
    if (kelime.trim().length < 2) { setAnlam(""); setDurum(""); return; }
    let gecerli = true;
    const t = setTimeout(() => {
      cevir(kelime).catch(() => null).then((c) => { if (gecerli) { setAnlam(c ?? ""); setDurum(c ? "bulundu" : "yok"); } });
    }, 350);
    return () => { gecerli = false; clearTimeout(t); };
  }, [kelime, elle]);
  function gonder(e: FormEvent) {
    e.preventDefault();
    kaydet([{ word: kelime, meaning: anlam }], () => { setKelime(""); setAnlam(""); setElle(false); setDurum(""); kutu.current?.focus(); });
  }
  return (
    <form onSubmit={gonder} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <Field label="İngilizce kelime"><Input ref={kutu} required maxLength={100} lang="en" autoCapitalize="none" autoComplete="off" value={kelime} onChange={(e) => setKelime(e.target.value)} /></Field>
      <Field label="Anlamı"><Input required maxLength={200} autoComplete="off" value={anlam} onChange={(e) => { setAnlam(e.target.value); setElle(e.target.value !== ""); }} /></Field>
      <Button type="submit" className="h-11" disabled={bekliyor}>Ekle</Button>
      {!elle && durum && (
        <p role="status" className="text-sm text-muted-foreground sm:col-span-3">
          {durum === "bulundu" ? "Anlamı sözlükten geldi, uymuyorsa düzelt." : <>Sözlükte bulunamadı, anlamını kendin yaz. <a className="text-primary underline" target="_blank" rel="noreferrer" href={TURENG(kelime.trim())}>Tureng'de ara</a></>}
        </p>
      )}
    </form>
  );
}

function TopluEkle({ mevcut, bekliyor, kaydet }: EkleProps & { mevcut: Kelime[] }) {
  const [metin, setMetin] = useState("");
  const [satirlar, setSatirlar] = useState<Satir[] | null>(null);
  const varolan = new Set(mevcut.map((k) => k.word.trim().toLowerCase()));
  const yeniler = kelimeleriAyikla(metin).filter((k) => !varolan.has(k.word.toLowerCase()));
  const hazirla = useMutation({
    mutationFn: () => Promise.all(yeniler.map(async (k) => ({ ...k, meaning: k.meaning || (await cevir(k.word)) || "" }))),
    onSuccess: setSatirlar,
  });
  if (!satirlar)
    return (
      <div className="grid gap-3">
        <Field label={`Her satıra bir kelime yaz (en fazla ${EN_FAZLA})`}>
          <Textarea value={metin} onChange={(e) => setMetin(e.target.value)} lang="en" autoCapitalize="none" placeholder={"abandon\nkeen\ngive up - vazgeçmek"} />
        </Field>
        <div className="flex items-center gap-3">
          <Button disabled={!yeniler.length || yeniler.length > EN_FAZLA || hazirla.isPending} onClick={() => hazirla.mutate()}><Languages /> {yeniler.length} kelimeyi çevir</Button>
          {yeniler.length > EN_FAZLA && <Etiket renk="kotu">En fazla {EN_FAZLA}</Etiket>}
        </div>
        {hazirla.error && <Hata>{hataMetni(hazirla.error)}</Hata>}
      </div>
    );
  const eksik = satirlar.filter((s) => !s.meaning.trim()).length;
  const dolu = satirlar.filter((s) => s.meaning.trim());
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">Anlamları kontrol et, uymayanı düzelt.{eksik > 0 && ` Anlamı boş kalan ${eksik} kelime eklenmez.`}</p>
      <ul className="grid gap-2">
        {satirlar.map((s, i) => (
          <li key={s.word} className="grid grid-cols-[2fr_3fr_auto] items-center gap-2">
            <span className="font-semibold break-words" lang="en">{s.word}</span>
            <Input aria-label={`${s.word} anlamı`} placeholder="Anlamını yaz" maxLength={200} value={s.meaning} onChange={(e) => setSatirlar(satirlar.map((x, j) => (j === i ? { ...x, meaning: e.target.value } : x)))} />
            <Button size="icon" variant="ghost" aria-label={`${s.word} kelimesini çıkar`} onClick={() => setSatirlar(satirlar.filter((_, j) => j !== i))}><X /></Button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button disabled={!dolu.length || bekliyor} onClick={() => kaydet(dolu, () => { setSatirlar(null); setMetin(""); })}>{dolu.length} kelimeyi ekle</Button>
        <Button variant="ghost" onClick={() => setSatirlar(null)}>Geri dön</Button>
      </div>
    </div>
  );
}
