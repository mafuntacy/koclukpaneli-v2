import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Lightbulb } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Etiket, Hata } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { ONERI_NOTU, odevOnerileri, type OneriDenemesi, type OneriOdevi } from "./oneri";

const ILK = 5;

/** Koç, denemelere göre önerilen ödevleri işaretleyip tek seferde verir. */
export function OdevOnerileri({ ogrenciId, baslik = "Denemelere göre ödev önerileri", denemeler, odevler, yenile }: {
  ogrenciId: string; baslik?: string; denemeler: OneriDenemesi[]; odevler: OneriOdevi[]; yenile?: () => Promise<unknown>;
}) {
  const queryClient = useQueryClient();
  const oneriler = useMemo(() => odevOnerileri(denemeler, odevler, bugun()), [denemeler, odevler]);
  const [secili, setSecili] = useState<ReadonlySet<string>>(new Set());
  const [soru, setSoru] = useState<Record<string, string>>({});
  const [tarih, setTarih] = useState(() => gunEkle(bugun(), 7));
  const [hepsi, setHepsi] = useState(false);
  const [bilgi, setBilgi] = useState("");
  const secilen = oneriler.filter((o) => secili.has(o.anahtar));

  const ver = useMutation({
    mutationFn: async () => {
      const satirlar = secilen.map((o) => ({ o, target_count: Number(soru[o.anahtar] ?? o.soru) }));
      const yeni = satirlar.filter(({ o }) => !o.acik).map(({ o, target_count }) => ({ student_id: ogrenciId, subject: o.subject, topic: o.topic, target_count, due_date: tarih, note: ONERI_NOTU }));
      if (yeni.length) {
        const { error } = await supabase.from("homework").insert(yeni);
        if (error) throw error;
      }
      // Süren ödevde çözülen soru korunur, hedef onun altına inmez.
      const guncel = await Promise.all(satirlar.filter(({ o }) => o.acik).map(({ o, target_count }) =>
        supabase.from("homework").update({ target_count: Math.max(target_count, o.acik!.solved ?? 0), due_date: tarih }).eq("id", o.acik!.id)));
      const hata = guncel.find((g) => g.error)?.error;
      if (hata) throw hata;
      return { yeni: yeni.length, guncel: guncel.length };
    },
    onSuccess: ({ yeni, guncel }) => {
      setSecili(new Set()); setSoru({});
      setBilgi([yeni && `${yeni} ödev verildi`, guncel && `${guncel} ödev güncellendi`].filter(Boolean).join(", ") + ".");
    },
    onSettled: () => Promise.all([queryClient.invalidateQueries({ queryKey: ["odevler"] }), yenile?.()]),
  });
  if (oneriler.length === 0) return null;
  const cevir = (k: string) => { setBilgi(""); setSecili((s) => { const y = new Set(s); if (!y.delete(k)) y.add(k); return y; }); };
  return (
    <Card title={baslik} icon={Lightbulb} alt="Yanlış ve boşlara göre hesaplandı, soru sayısını değiştirebilirsin">
      <form onSubmit={(e) => { e.preventDefault(); ver.mutate(); }}>
        <ul className="divide-y">
          {(hepsi ? oneriler : oneriler.slice(0, ILK)).map((o) => (
            <li key={o.anahtar} className="flex items-start gap-3 py-3">
              <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" checked={secili.has(o.anahtar)} onChange={() => cevir(o.anahtar)} />
                <span className="min-w-0 text-sm">
                  <span className="block text-base font-semibold">{o.subject === "İngilizce" ? o.topic : o.subject}</span>
                  <span className="block text-muted-foreground">{o.neden}</span>
                  {o.acik && <Etiket renk="vurgu" className="mt-1">Ödevi sürüyor: {o.acik.solved ?? 0}/{o.acik.target_count ?? "?"} soru</Etiket>}
                </span>
              </label>
              <Input type="number" inputMode="numeric" required min={1} max={5000} aria-label={`${o.subject} ${o.topic} soru sayısı`} className="w-20 shrink-0 px-2 text-center" value={soru[o.anahtar] ?? String(o.soru)} onChange={(e) => setSoru((s) => ({ ...s, [o.anahtar]: e.target.value }))} />
            </li>
          ))}
        </ul>
        {oneriler.length > ILK && <Button variant="ghost" className="w-full" aria-expanded={hepsi} onClick={() => setHepsi(!hepsi)}>{hepsi ? "Daha az göster" : `${oneriler.length - ILK} öneri daha göster`}</Button>}
        {ver.error && <Hata>{hataMetni(ver.error)}</Hata>}
        {bilgi && <p role="status" className="mt-2 flex items-center gap-2 text-sm font-semibold text-success"><Check className="size-4" aria-hidden />{bilgi}</p>}
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field label="Son teslim günü"><Input type="date" required min={bugun()} value={tarih} onChange={(e) => setTarih(e.target.value)} /></Field>
          <Button type="submit" className="h-11" disabled={ver.isPending || secilen.length === 0}>{secilen.length === 0 ? "Öneri seç" : secilen.every((o) => o.acik) ? `${secilen.length} ödevi güncelle` : `${secilen.length} ödevi ver`}</Button>
        </div>
      </form>
    </Card>
  );
}
