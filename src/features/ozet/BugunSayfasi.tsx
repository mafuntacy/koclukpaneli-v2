import { useMutation } from "@tanstack/react-query";
import { Award, BookA, BookOpenCheck, CalendarCheck2, ChevronRight, Clock3, Flame, ListChecks, TimerReset, Trophy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Bos, Card, Etiket, Hata, Ilerleme, Sayi } from "@/components/ui/card";
import { BildirimDaveti } from "@/features/bildirim/Ayarlar";
import { useDenemeler } from "@/features/denemeler/useDenemeler";
import { netYaz } from "@/features/denemeler/sonuc";
import { useOturum } from "@/features/hesap/oturum";
import { KonuTekrari } from "@/features/konular/KonuTekrari";
import { useLig } from "@/features/lig/lig";
import { OdakSayaci } from "@/features/odak/OdakSayaci";
import { useOdevler } from "@/features/odevler/useOdevler";
import type { Sekme } from "@/features/ogrenciler/sekmeler";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { gorevOzeti, type Gorev } from "@/features/program/program";
import { siradakiler, useRozetler, useSayilar } from "@/features/rozetler/rozet";
import { RozetKutusu } from "@/features/rozetler/Rozetler";
import { BasvuruKarti } from "@/features/sayac/BasvuruKarti";
import { SinavSayaclari } from "@/features/sayac/SinavSayaclari";
import { SezonDaveti } from "@/features/sezon/SezonDaveti";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz, gunYaz } from "@/lib/tarih";
import { cn, hataMetni } from "@/lib/utils";
import { Hedefler } from "./Hedefler";
import { useYakinGorevler } from "./veriler";

/** Öğrencinin açılış ekranı. */
export function BugunSayfasi({ ogrenci, git }: { ogrenci: Ogrenci; git: (s: Sekme) => void }) {
  const uid = useOturum().session!.user.id;
  const [odak, setOdak] = useState<{ id: string } | null>(null);
  const gorevler = useYakinGorevler(ogrenci.id);
  const denemeler = useDenemeler(ogrenci.id);
  const odevler = useOdevler(ogrenci.id);
  const sayilar = useSayilar(ogrenci.id);
  const seri = sayilar.data?.streak ?? 0;
  const bugunku = gorevler.data?.filter((g) => g.task_date === bugun()) ?? [];
  const geciken = gorevler.data?.filter((g) => g.task_date < bugun() && !g.completed) ?? [];
  const bekleyenOdev = odevler.data?.filter((o) => !o.submitted_at && o.due_date >= bugun()).length ?? 0;
  const hata = gorevler.error ?? denemeler.error ?? odevler.error ?? sayilar.error;
  return (
    <div className="grid gap-4">
      <section className="koyu-zemin rounded-3xl p-5 shadow-soft sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm opacity-80">{gunYaz(bugun())}</p>
            <h1 className="text-2xl leading-tight font-extrabold sm:text-3xl">Merhaba, {ogrenci.full_name.split(" ")[0]} 👋</h1>
          </div>
          {seri > 0 && <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-highlight px-3 py-1.5 text-sm font-bold text-highlight-foreground"><Flame className="size-4" aria-hidden />{seri} gün seri</span>}
        </div>
        <SinavSayaclari ogrenci={ogrenci} />
      </section>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      <SezonDaveti adres="/ogrenci/sezon" />
      <BildirimDaveti uid={uid} />
      <BasvuruKarti ogrenci={ogrenci} />
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <Sayi icon={ListChecks} deger={sayilar.data?.week_solved ?? "…"} ad="son 7 günde soru" />
        <Sayi icon={Clock3} deger={sayilar.data ? `${netYaz(Math.round(sayilar.data.minutes / 6) / 10)} sa` : "…"} ad="toplam çalışma" />
        <Sayi icon={CalendarCheck2} deger={sayilar.data?.tasks_done ?? "…"} ad="biten görev" renk="iyi" />
        <Sayi icon={BookOpenCheck} deger={odevler.data ? bekleyenOdev : "…"} ad="bekleyen ödev" renk="vurgu" />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid min-w-0 gap-4">
          <BugunKarti bugunku={bugunku} geciken={geciken} yukleniyor={gorevler.isPending} git={git} odakla={(id) => { setOdak({ id }); document.getElementById("odak")?.scrollIntoView({ behavior: "smooth" }); }} />
          <KonuTekrari ogrenci={ogrenci} />
          <RozetOzeti ogrenciId={ogrenci.id} git={git} />
        </div>
        <div className="grid min-w-0 gap-4">
          <OdakSayaci gorevler={[...bugunku, ...geciken]} secilen={odak} />
          <Hedefler ogrenci={ogrenci} denemeler={denemeler.data ?? []} />
          <LigOzeti ogrenciId={ogrenci.id} git={git} />
          {(ogrenci.exam_type === "YDT" || ogrenci.exam_type === "YDS") && (
            <Kisayol icon={<BookA className="size-5" />} baslik="Kelime çalış" alt="Kelimelerini tekrar et, lig puanı kazan" tikla={() => git("kelimeler")} />
          )}
        </div>
      </div>
    </div>
  );
}

function BugunKarti({ bugunku, geciken, yukleniyor, git, odakla }: { bugunku: Gorev[]; geciken: Gorev[]; yukleniyor: boolean; git: (s: Sekme) => void; odakla: (id: string) => void }) {
  const biten = bugunku.filter((g) => g.completed).length;
  const hepsi = bugunku.length > 0 && biten === bugunku.length;
  return (
    <Card title="Bugünün programı" icon={CalendarCheck2} alt={hepsi ? "Hepsi tamam, güzel iş! 🎉" : bugunku.length ? "Önce en önemli adıma odaklan" : undefined}
      action={bugunku.length > 0 && <Etiket renk={hepsi ? "iyi" : "ana"}>{biten}/{bugunku.length}</Etiket>}>
      {bugunku.length > 0 && <Ilerleme className="mb-3" deger={biten} en={bugunku.length} ad="Bugünün ilerlemesi" />}
      {!yukleniyor && bugunku.length === 0 && <Bos>Bugün için görev yok. Ödevlerine ya da tekrarlarına bakabilirsin.</Bos>}
      <ul className="divide-y">{bugunku.map((g) => <HizliGorev key={g.id} gorev={g} odakla={odakla} />)}</ul>
      {geciken.length > 0 && (
        <details className="mt-3 rounded-xl bg-highlight/15 px-3 py-2">
          <summary className="flex items-center justify-between text-sm font-semibold">Son bir haftadan kalan {geciken.length} görev <ChevronRight className="size-4" aria-hidden /></summary>
          <ul className="divide-y">{geciken.map((g) => <HizliGorev key={g.id} gorev={g} odakla={odakla} />)}</ul>
        </details>
      )}
      <Button variant="ghost" className="mt-2 w-full" onClick={() => git("program")}>Haftanın tamamını gör <ChevronRight /></Button>
    </Card>
  );
}

function HizliGorev({ gorev: g, odakla }: { gorev: Gorev; odakla: (id: string) => void }) {
  const isaretle = useMutation({
    mutationFn: async (tamam: boolean) => {
      const { error } = await supabase.rpc("log_study_task", { _task_id: g.id, _completed: tamam, _solved: g.solved || null, _minutes: g.minutes || null });
      if (error) throw error;
    },
  });
  // Kaydedilirken seçim hemen görünür.
  const tamam = isaretle.isPending || isaretle.isSuccess ? isaretle.variables : g.completed;
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-6 shrink-0 accent-primary" checked={tamam} disabled={isaretle.isPending} onChange={(e) => isaretle.mutate(e.target.checked)} />
          <span className="min-w-0">
            <span className={cn("block font-semibold", tamam && "text-muted-foreground line-through")}>{g.subject}: {g.topic}</span>
            <span className="block text-sm text-muted-foreground">{[g.task_date < bugun() && gunAyYaz(g.task_date), gorevOzeti(g)].filter(Boolean).join(" · ")}</span>
          </span>
        </label>
        {!tamam && <Button size="sm" variant="outline" aria-label={`${g.subject}: ${g.topic} için odak sayacını hazırla`} onClick={() => odakla(g.id)}><TimerReset /> Odak</Button>}
      </div>
      {isaretle.error && <Hata>Kaydedilemedi: {hataMetni(isaretle.error)}</Hata>}
    </li>
  );
}

function RozetOzeti({ ogrenciId, git }: { ogrenciId: string; git: (s: Sekme) => void }) {
  const r = useRozetler(ogrenciId).data, s = useSayilar(ogrenciId).data;
  if (!r || !s) return null;
  const son = [...r.kazanilan.keys()].slice(0, 1).flatMap((id) => r.hepsi.find((x) => x.id === id) ?? []);
  return (
    <Card title="Rozetlerim" icon={Award} alt={`${r.kazanilan.size} rozet kazandın, sıradakiler burada`} action={<Button size="sm" variant="ghost" onClick={() => git("rozetler")}>Tümü <ChevronRight /></Button>}>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[...son, ...siradakiler(r.hepsi, r.kazanilan, s, 4 - son.length)].map((x) => <RozetKutusu key={x.id} rozet={x} kazanildi={r.kazanilan.has(x.id)} sayilar={s} />)}
      </ul>
    </Card>
  );
}

function LigOzeti({ ogrenciId, git }: { ogrenciId: string; git: (s: Sekme) => void }) {
  const lig = useLig(ogrenciId, `${bugun().slice(0, 7)}-01`).data;
  const ben = lig?.find((x) => x.mine);
  if (!lig || !ben) return null;
  return <Kisayol icon={<Trophy className="size-5" />} baslik={`Ligde ${ben.place}. sıradasın`} alt={`${lig.length} kişi içinde ${netYaz(ben.points)} puan`} tikla={() => git("lig")} />;
}

const Kisayol = ({ icon, baslik, alt, tikla }: { icon: ReactNode; baslik: string; alt: string; tikla: () => void }) => (
  <button type="button" onClick={tikla} className="flex items-center gap-3 rounded-2xl border bg-card p-4 text-left shadow-soft transition hover:border-primary/40">
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-highlight/25 text-highlight-foreground">{icon}</span>
    <span className="min-w-0 flex-1"><span className="font-display block font-bold">{baslik}</span><span className="block text-sm text-muted-foreground">{alt}</span></span>
    <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
  </button>
);
