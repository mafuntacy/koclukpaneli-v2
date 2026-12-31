import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BookOpenCheck, CalendarCheck2, CalendarDays, ChartNoAxesColumnIncreasing, ChevronLeft, ChevronRight, ListChecks } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Bos, Card, Etiket, Hata, Sayi, Yukleniyor } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { TUR_ADI } from "@/features/denemeler/bolumler";
import { denemeNeti, netYaz, type Deneme } from "@/features/denemeler/sonuc";
import { sinavAdi } from "@/features/ogrenciler/sinavlar";
import { sonucYaz } from "@/features/program/program";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz, gunEkle, gunYaz, haftaBasi, tarihYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";

type Sonuc = { solved: number | null; minutes: number | null };
type Ozet = {
  full_name: string;
  exam_type: string;
  week_start: string;
  tasks: (Sonuc & { date: string; subject: string; topic: string; completed: boolean })[];
  homework: (Sonuc & { subject: string; topic: string; due_date: string; target_count: number | null; submitted: boolean })[];
  exams: Omit<Deneme, "id" | "total" | "note" | "entered_by_student">[];
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Giriş istemez: bağlantıdaki gizli anahtarla yalnızca haftalık özeti gösterir. */
export function VeliSayfasi() {
  const anahtar = useParams().anahtar!;
  const [hafta, setHafta] = useState(haftaBasi(bugun()));
  const gecerli = UUID.test(anahtar);
  const { data, error, isPending } = useQuery({
    queryKey: ["veli", anahtar, hafta],
    enabled: gecerli,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("parent_summary", { _token: anahtar, _week: hafta });
      if (error) throw error;
      return data as Ozet | null;
    },
  });

  if (gecerli && isPending) return <Cerceve><Yukleniyor /></Cerceve>;
  if (error) return <Cerceve><Hata>{hataMetni(error)}</Hata></Cerceve>;
  if (!data) return <Cerceve><Card title="Bağlantı geçerli değil"><p className="text-sm">Bu bağlantı kapatılmış ya da yenilenmiş olabilir. Koçtan yeni bağlantı iste.</p></Card></Cerceve>;

  const biten = data.tasks.filter((g) => g.completed).length;
  const soru = data.tasks.reduce((t, g) => t + (g.solved ?? 0), 0) + data.homework.reduce((t, o) => t + (o.submitted ? o.solved ?? 0 : 0), 0);
  const teslim = data.homework.filter((o) => o.submitted).length;
  const gunler = [...new Set(data.tasks.map((g) => g.date))];
  return (
    <Cerceve>
      <div className="koyu-zemin rounded-3xl p-5 shadow-soft">
        <p className="text-sm opacity-80">{sinavAdi(data.exam_type)}, veli özeti</p>
        <h1 className="text-2xl font-extrabold">{data.full_name}</h1>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-2xl border bg-card p-1.5 shadow-soft">
        <Button variant="outline" size="icon" aria-label="Önceki hafta" onClick={() => setHafta(gunEkle(hafta, -7))}><ChevronLeft /></Button>
        <p className="font-display font-bold">{gunAyYaz(hafta)} - {gunAyYaz(gunEkle(hafta, 6))}</p>
        <Button variant="outline" size="icon" aria-label="Sonraki hafta" disabled={hafta >= haftaBasi(bugun())} onClick={() => setHafta(gunEkle(hafta, 7))}><ChevronRight /></Button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Sayi dikey icon={CalendarCheck2} renk="iyi" deger={`${biten}/${data.tasks.length}`} ad="görev tamam" />
        <Sayi dikey icon={ListChecks} deger={soru} ad="soru çözüldü" />
        <Sayi dikey icon={BookOpenCheck} renk="vurgu" deger={`${teslim}/${data.homework.length}`} ad="ödev teslim" />
      </div>
      <Card title="Haftalık görevler" icon={CalendarDays}>
        {data.tasks.length === 0 && <Bos>Bu hafta görev yok.</Bos>}
        {gunler.map((gun) => (
          <section key={gun} className="mt-3 first-of-type:mt-0">
            <h3 className="text-sm font-semibold">{gunYaz(gun)}</h3>
            <ul>
              {data.tasks.filter((g) => g.date === gun).map((g, i) => (
                <Satir key={i} ad={`${g.subject}: ${g.topic}`} alt={sonucYaz(g)} tamam={g.completed} durum={g.completed ? "Tamamlandı" : gun < bugun() ? "Yapılmadı" : "Bekliyor"} />
              ))}
            </ul>
          </section>
        ))}
      </Card>
      <Card title="Bu haftanın ödevleri" icon={BookOpenCheck}>
        {data.homework.length === 0 && <Bos>Bu hafta teslim günü olan ödev yok.</Bos>}
        <ul>
          {data.homework.map((o, i) => (
            <Satir key={i} ad={`${o.subject}: ${o.topic}`} tamam={o.submitted}
              alt={[`Son gün: ${gunYaz(o.due_date)}`, o.target_count && `${o.target_count} soru`, o.submitted && sonucYaz(o)].filter(Boolean).join(" · ")}
              durum={o.submitted ? "Teslim edildi" : o.due_date < bugun() ? "Teslim edilmedi" : "Bekliyor"} />
          ))}
        </ul>
      </Card>
      <Card title="Son denemeler" icon={ChartNoAxesColumnIncreasing}>
        {data.exams.length === 0 && <Bos>Henüz deneme girilmedi.</Bos>}
        <ul>
          {data.exams.map((d, i) => (
            <li key={i} className="flex items-start justify-between gap-3 py-2 text-sm">
              <span><span className="font-medium">{d.name}</span><span className="block text-muted-foreground">{TUR_ADI[d.kind]} · {tarihYaz(d.exam_date)}</span></span>
              <span className="shrink-0 font-semibold">{netYaz(denemeNeti(d as Deneme))} net</span>
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-center text-xs text-muted-foreground">Bu bağlantıya sahip herkes bu özeti görebilir. <Link to="/gizlilik" className="underline">Gizlilik</Link></p>
    </Cerceve>
  );
}

const Cerceve = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto grid max-w-xl gap-4 p-4 py-6"><Logo />{children}</main>
);
const Satir = ({ ad, alt, durum, tamam }: { ad: string; alt: string; durum: string; tamam: boolean }) => (
  <li className="flex items-start justify-between gap-3 py-2 text-sm">
    <span>{ad}{alt && <span className="block text-muted-foreground">{alt}</span>}</span>
    <Etiket renk={tamam ? "iyi" : durum === "Bekliyor" ? "notr" : "kotu"}>{durum}</Etiket>
  </li>
);
