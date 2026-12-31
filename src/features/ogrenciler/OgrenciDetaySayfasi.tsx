import { useQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { Link, useParams } from "react-router";
import { Avatar, Card, Hata, Yukleniyor } from "@/components/ui/card";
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
  if (isPending) return <Yukleniyor />;
  if (error) return <Hata>{hataMetni(error)}</Hata>;
  if (!data) return <Card title="Öğrenci bulunamadı"><Link to="/koc" className="text-primary underline">Listeye dön</Link></Card>;
  return (
    <div className="grid gap-4">
      <div className="koyu-zemin rounded-3xl p-5 shadow-soft">
        <Link to="/koc" className="inline-flex items-center gap-1 text-sm font-semibold opacity-85 hover:opacity-100"><ChevronLeft className="size-4" aria-hidden /> Öğrencilerim</Link>
        <div className="mt-3 flex items-center gap-4">
          <Avatar ad={data.full_name} className="size-14 bg-none bg-highlight text-lg text-highlight-foreground" />
          <div className="min-w-0"><h1 className="text-2xl leading-tight font-extrabold">{data.full_name}</h1><p className="text-sm opacity-85">{sinavAdi(data.exam_type)}{data.grade && `, ${sinifAdi(data.grade)}`}</p></div>
        </div>
      </div>
      <OgrenciSekmeleri key={data.id} ogrenci={data} koc />
    </div>
  );
}
