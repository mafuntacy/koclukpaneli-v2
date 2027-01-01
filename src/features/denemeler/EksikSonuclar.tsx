import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ClipboardList } from "lucide-react";
import { Link } from "react-router";
import { Card, Etiket, Hata } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import { gunYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";

type Eksik = { id: string; student_id: string; full_name: string; exam_date: string; name: string; marked_solved: boolean };

/** Koçun ana ekranı: takvimdeki denemeyi geçip sonucunu girmeyenler. Eksik yoksa görünmez. */
export function EksikSonuclar({ uid }: { uid: string }) {
  const eksikler = useQuery({
    queryKey: ["koc", uid, "eksik-sonuclar"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("missing_exam_results");
      if (error) throw error;
      return data as Eksik[];
    },
  });
  if (eksikler.error) return <Hata>{hataMetni(eksikler.error)}</Hata>;
  if (!eksikler.data?.length) return null;
  const denemeler = new Map<string, Eksik[]>();
  for (const e of eksikler.data) denemeler.set(`${e.exam_date} ${e.name}`, [...(denemeler.get(`${e.exam_date} ${e.name}`) ?? []), e]);
  return (
    <Card title="Sonucu girilmeyen denemeler" icon={ClipboardList} alt="Son iki haftanın takvimindeki denemeler">
      <div className="grid gap-4">
        {[...denemeler].map(([anahtar, liste]) => (
          <section key={anahtar}>
            <h3 className="font-semibold">{liste[0]!.name}</h3>
            <p className="text-sm text-muted-foreground">{gunYaz(liste[0]!.exam_date)} · {liste.length} öğrenci</p>
            <ul className="mt-1 divide-y">
              {liste.map((e) => (
                <li key={e.id}>
                  <Link to={`/koc/ogrenci/${e.student_id}?sekme=denemeler`} className="flex items-center gap-2 py-2.5 hover:text-primary">
                    <span className="min-w-0 flex-1">{e.full_name}</span>
                    {e.marked_solved && <Etiket renk="vurgu">Çözdüm dedi</Etiket>}
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Card>
  );
}
