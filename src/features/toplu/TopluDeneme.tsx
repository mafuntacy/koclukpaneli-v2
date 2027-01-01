import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChartNoAxesColumnIncreasing } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { bolumler, denemeTurleri, TUR_ADI } from "@/features/denemeler/bolumler";
import { netYaz } from "@/features/denemeler/sonuc";
import { siniflar, type OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";
import { toplamNet, type DenemeTuru } from "@/lib/net";
import { supabase } from "@/lib/supabase";
import { bugun } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";

/** Bir sınıfın deneme sonuçları tek tabloda girilir; boş bırakılan öğrenci atlanır. */
export function TopluDeneme({ ogrenciler, bitti }: { ogrenciler: OgrenciKaydi[]; bitti: (m: string) => void }) {
  const queryClient = useQueryClient();
  const gruplar = siniflar(ogrenciler);
  const [sinif, setSinif] = useState(gruplar[0]![0]);
  const uyeler = gruplar.find(([a]) => a === sinif)![1];
  const sinav = uyeler[0]!.exam_type;
  const turler = denemeTurleri(sinav);
  const [secilenTur, setTur] = useState<DenemeTuru>(turler[0]!);
  const tur = turler.includes(secilenTur) ? secilenTur : turler[0]!;
  const [brans, setBrans] = useState("");
  const [soru, setSoru] = useState("");
  const [hucre, setHucre] = useState<Record<string, string>>({});
  const [uyari, setUyari] = useState("");

  const secenekler = bolumler(tur, sinav);
  const sutunlar = tur === "brans" ? secenekler.filter((b) => b.key === brans).map((b) => ({ ...b, total: Number(soru) || 200 })) : secenekler;
  const oku = (id: string, bolum: string, alan: "d" | "y") => hucre[`${id}|${bolum}|${alan}`] ?? "";
  const sonuc = (id: string) => sutunlar.filter((b) => oku(id, b.key, "d") || oku(id, b.key, "y"))
    .map((b) => ({ key: b.key, label: b.label, total: b.total, correct: Number(oku(id, b.key, "d") || 0), wrong: Number(oku(id, b.key, "y") || 0) }));
  const dolu = uyeler.filter((o) => sonuc(o.id).length > 0);
  const temizle = () => { setHucre({}); setUyari(""); };

  const kaydet = useMutation({
    mutationFn: async (f: FormData) => {
      const { error } = await supabase.rpc("save_exams", {
        _kind: tur, _name: String(f.get("ad")).trim(), _exam_date: String(f.get("tarih")), _total: tur === "brans" ? Number(soru) : null,
        _results: dolu.map((o) => ({ student_id: o.id, sections: sonuc(o.id).map(({ key, correct, wrong }) => ({ key, correct, wrong })) })),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all(["denemeler", "sayilar", "koc"].map((k) => queryClient.invalidateQueries({ queryKey: [k] })));
      bitti(`${dolu.length} öğrencinin sonucu kaydedildi.`);
    },
  });
  function gonder(f: FormData) {
    for (const o of dolu) {
      const fazla = sonuc(o.id).find((s) => s.correct + s.wrong > s.total);
      if (fazla) return setUyari(`${o.full_name}, ${fazla.label}: doğru ve yanlış toplamı ${fazla.total} soruyu geçiyor.`);
    }
    setUyari("");
    kaydet.mutate(f);
  }
  const kutu = (o: OgrenciKaydi, b: { key: string; label: string; total: number }, alan: "d" | "y") => (
    <Input type="number" inputMode="numeric" min={0} max={b.total} className="h-10 w-13 px-1 text-center" placeholder={alan === "d" ? "D" : "Y"}
      aria-label={`${o.full_name} ${b.label} ${alan === "d" ? "doğru" : "yanlış"}`} value={oku(o.id, b.key, alan)}
      onChange={(e) => setHucre((h) => ({ ...h, [`${o.id}|${b.key}|${alan}`]: e.target.value }))} />
  );
  return (
    <Card title="Deneme sonucu gir" icon={ChartNoAxesColumnIncreasing} alt="Boş bıraktığın öğrenciler atlanır">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); gonder(new FormData(e.currentTarget)); }}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Sınıf"><Select value={sinif} onChange={(e) => { setSinif(e.target.value); temizle(); }}>{gruplar.map(([a, l]) => <option key={a} value={a}>{a} ({l.length})</option>)}</Select></Field>
          <Field label="Tür"><Select value={tur} onChange={(e) => { setTur(e.target.value as DenemeTuru); temizle(); }}>{turler.map((t) => <option key={t} value={t}>{TUR_ADI[t]}</option>)}</Select></Field>
          <Field label="Deneme adı"><Input name="ad" required maxLength={150} /></Field>
          <Field label="Tarih"><Input name="tarih" type="date" required max={bugun()} defaultValue={bugun()} /></Field>
          {tur === "brans" && (
            <>
              <Field label="Ders"><Select required value={brans} onChange={(e) => { setBrans(e.target.value); setSoru(String(secenekler.find((b) => b.key === e.target.value)?.total ?? "")); temizle(); }}><option value="" disabled>Seç</option>{secenekler.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}</Select></Field>
              <Field label="Soru sayısı"><Input type="number" inputMode="numeric" min={1} max={200} required value={soru} onChange={(e) => setSoru(e.target.value)} /></Field>
            </>
          )}
        </div>
        {sutunlar.length > 0 && (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted text-left align-bottom text-xs">
                  <th className="sticky left-0 z-10 bg-muted p-2 font-semibold">Öğrenci</th>
                  {sutunlar.map((b) => <th key={b.key} className="max-w-28 p-2 text-center font-semibold">{b.label} <span className="font-normal text-muted-foreground">({b.total})</span>{"sorular" in b && b.sorular && <span className="block font-normal text-muted-foreground">Soru {b.sorular}</span>}</th>)}
                  <th className="bg-muted p-2 text-right font-semibold sm:sticky sm:right-0">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {uyeler.map((o) => {
                  const s = sonuc(o.id);
                  return (
                    <tr key={o.id}>
                      <th scope="row" className="sticky left-0 z-10 max-w-32 bg-card p-2 text-left font-semibold sm:max-w-none">{o.full_name}</th>
                      {sutunlar.map((b) => <td key={b.key} className="p-1.5"><div className="flex justify-center gap-1">{kutu(o, b, "d")}{kutu(o, b, "y")}</div></td>)}
                      <td className="bg-card p-2 text-right font-bold tabular-nums sm:sticky sm:right-0">{s.length ? netYaz(toplamNet(tur, s)) : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {uyari && <Hata>{uyari}</Hata>}
        {kaydet.error && <Hata>{hataMetni(kaydet.error)}</Hata>}
        <div><Button type="submit" disabled={kaydet.isPending || dolu.length === 0}>{dolu.length ? `${dolu.length} sonucu kaydet` : "Sonuçları gir"}</Button></div>
      </form>
    </Card>
  );
}
