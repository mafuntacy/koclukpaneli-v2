import { Download, Share2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { Hata } from "@/components/ui/card";
import { useHesap } from "@/features/hesap/oturum";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { useOgrenci } from "@/features/ogrenciler/useOgrenci";
import { cn, hataMetni } from "@/lib/utils";
import { FlexYazi } from "./FlexYazi";
import { kartCiz } from "./kart";
import { kitapcik, netKisa, saat, sahneler, sayi, SEZON, sezonAdi, type Sahne, type SezonOzeti } from "./sezon";
import { useSezon } from "./useSezon";

export const OgrenciSezonSayfasi = () => <Sezon ogrenci={useHesap().data!.ogrenci!} geri="/ogrenci" />;

export function KocSezonSayfasi() {
  const id = useParams().id!;
  const { data, error, isPending } = useOgrenci(id);
  const geri = `/koc/ogrenci/${id}`;
  if (data) return <Sezon ogrenci={data} geri={geri} />;
  return <Perde geri={geri}>{!isPending && <Hata>{error ? hataMetni(error) : "Öğrenci bulunamadı."}</Hata>}</Perde>;
}

const RENK: Record<Sahne, string> = {
  kapak: "bg-[#ffb238] text-[#1c1440]",
  soru: "bg-[#1c1440] text-[#fff3dc]",
  sure: "bg-[#8fe3c0] text-[#123b34]",
  deneme: "bg-[#d6277f] text-white",
  zirve: "bg-[#fff3dc] text-[#1c1440]",
  guclu: "bg-[#b9a5ff] text-[#1c1440]",
  gunler: "bg-[#0f4c55] text-[#fff3dc]",
  fragman: "bg-[#1c1440] text-[#fff3dc]",
  unvan: "bg-[#ffb238] text-[#1c1440]",
  kart: "bg-[#1c1440] text-[#fff3dc]",
};

/** Telefonda tam ekran, bilgisayarda ortada hikâye boyunda. Ölçüler çerçevenin enine göredir (cqw). */
function Perde({ geri, className, children }: { geri: string; className?: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#120c2b]">
      <section aria-label={sezonAdi} className={cn("relative h-dvh w-full overflow-hidden bg-[#1c1440] text-[#fff3dc] transition-colors duration-300 [container-type:size] sm:h-[min(94dvh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl", className)}>
        {children}
        <Link to={geri} aria-label="Kapat" className="absolute top-[calc(env(safe-area-inset-top)+1.4rem)] right-3 z-30 grid size-11 place-items-center rounded-full focus-visible:outline-2"><X className="size-6" /></Link>
      </section>
    </div>
  );
}

function Sezon({ ogrenci, geri }: { ogrenci: Ogrenci; geri: string }) {
  const { ozet, hata } = useSezon(ogrenci.id);
  const [sira, setSira] = useState(0);
  const navigate = useNavigate();
  const liste = ozet ? sahneler(ozet) : [];
  const son = liste.length - 1;
  const git = (n: number) => setSira((s) => Math.max(0, Math.min(son, s + n)));
  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setSira((s) => Math.max(0, Math.min(son, s + 1)));
      else if (e.key === "ArrowLeft") setSira((s) => Math.max(0, s - 1));
      else if (e.key === "Escape") void navigate(geri);
    };
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  }, [son, geri, navigate]);
  // Arkadaki sayfa kaymasın.
  useEffect(() => {
    const onceki = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = onceki; };
  }, []);

  if (!ozet) return <Perde geri={geri}>{hata ? <div className="grid h-full place-items-center p-6"><Hata>{hataMetni(hata)}</Hata></div> : <p role="status" className="font-display grid h-full animate-pulse place-items-center text-xl font-bold">Sezonun hazırlanıyor</p>}</Perde>;
  const sahne = liste[sira]!;
  return (
    <Perde geri={geri} className={RENK[sahne]}>
      <div aria-hidden className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-30 flex gap-1">
        {liste.map((s, i) => <span key={s} className={cn("h-1 flex-1 rounded-full bg-current transition-opacity", i > sira && "opacity-30")} />)}
      </div>
      {sira > 0 && <button type="button" aria-label="Önceki" onClick={() => git(-1)} className={cn("absolute left-0 z-20 w-1/3 focus-visible:outline-2 focus-visible:-outline-offset-4", sahne === "kart" ? "top-0 h-24" : "inset-y-0")} />}
      {sira < son && <button type="button" aria-label="Sonraki" onClick={() => git(1)} className={cn("absolute inset-y-0 right-0 z-20 focus-visible:outline-2 focus-visible:-outline-offset-4", sira > 0 ? "w-2/3" : "w-full")} />}
      <div key={sahne} aria-live="polite" className="animate-belir h-full px-[8cqw] pt-[calc(env(safe-area-inset-top)+5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        {sahne === "kart" ? <Kart ogrenci={ogrenci} ozet={ozet} /> : <Icerik sahne={sahne} o={ozet} ogrenci={ogrenci} />}
      </div>
    </Perde>
  );
}

const ilkAd = (o: Ogrenci) => o.full_name.trim().split(/\s+/)[0]!;
const Ust = ({ children }: { children: ReactNode }) => <p className="font-display text-[7.5cqw] leading-[1.1] font-bold text-balance">{children}</p>;
const Alt = ({ children }: { children: ReactNode }) => <p className="mt-[5cqw] text-[5.2cqw] leading-snug font-medium text-pretty">{children}</p>;

/** Büyük sayı ekrana girerken sıfırdan sayar; hareketi kapatan kullanıcıda doğrudan yazılır. */
function Dev({ deger, yaz = sayi, className }: { deger: number; yaz?: (n: number) => string; className?: string }) {
  const [n, setN] = useState(() => (matchMedia("(prefers-reduced-motion: reduce)").matches ? deger : 0));
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bas = performance.now();
    let kare = requestAnimationFrame(function adim(t) {
      const x = Math.min(1, Math.max(0, (t - bas) / 900));
      setN(x === 1 ? deger : deger * (1 - (1 - x) ** 3));
      if (x < 1) kare = requestAnimationFrame(adim);
    });
    return () => cancelAnimationFrame(kare);
  }, [deger]);
  const uzun = yaz(deger).length;
  return (
    <p className={cn("font-display my-[3cqw] origin-left leading-none font-extrabold tracking-tight tabular-nums", className)} style={{ fontSize: `${Math.min(46, 150 / uzun)}cqw` }}>
      <span className="sr-only">{yaz(deger)}</span><span aria-hidden>{yaz(n)}</span>
    </p>
  );
}

function Icerik({ sahne, o, ogrenci }: { sahne: Exclude<Sahne, "kart">; o: SezonOzeti; ogrenci: Ogrenci }) {
  const marka = SEZON.ad.toLocaleUpperCase("tr");
  switch (sahne) {
    case "kapak": return (
      <div className="flex h-full flex-col">
        <h1 className="sr-only">{sezonAdi}</h1>
        {[0.35, 0.7, 1.3, 2.5].map((u, i) => <FlexYazi key={u} yazi={marka} uzat={u} className={cn("mb-[3cqw]", i === 3 ? "text-[#d6277f]" : "text-[#fff3dc]")} />)}
        <p className="font-display flex justify-between text-[5.4cqw] font-extrabold"><span>{SEZON.slogan}</span><span>{SEZON.yil}</span></p>
        <div className="mt-auto"><Ust>{o.fragman ? `${ilkAd(ogrenci)}, yeni sezonun fragmanı hazır.` : `${ilkAd(ogrenci)}, ${SEZON.yil} sezonun yayında.`}</Ust><Alt>Başlamak için dokun</Alt></div>
      </div>
    );
    case "soru": {
      const kitap = kitapcik(o.soru, ogrenci.exam_type);
      return <Orta><Ust>Bu yıl tam</Ust><Dev deger={o.soru} className="text-[#ffb238]" /><Ust>soru çözdün.</Ust><Alt>{kitap ? `Üst üste koysak ${kitap} eder. Kütüphaneciler tedirgin.` : "Isınma turu bile böyleyse, rakipler düşünsün."}</Alt></Orta>;
    }
    case "sure": {
      const s = saat(o.dakika), film = Math.floor(o.dakika / 120);
      return <Orta><Ust>Masanın başında geçen süre:</Ust><Dev deger={s} className="text-[#0f6a55]" /><Ust>saat.</Ust><Alt>{film >= 2 ? `İkişer saatten ${sayi(film)} film izleyebilirdin. Sen kendi filmini çektin.` : "Jenerik yeni aktı, film uzun."}</Alt></Orta>;
    }
    case "deneme": return <Orta><Ust>{o.deneme === 1 ? "Sahneye çıktın:" : "Sahneye defalarca çıktın:"}</Ust><Dev deger={o.deneme} className="text-[#ffd27d]" /><Ust>deneme.</Ust><Alt>Bu denemelerde {sayi(o.denemeSorusu)} soruyu işaretledin. Hepsi gerçek sınavın provasıydı.</Alt></Orta>;
    case "zirve": {
      const z = o.zirve!;
      return (
        <Orta>
          <Ust>{z.netler.length === 1 ? "Açılış netin:" : "Yılın en iyi sahnesi:"}</Ust>
          <Dev deger={z.net} yaz={netKisa} className="text-[#d6277f]" />
          <Ust>{z.tur === "deneme" ? "net." : `${z.tur} neti.`}</Ust>
          {z.netler.length >= 3 && <Cizgi netler={z.netler} />}
          <Alt>{z.artis >= 1 ? `İlk denemenden tam ${netKisa(z.artis)} net yukarıda. Flex hakkın doğdu.` : z.netler.length === 1 ? "Devam filmi daha iyi olacak." : "Çıtayı ilk denemede koydun, sırada onu aşmak var."}</Alt>
        </Orta>
      );
    }
    case "guclu": return <Orta><Ust>En güçlü sahnen:</Ust><p className="font-display my-[5cqw] text-[13cqw] leading-[0.98] font-extrabold text-balance text-[#1c1440]">{o.guclu!.ad}</p><p className="font-display text-[20cqw] leading-none font-extrabold text-white">%{o.guclu!.oran}</p><Alt>{o.guclu!.tur && `${o.guclu!.tur} denemelerinde `}bu bölümdeki {o.guclu!.oran === 100 ? "bütün soruları" : `soruların yüzde ${o.guclu!.oran} kadarını`} doğru yaptın. Burası senin bölgen.</Alt></Orta>;
    case "gunler": return <Orta><Ust>Bu yıl</Ust><Dev deger={o.girisler.length} className="text-[#8fe3c0]" /><Ust>gün buradaydın.</Ust><Takvim gunler={o.girisler} /><Alt>{o.seri >= 3 ? `En uzun serin ${o.seri} gün.` : "Her nokta bir gün."}{o.rozet >= 2 && ` Yolda ${o.rozet} rozet topladın.`}</Alt></Orta>;
    case "fragman": return <Orta><p className="font-display text-[15cqw] leading-[0.98] font-extrabold">{SEZON.yil} fragmandı.</p><p className="font-display mt-[4cqw] text-[15cqw] leading-[0.98] font-extrabold text-[#ffb238]">Asıl film {SEZON.yil + 1}'de.</p><Alt>Panelde henüz kayıtlı çalışman yok. İlk denemeni ya da görevini girdiğin gün yeni sezonun çekimleri başlar.</Alt></Orta>;
    case "unvan": return (
      <Orta>
        <Ust>{o.fragman ? "Yeni sezondaki rolün:" : "Bu sezondaki rolün:"}</Ust>
        <div className="my-[6cqw] grid gap-[3cqw] text-[#d6277f]"><p className="sr-only">{o.unvan.ad}</p>{o.unvan.ad.toLocaleUpperCase("tr").split(" ").map((k) => <FlexYazi key={k} yazi={k} uzat={Math.min(2.2, k.length / 4)} />)}</div>
        <Alt>{o.unvan.neden}</Alt>
      </Orta>
    );
  }
}

const Orta = ({ children }: { children: ReactNode }) => <div className="flex h-full flex-col justify-center">{children}</div>;

function Cizgi({ netler }: { netler: number[] }) {
  const en = Math.max(...netler), az = Math.min(...netler), fark = en - az || 1;
  const x = (i: number) => 4 + (i * 292) / (netler.length - 1), y = (n: number) => 92 - ((n - az) * 80) / fark;
  const tepe = netler.indexOf(en);
  return (
    <figure className="mt-[6cqw]">
      <svg viewBox="0 0 300 100" className="w-full overflow-visible" role="img" aria-label={`Netlerin sırayla: ${netler.map(netKisa).join(", ")}`}>
        <polyline points={netler.map((n, i) => `${x(i)},${y(n)}`).join(" ")} fill="none" stroke="#1c1440" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(tepe)} cy={y(en)} r="8" fill="#d6277f" stroke="#fff3dc" strokeWidth="3" />
      </svg>
      <figcaption className="mt-[2cqw] flex justify-between text-[3.8cqw] font-semibold"><span>İlk deneme: {netKisa(netler[0]!)}</span><span>{netler.length} deneme</span></figcaption>
    </figure>
  );
}

const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
/** Girilen günler, ay ay noktalarla. */
function Takvim({ gunler }: { gunler: string[] }) {
  const kume = new Set(gunler);
  const ilk = Number([...gunler].sort()[0]!.slice(5, 7)), sonAy = Number(SEZON.son.slice(5, 7));
  return (
    <div aria-hidden className="mt-[6cqw] grid gap-[1.6cqw]">
      {Array.from({ length: sonAy - ilk + 1 }, (_, i) => ilk + i).map((ay) => (
        <div key={ay} className="flex items-center gap-[2cqw]">
          <span className="w-[9cqw] shrink-0 text-[3.8cqw] font-semibold">{AYLAR[ay - 1]}</span>
          <span className="grid flex-1 grid-cols-[repeat(31,1fr)] gap-[0.5cqw]">
            {Array.from({ length: new Date(Date.UTC(SEZON.yil, ay, 0)).getUTCDate() }, (_, g) => <span key={g} className={cn("h-[4.5cqw] rounded-full", kume.has(`${SEZON.yil}-${String(ay).padStart(2, "0")}-${String(g + 1).padStart(2, "0")}`) ? "bg-[#ffb238]" : "bg-white/15")} />)}
          </span>
        </div>
      ))}
    </div>
  );
}

function Kart({ ogrenci, ozet }: { ogrenci: Ogrenci; ozet: SezonOzeti }) {
  const [netGoster, setNetGoster] = useState(true);
  const [kart, setKart] = useState<{ dosya: File; adres: string } | null>(null);
  const [hata, setHata] = useState<unknown>(null);
  const ad = ilkAd(ogrenci);
  // Kart dokunmadan önce hazır olmalı: telefonlar paylaşma penceresini yalnızca dokunuşun hemen ardından açar.
  const veri = useRef(ozet);
  useEffect(() => {
    let iptal = false, adres = "";
    kartCiz(ad, veri.current, netGoster).then((dosya) => {
      if (iptal) return;
      adres = URL.createObjectURL(dosya);
      setKart({ dosya, adres });
    }, (e: unknown) => { if (!iptal) setHata(e); });
    return () => { iptal = true; if (adres) URL.revokeObjectURL(adres); };
  }, [ad, netGoster]);
  const paylas = async () => {
    try { await navigator.share({ files: [kart!.dosya] }); } catch (e) { if ((e as Error).name !== "AbortError") setHata(e); }
  };
  const paylasilir = kart && Boolean(navigator.canShare?.({ files: [kart.dosya] }));
  return (
    <div className="relative z-10 flex h-full flex-col items-center gap-3">
      <div className="relative min-h-0 w-full flex-1">
        {kart && <img src={kart.adres} alt={`${ad} için ${sezonAdi} kartı`} className="absolute inset-0 m-auto max-h-full max-w-full rounded-2xl" />}
      </div>
      {hata !== null && <p role="alert" className="rounded-xl bg-white px-3 py-2 text-sm text-destructive">{hataMetni(hata)}</p>}
      {ozet.zirve && <label className="flex items-center gap-2 py-1 text-sm font-semibold"><input type="checkbox" className="size-5 accent-[#ffb238]" checked={netGoster} onChange={(e) => setNetGoster(e.target.checked)} /> Netim kartta görünsün</label>}
      <div className="flex flex-wrap justify-center gap-2">
        {paylasilir && <button type="button" onClick={() => void paylas()} className={cn(buttonVariants(), "h-12 bg-[#ffb238] px-6 text-[#1c1440] hover:bg-[#ffc260]")}><Share2 /> Paylaş</button>}
        {kart && <a href={kart.adres} download={kart.dosya.name} className={cn(buttonVariants(), "h-12 px-6", paylasilir ? "bg-white/15 hover:bg-white/25" : "bg-[#ffb238] text-[#1c1440] hover:bg-[#ffc260]")}><Download /> Kartı indir</a>}
      </div>
    </div>
  );
}
