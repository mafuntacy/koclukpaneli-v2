import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { Card, Hata } from "@/components/ui/card";
import { VeliBaglantisi } from "@/features/veli/VeliBaglantisi";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { OgrenciSekmeleri } from "./OgrenciSekmeleri";
import { sinavAdi, sinifAdi, type Ogrenci } from "./sinavlar";

export function OgrenciDetaySayfasi() {
  const id = useParams().id!;
  const { data, error, isPending } = useQuery({
    queryKey: ["ogrenci", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, coach_id, full_name, exam_type, grade").eq("id", id).maybeSingle();
      if (error) throw error;
      return data as Ogrenci | null;
    },
  });
  if (isPending) return <p>Yükleniyor…</p>;
  if (error) return <Hata>{hataMetni(error)}</Hata>;
  if (!data) return <Card title="Öğrenci bulunamadı"><Link to="/koc" className="text-primary underline">Listeye dön</Link></Card>;
  return (
    <div className="grid gap-4">
      <div>
        <Link to="/koc" className="text-sm text-primary">← Öğrencilerim</Link>
        <h1 className="text-xl font-bold">{data.full_name}</h1>
        <p className="text-sm text-muted-foreground">{sinavAdi(data.exam_type)}{data.grade && ` · ${sinifAdi(data.grade)}`}</p>
      </div>
      <OgrenciSekmeleri key={data.id} ogrenci={data} koc />
      <VeliBaglantisi key={`v${data.id}`} ogrenciId={data.id} />
    </div>
  );
}
