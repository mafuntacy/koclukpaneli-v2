import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { bugun, gunEkle } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { ogrenciKonulari } from "./konular";

const ARALIK = [[7, "1 hafta"], [30, "1 ay"], [90, "3 ay"]] as const;

/** Tamamlanan konular 1 hafta, 1 ay ve 3 ay sonra tekrar için hatırlatılır. */
export function KonuTekrari({ ogrenci }: { ogrenci: Ogrenci }) {
  const queryClient = useQueryClient();
  const queryKey = ["konu-tekrari", ogrenci.id];
  const konular = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("topic_progress").select("topic_key, updated_at, reviews").eq("student_id", ogrenci.id).eq("status", "mastered").lt("reviews", ARALIK.length).order("updated_at");
      if (error) throw error;
      return data as { topic_key: string; updated_at: string; reviews: number }[];
    },
  });
  const tekrar = useMutation({
    mutationFn: async (key: string) => {
      const { error } = await supabase.rpc("review_topic", { _topic_key: key });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  const adlar = new Map(ogrenciKonulari(ogrenci.exam_type, ogrenci.grade).map((k) => [k.key, k]));
  const bekleyen = (konular.data ?? []).filter((k) => adlar.has(k.topic_key) && gunEkle(k.updated_at.slice(0, 10), ARALIK[k.reviews]![0]) <= bugun());
  if (!bekleyen.length) return null;
  return (
    <Card title="Tekrar zamanı gelen konular" icon={RefreshCw} alt={`${bekleyen.length} konu`}>
      {tekrar.error && <Hata>{hataMetni(tekrar.error)}</Hata>}
      <ul className="divide-y">
        {bekleyen.slice(0, 5).map((k) => (
          <li key={k.topic_key} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{adlar.get(k.topic_key)!.baslik}</p><p className="text-xs text-muted-foreground">{adlar.get(k.topic_key)!.grup}, {ARALIK[k.reviews]![1]} tekrarı</p></div>
            <Button size="sm" variant="outline" disabled={tekrar.isPending} onClick={() => tekrar.mutate(k.topic_key)}>Tekrar ettim</Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
