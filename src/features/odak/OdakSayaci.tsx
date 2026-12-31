import { useMutation } from "@tanstack/react-query";
import { Pause, Play, RotateCcw, Square, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import type { Gorev } from "@/features/program/program";
import { useSimdi } from "@/features/sayac/useTakvim";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { BOS, gecen, saatYaz, SINIR, type Odak } from "./odak";

const ANAHTAR = "odak-sayaci";
function oku(): Odak {
  try { return { ...BOS, ...JSON.parse(localStorage.getItem(ANAHTAR) ?? "{}") }; } catch { return BOS; }
}
function bip() {
  try {
    const ses = new AudioContext(), o = ses.createOscillator();
    o.connect(ses.destination); o.frequency.value = 880; o.start();
    setTimeout(() => { o.stop(); void ses.close(); }, 600);
  } catch { /* ses çalınamıyorsa sessiz geç */ }
}

/** Pomodoro ve kronometre. Biten süre seçili görevin dakikasına eklenir; sayfa kapansa da süre işler. */
export function OdakSayaci({ gorevler, secilen }: { gorevler: Gorev[]; secilen: { id: string } | null }) {
  const [d, setD] = useState<Odak>(oku);
  const [bilgi, setBilgi] = useState("");
  const simdi = useSimdi(500);
  useEffect(() => localStorage.setItem(ANAHTAR, JSON.stringify(d)), [d]);
  useEffect(() => { if (secilen) setD((x) => (x.basladi ? x : { ...x, gorev: secilen.id })); }, [secilen]);

  const ekle = useMutation({
    mutationFn: async ({ sn, gorev }: { sn: number; gorev: string }) => {
      const dk = Math.round(sn / 60);
      if (dk < 1) return "Bir dakikadan kısa süre kaydedilmedi.";
      if (!gorev) return `${dk} dakika çalıştın. Göreve yazmak için listeden görev seç.`;
      const { data: g, error } = await supabase.from("study_tasks").select("subject, topic, completed, solved, minutes").eq("id", gorev).single();
      if (error) throw error;
      const kayit = await supabase.rpc("log_study_task", { _task_id: gorev, _completed: g.completed, _solved: g.solved, _minutes: Math.min(10000, (g.minutes ?? 0) + dk) });
      if (kayit.error) throw kayit.error;
      return `${dk} dakika "${g.subject}: ${g.topic}" görevine eklendi.`;
    },
    onSuccess: setBilgi,
  });

  const sn = gecen(d, simdi);
  const bitti = d.mod === "pomodoro" && Boolean(d.basladi) && sn >= SINIR[d.evre];
  useEffect(() => {
    if (!bitti) return;
    bip();
    if (d.evre === "calisma") {
      ekle.mutate({ sn: SINIR.calisma, gorev: d.gorev });
      setD((x) => ({ ...x, evre: "mola", birikmis: 0, basladi: Date.now() }));
    } else setD((x) => ({ ...x, evre: "calisma", birikmis: 0, basladi: null }));
  }, [bitti]);

  const sifirla = () => setD((x) => ({ ...x, basladi: null, birikmis: 0, evre: "calisma" }));
  const duruyor = !d.basladi && sn === 0;
  const oran = d.mod === "pomodoro" ? Math.min(1, sn / SINIR[d.evre]) : (sn % 3600) / 3600;
  return (
    <Card id="odak" title="Odak sayacı" icon={Timer} alt="Çalıştığın süre seçtiğin göreve yazılır">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {([["pomodoro", "Pomodoro"], ["kronometre", "Kronometre"]] as const).map(([m, ad]) => (
          <Button key={m} size="sm" variant={d.mod === m ? "default" : "ghost"} aria-pressed={d.mod === m} disabled={!duruyor && d.mod !== m} onClick={() => setD((x) => ({ ...x, mod: m }))}>{ad}</Button>
        ))}
      </div>
      <Select className="mt-3" aria-label="Çalışılan görev" value={gorevler.some((g) => g.id === d.gorev) ? d.gorev : ""} disabled={Boolean(d.basladi)} onChange={(e) => setD((x) => ({ ...x, gorev: e.target.value }))}>
        <option value="">Görev seçmeden çalış</option>
        {gorevler.map((g) => <option key={g.id} value={g.id}>{g.subject}: {g.topic}</option>)}
      </Select>
      <div className="relative mx-auto my-5 size-44">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="45" fill="none" strokeWidth="7" className="stroke-muted" />
          <circle cx="50" cy="50" r="45" fill="none" strokeWidth="7" strokeLinecap="round" pathLength="1" strokeDasharray={`${oran} 1`} opacity={oran ? 1 : 0} className={d.evre === "mola" ? "stroke-highlight" : "stroke-primary"} />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <p className="font-display text-4xl font-bold tabular-nums">{saatYaz(d.mod === "pomodoro" ? SINIR[d.evre] - Math.min(sn, SINIR[d.evre]) : sn)}</p>
          <p className="text-xs text-muted-foreground">{d.mod === "kronometre" ? "geçen süre" : d.evre === "mola" ? "5 dakika mola" : "25 dakika çalışma"}</p>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {d.basladi
          ? <Button onClick={() => setD((x) => ({ ...x, basladi: null, birikmis: gecen(x, Date.now()) }))}><Pause /> Duraklat</Button>
          : <Button onClick={() => { setBilgi(""); setD((x) => ({ ...x, basladi: Date.now() })); }}><Play /> {sn > 0 ? "Devam et" : "Başlat"}</Button>}
        <Button variant="outline" disabled={duruyor || ekle.isPending} onClick={() => { if (d.evre === "calisma") ekle.mutate({ sn, gorev: d.gorev }); sifirla(); }}><Square /> Bitir</Button>
        <Button variant="ghost" size="icon" aria-label="Sıfırla" disabled={duruyor} onClick={sifirla}><RotateCcw /></Button>
      </div>
      {ekle.error && <Hata>Süre kaydedilemedi: {hataMetni(ekle.error)}</Hata>}
      {bilgi && <p role="status" className="mt-3 text-center text-sm text-success">{bilgi}</p>}
    </Card>
  );
}
