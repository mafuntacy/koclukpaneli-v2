import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Bos, Card, Etiket, Hata, Yukleniyor } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";

const DURUM = { pending: "Onay bekliyor", approved: "Onaylı", rejected: "Reddedildi" } as const;

export function YoneticiSayfasi() {
  const queryClient = useQueryClient();
  const koclar = useQuery({
    queryKey: ["koclar"],
    queryFn: async () => {
      const { data, error } = await supabase.from("coaches").select("user_id, display_name, status").order("created_at");
      if (error) throw error;
      return data as { user_id: string; display_name: string; status: keyof typeof DURUM }[];
    },
  });
  const degistir = useMutation({
    mutationFn: async (v: { id: string; status: "approved" | "rejected" }) => {
      const { error } = await supabase.rpc("set_coach_status", { _coach_id: v.id, _status: v.status });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const hata = koclar.error ?? degistir.error;

  return (
    <Card title="Koçlar" icon={ShieldCheck} alt="Koç başvurularını onayla ya da yetkisini kaldır">
      {hata && <Hata>{hataMetni(hata)}</Hata>}
      {koclar.isPending && <Yukleniyor />}
      {koclar.data?.length === 0 && <Bos>Henüz koç başvurusu yok.</Bos>}
      <ul className="divide-y">
        {koclar.data?.map((k) => (
          <li key={k.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-3"><Avatar ad={k.display_name} /><p className="font-semibold">{k.display_name}</p><Etiket renk={k.status === "approved" ? "iyi" : k.status === "pending" ? "vurgu" : "kotu"}>{DURUM[k.status]}</Etiket></div>
            <div className="flex gap-2">
              {k.status !== "approved" && <Button disabled={degistir.isPending} onClick={() => degistir.mutate({ id: k.user_id, status: "approved" })}>Onayla</Button>}
              {k.status !== "rejected" && <Button variant="outline" disabled={degistir.isPending} onClick={() => degistir.mutate({ id: k.user_id, status: "rejected" })}>{k.status === "approved" ? "Yetkiyi kaldır" : "Reddet"}</Button>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
