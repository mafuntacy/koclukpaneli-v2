import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { toplamNet, type DenemeTuru } from "@/lib/net";
import { supabase } from "@/lib/supabase";
import { bugun } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { bolumler, denemeTurleri, TUR_ADI } from "./bolumler";
import { netYaz, type Deneme } from "./sonuc";

type Puan = { correct: string; wrong: string };

export function DenemeFormu({ ogrenci, deneme, kapat }: { ogrenci: Ogrenci; deneme: Deneme | null; kapat: () => void }) {
  const queryClient = useQueryClient();
  const turler = denemeTurleri(ogrenci.exam_type);
  const ilkTur = deneme?.kind ?? turler[0]!;
  const [tur, setTur] = useState<DenemeTuru>(ilkTur);
  const [puanlar, setPuanlar] = useState<Record<string, Puan>>(() =>
    Object.fromEntries(deneme?.exam_sections.map((s) => [s.section_key, { correct: String(s.correct), wrong: String(s.wrong) }]) ?? []));
  const [brans, setBrans] = useState(deneme?.kind === "brans" ? deneme.exam_sections[0]?.section_key ?? "" : "");
  const [soru, setSoru] = useState(String(deneme?.total ?? ""));
  const [uyari, setUyari] = useState("");

  const secenekler = bolumler(tur, ogrenci.exam_type);
  const girilecek = tur === "brans"
    ? secenekler.filter((b) => b.key === brans).map((b) => ({ ...b, total: Number(soru) || 200 }))
    : secenekler;
  const sonuclar = girilecek
    .filter((b) => puanlar[b.key]?.correct || puanlar[b.key]?.wrong)
    .map((b) => ({ key: b.key, label: b.label, total: b.total, correct: Number(puanlar[b.key]?.correct || 0), wrong: Number(puanlar[b.key]?.wrong || 0) }));

  const kaydet = useMutation({
    mutationFn: async (form: FormData) => {
      const { error } = await supabase.rpc("save_exam", {
        _student_id: ogrenci.id, _kind: tur, _name: String(form.get("ad")), _exam_date: String(form.get("tarih")),
        _sections: sonuclar.map(({ key, correct, wrong }) => ({ key, correct, wrong })),
        _total: tur === "brans" ? Number(soru) : null, _note: String(form.get("not")), _exam_id: deneme?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["denemeler", ogrenci.id] });
      kapat();
    },
  });

  function gonder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fazla = sonuclar.find((s) => s.correct + s.wrong > s.total);
    if (fazla) return setUyari(`${fazla.label}: doğru ve yanlış toplamı ${fazla.total} soruyu geçiyor.`);
    if (!sonuclar.length) return setUyari("En az bir bölüm sonucu gir.");
    setUyari("");
    kaydet.mutate(new FormData(e.currentTarget));
  }
  const yaz = (key: string, alan: keyof Puan, deger: string) =>
    setPuanlar((p) => ({ ...p, [key]: { correct: "", wrong: "", ...p[key], [alan]: deger } }));

  return (
    <Card title={deneme ? "Denemeyi düzenle" : "Deneme ekle"}>
      <form onSubmit={gonder} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tür">
            <Select value={tur} onChange={(e) => setTur(e.target.value as DenemeTuru)}>
              {[...new Set([ilkTur, ...turler])].map((t) => <option key={t} value={t}>{TUR_ADI[t]}</option>)}
            </Select>
          </Field>
          <Field label="Deneme adı"><Input name="ad" required maxLength={150} defaultValue={deneme?.name} /></Field>
          <Field label="Tarih"><Input name="tarih" type="date" required max={bugun()} defaultValue={deneme?.exam_date ?? bugun()} /></Field>
        </div>
        {tur === "brans" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ders">
              <Select value={brans} required onChange={(e) => { setBrans(e.target.value); setSoru(String(secenekler.find((b) => b.key === e.target.value)?.total ?? "")); }}>
                <option value="" disabled>Seç</option>
                {secenekler.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
              </Select>
            </Field>
            <Field label="Soru sayısı"><Input type="number" inputMode="numeric" min={1} max={200} required value={soru} onChange={(e) => setSoru(e.target.value)} /></Field>
          </div>
        )}
        {girilecek.length > 0 && (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted-foreground"><th className="py-1 font-medium">Bölüm</th><th className="w-20 font-medium">Doğru</th><th className="w-20 font-medium">Yanlış</th></tr></thead>
            <tbody>
              {girilecek.map((b) => (
                <tr key={b.key}>
                  <td className="py-1 pr-2">{b.label}{tur !== "brans" && <span className="text-muted-foreground"> ({b.total})</span>}{"sorular" in b && b.sorular && <span className="block text-xs text-muted-foreground">Soru {b.sorular}</span>}</td>
                  {(["correct", "wrong"] as const).map((alan) => (
                    <td key={alan} className="py-1 pr-1">
                      <Input type="number" inputMode="numeric" min={0} max={b.total} aria-label={`${b.label} ${alan === "correct" ? "doğru" : "yanlış"}`}
                        value={puanlar[b.key]?.[alan] ?? ""} onChange={(e) => yaz(b.key, alan, e.target.value)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="font-semibold">Toplam net: {netYaz(toplamNet(tur, sonuclar))}</p>
        <Field label="Not (isteğe bağlı)"><Input name="not" maxLength={500} defaultValue={deneme?.note ?? ""} /></Field>
        {uyari && <Hata>{uyari}</Hata>}
        {kaydet.error && <Hata>{hataMetni(kaydet.error)}</Hata>}
        <div className="flex gap-2">
          <Button type="submit" disabled={kaydet.isPending}>Kaydet</Button>
          <Button variant="outline" onClick={kapat}>Vazgeç</Button>
        </div>
      </form>
    </Card>
  );
}
