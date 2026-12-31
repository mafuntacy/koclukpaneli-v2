import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { grupla, ogrenciKonulari } from "@/features/konular/konular";
import type { OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { OgrenciSecici } from "./OgrenciSecici";

type Konu = { subject: string; topic: string; soru: string };
const EN_COK = 1000;
const ayni = (a: Konu, b: { subject: string; topic: string }) => a.subject === b.subject && a.topic === b.topic;
/** "Matematik · Üniteler" → "Matematik"; İngilizce konularında grup adı sınavla başlar. */
const dersAdi = (grup: string) => { const d = grup.split(" · ")[0]!; return ["YDT", "YDS", "LGS"].includes(d) ? "İngilizce" : d; };

export function TopluOdev({ ogrenciler, bitti }: { ogrenciler: OgrenciKaydi[]; bitti: (m: string) => void }) {
  const queryClient = useQueryClient();
  const [secili, setSecili] = useState(new Set<string>());
  const [konular, setKonular] = useState<Konu[]>([]);
  const [grup, setGrup] = useState("");
  const [baska, setBaska] = useState({ subject: "", topic: "" });

  // Seçilen öğrencilerin hepsinin konu listesi birleşir; kimse seçilmediyse bütün öğrencilerinki.
  const hedef = secili.size ? ogrenciler.filter((o) => secili.has(o.id)) : ogrenciler;
  const siniflar = [...new Map(hedef.map((o) => [`${o.exam_type}${o.grade}`, o])).values()];
  const gruplar = grupla([...new Map(siniflar.flatMap((o) => ogrenciKonulari(o.exam_type, o.grade)).map((k) => [k.key, k])).values()]);
  const acik = gruplar.find(([g]) => g === grup);

  const ekle = (k: { subject: string; topic: string }) => setKonular((l) => (l.some((x) => ayni(x, k)) ? l : [...l, { ...k, soru: "" }]));
  const cikar = (k: { subject: string; topic: string }) => setKonular((l) => l.filter((x) => !ayni(x, k)));
  const adet = secili.size * konular.length;
  const ver = useMutation({
    mutationFn: async (f: FormData) => {
      const satirlar = [...secili].flatMap((student_id) => konular.map((k) => ({
        student_id, subject: k.subject, topic: k.topic, target_count: k.soru ? Number(k.soru) : null, due_date: String(f.get("tarih")), note: String(f.get("not")).trim() || null,
      })));
      const { error } = await supabase.from("homework").insert(satirlar);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["odevler"] });
      bitti(`${secili.size} öğrenciye ${konular.length === 1 ? "ödev" : `${konular.length} konudan ödev`} verildi.`);
    },
  });
  return (
    <Card title="Ödev ver" icon={BookOpenCheck}>
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); ver.mutate(new FormData(e.currentTarget)); }}>
        <OgrenciSecici ogrenciler={ogrenciler} secili={secili} degis={setSecili} />
        <div className="grid gap-3">
          <Field label="Konu ekle">
            <Select value={acik ? grup : ""} onChange={(e) => setGrup(e.target.value)}>
              <option value="">Ders seç</option>
              {gruplar.map(([g]) => <option key={g}>{g}</option>)}
              <option value="baska">Listede olmayan konu yaz</option>
            </Select>
          </Field>
          {acik && (
            <div className="grid max-h-64 gap-x-4 overflow-y-auto rounded-xl border border-input p-3 sm:grid-cols-2">
              {acik[1].map((k) => {
                const konu = { subject: dersAdi(acik[0]), topic: k.baslik };
                const var_ = konular.some((x) => ayni(x, konu));
                return <label key={k.key} className="flex min-h-9 items-center gap-2.5 text-sm"><input type="checkbox" className="size-5 shrink-0 accent-primary" checked={var_} onChange={() => (var_ ? cikar(konu) : ekle(konu))} />{k.baslik}</label>;
              })}
            </div>
          )}
          {grup === "baska" && (
            <div className="grid items-end gap-3 sm:grid-cols-[1fr_1.5fr_auto]">
              <Field label="Ders"><Input maxLength={60} value={baska.subject} onChange={(e) => setBaska({ ...baska, subject: e.target.value })} /></Field>
              <Field label="Konu"><Input maxLength={150} value={baska.topic} onChange={(e) => setBaska({ ...baska, topic: e.target.value })} /></Field>
              <Button variant="outline" className="h-11" disabled={!baska.subject.trim() || !baska.topic.trim()} onClick={() => { ekle({ subject: baska.subject.trim(), topic: baska.topic.trim() }); setBaska({ ...baska, topic: "" }); }}><Plus /> Ekle</Button>
            </div>
          )}
          {konular.length > 0 && (
            <ul className="divide-y rounded-2xl bg-muted/60 px-4" aria-label="Seçilen konular">
              {konular.map((k) => (
                <li key={`${k.subject}|${k.topic}`} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 text-sm"><b>{k.subject}</b>: {k.topic}</span>
                  <Input type="number" inputMode="numeric" min={1} max={5000} placeholder="Soru" aria-label={`${k.topic} soru sayısı`} className="w-22" value={k.soru} onChange={(e) => setKonular((l) => l.map((x) => (ayni(x, k) ? { ...x, soru: e.target.value } : x)))} />
                  <Button size="icon" variant="ghost" aria-label={`${k.topic} konusunu çıkar`} onClick={() => cikar(k)}><X /></Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Son teslim günü"><Input name="tarih" type="date" required min={bugun()} defaultValue={gunEkle(bugun(), 7)} /></Field>
          <Field label="Not (isteğe bağlı)"><Input name="not" maxLength={500} /></Field>
        </div>
        {adet > EN_COK && <Hata>Tek seferde en çok {EN_COK} ödev verilebilir, şu an {adet} oluyor.</Hata>}
        {ver.error && <Hata>{hataMetni(ver.error)}</Hata>}
        <div><Button type="submit" disabled={ver.isPending || adet === 0 || adet > EN_COK}>{adet === 0 ? "Öğrenci ve konu seç" : `${secili.size} öğrenciye ver`}</Button></div>
      </form>
    </Card>
  );
}
