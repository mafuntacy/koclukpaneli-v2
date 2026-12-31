import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FolderUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Etiket, Hata } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { dosyaYukle, ogrenciBul } from "@/features/dosyalar/dosya";
import type { OgrenciKaydi } from "@/features/ogrenciler/useOgrencilerim";
import { hataMetni } from "@/lib/utils";

type Satir = { dosya: File; ogrenci: string; hata?: string };

/** Çok sayıda PDF'i, adındaki öğrenciye bakarak dağıtır. */
export function TopluDosya({ ogrenciler, bitti }: { ogrenciler: OgrenciKaydi[]; bitti: (m: string) => void }) {
  const queryClient = useQueryClient();
  const [satirlar, setSatirlar] = useState<Satir[]>([]);
  const hazir = satirlar.filter((s) => s.ogrenci);
  const yukle = useMutation({
    mutationFn: async () => {
      const kalan: Satir[] = satirlar.filter((s) => !s.ogrenci);
      for (const s of hazir) {
        try { await dosyaYukle(s.ogrenci, s.dosya); } catch (e) { kalan.push({ ...s, hata: hataMetni(e) }); }
      }
      return { kalan, yuklenen: satirlar.length - kalan.length };
    },
    onSuccess: async ({ kalan, yuklenen }) => {
      await queryClient.invalidateQueries({ queryKey: ["dosyalar"] });
      if (!kalan.length) bitti(`${yuklenen} dosya öğrencilere eklendi.`);
      else setSatirlar(kalan);
    },
  });
  return (
    <Card title="PDF dağıt" icon={FolderUp} alt="Dosya adında öğrencinin adı varsa kendiliğinden eşleşir">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); yukle.mutate(); }}>
        <Field label="PDF dosyaları (birden çok seçebilirsin)">
          <Input type="file" accept="application/pdf,.pdf" multiple className="h-auto py-2" disabled={yukle.isPending}
            onChange={(e) => setSatirlar([...(e.target.files ?? [])].map((dosya) => ({ dosya, ogrenci: ogrenciBul(dosya.name, ogrenciler)?.id ?? "" })))} />
        </Field>
        {satirlar.length > 0 && (
          <ul className="divide-y rounded-2xl border px-4">
            {satirlar.map((s, i) => (
              <li key={`${s.dosya.name}${i}`} className="grid gap-2 py-3 sm:grid-cols-[1fr_16rem] sm:items-center">
                <span className="min-w-0 text-sm font-medium wrap-anywhere">{s.dosya.name} {!s.ogrenci && <Etiket renk="vurgu">Öğrenci seç</Etiket>}{s.hata && <span role="alert" className="block text-destructive">{s.hata}</span>}</span>
                <Select aria-label={`${s.dosya.name} için öğrenci`} value={s.ogrenci} onChange={(e) => setSatirlar((l) => l.map((x, j) => (j === i ? { ...x, ogrenci: e.target.value } : x)))}>
                  <option value="">Yükleme</option>
                  {ogrenciler.map((o) => <option key={o.id} value={o.id}>{o.full_name}</option>)}
                </Select>
              </li>
            ))}
          </ul>
        )}
        {yukle.error && <Hata>{hataMetni(yukle.error)}</Hata>}
        <div><Button type="submit" disabled={yukle.isPending || hazir.length === 0}>{yukle.isPending ? "Yükleniyor" : hazir.length ? `${hazir.length} dosyayı yükle` : "Dosya seç"}</Button></div>
      </form>
    </Card>
  );
}
