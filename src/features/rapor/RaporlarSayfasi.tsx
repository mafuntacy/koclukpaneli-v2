import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, FileText } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Bos, Card, Hata, Yukleniyor } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { siniflar, useOgrencilerim } from "@/features/ogrenciler/useOgrencilerim";
import { hataMetni } from "@/lib/utils";
import { AralikSecici } from "./AralikSecici";
import { PdfHazirla } from "./PdfHazirla";
import { ilkAralik, raporlariGetir, raporOzeti, sureYaz } from "./rapor";

/** Bir sınıfın dönem özeti ve hepsinin raporu tek PDF'te. */
export function RaporlarSayfasi() {
  const ogrenciler = useOgrencilerim();
  const [aralik, setAralik] = useState(ilkAralik);
  const [secim, setSecim] = useState("");
  const gruplar = siniflar((ogrenciler.data ?? []).filter((o) => !o.league_hidden));
  const [sinif, uyeler = []] = gruplar.find(([a]) => a === secim) ?? gruplar[0] ?? [];
  const raporlar = useQuery({
    queryKey: ["raporlar", uyeler.map((o) => o.id), aralik.bas, aralik.son],
    enabled: uyeler.length > 0,
    queryFn: () => raporlariGetir(uyeler, aralik),
  });
  const hata = ogrenciler.error ?? raporlar.error;
  return (
    <div className="grid gap-4">
      <div className="koyu-zemin rounded-3xl p-5 shadow-soft">
        <Link to="/koc" className="inline-flex items-center gap-1 text-sm font-semibold opacity-85 hover:opacity-100"><ChevronLeft className="size-4" aria-hidden /> Öğrencilerim</Link>
        <h1 className="mt-2 text-2xl font-extrabold">Raporlar</h1>
        <p className="text-sm opacity-85">Sınıfın haftasını, ayını ya da dönemini bir arada gör</p>
      </div>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {ogrenciler.isPending && <Yukleniyor />}
      {ogrenciler.data && !sinif && <Bos>Henüz öğrenci eklemedin.</Bos>}
      {sinif && (
        <Card title="Sınıf raporu" icon={FileText}>
          <div className="grid gap-4">
            <Field label="Sınıf"><Select value={sinif} onChange={(e) => setSecim(e.target.value)}>{gruplar.map(([a, l]) => <option key={a} value={a}>{a} ({l.length})</option>)}</Select></Field>
            <AralikSecici aralik={aralik} degis={setAralik} />
            {raporlar.isPending && <Yukleniyor />}
            {raporlar.data && (
              <>
                <PdfHazirla key={`${sinif}${aralik.bas}${aralik.son}`} ad={`${raporlar.data.length} öğrencinin raporunu PDF yap`} hazirla={async () => (await import("./pdf")).raporPdf(raporlar.data, aralik)} />
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-muted text-left text-xs">{["Öğrenci", "Program", "Soru", "Süre", "Ödev", "Deneme"].map((b, i) => <th key={b} className={i ? "p-2 text-right" : "sticky left-0 bg-muted p-2"}>{b}</th>)}</tr></thead>
                    <tbody className="divide-y">
                      {raporlar.data.map((r) => {
                        const o = raporOzeti(r, aralik);
                        return (
                          <tr key={r.ogrenci.id} className="[&_td]:p-2 [&_td]:text-right [&_td]:whitespace-nowrap [&_td]:tabular-nums">
                            <th scope="row" className="sticky left-0 max-w-36 bg-card p-2 text-left sm:max-w-none"><Link className="font-semibold hover:text-primary" to={`/koc/ogrenci/${r.ogrenci.id}?sekme=dosyalar`}>{r.ogrenci.full_name}</Link></th>
                            <td>{o.uyum === null ? "-" : `%${o.uyum}`}</td><td>{o.soru}</td><td>{sureYaz(o.dakika)}</td><td>{o.odev ? `${o.teslim}/${o.odev}` : "-"}</td><td>{o.deneme}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
