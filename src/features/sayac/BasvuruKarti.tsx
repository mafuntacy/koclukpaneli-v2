import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ClipboardCheck, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz } from "@/lib/tarih";
import { hataMetni } from "@/lib/utils";
import { basvuruDurumu, sinavYili } from "./takvim";
import { useSimdi, useTakvim } from "./useTakvim";

const gun = (iso: string) => gunAyYaz(new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }));

/** YKS başvurusu. koc: yalnızca durumu görür. Düğme dönem başlayana kadar kapalıdır; aynı kuralı veritabanı da denetler. */
export function BasvuruKarti({ ogrenci, koc = false }: { ogrenci: Ogrenci; koc?: boolean }) {
  const queryClient = useQueryClient();
  const queryKey = ["basvuru", ogrenci.id];
  const simdi = useSimdi(60_000);
  const yks = ogrenci.exam_type !== "LGS" && ogrenci.exam_type !== "YDS";
  const donem = useTakvim().data?.find((t) => t.key === "YKS_BASVURU" && t.year === sinavYili(ogrenci, bugun()));
  const basvuru = useQuery({
    queryKey,
    enabled: yks && Boolean(donem),
    queryFn: async () => {
      const { data, error } = await supabase.from("exam_applications").select("applied_at").eq("student_id", ogrenci.id).maybeSingle();
      if (error) throw error;
      return data as { applied_at: string } | null;
    },
  });
  const isaretle = useMutation({
    mutationFn: async (yapildi: boolean) => {
      const tablo = supabase.from("exam_applications");
      const { error } = await (yapildi ? tablo.insert({ student_id: ogrenci.id }) : tablo.delete().eq("student_id", ogrenci.id));
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  if (!yks || !donem) return null;
  const d = basvuruDurumu(donem, simdi);
  const yapildi = Boolean(basvuru.data);
  const hata = basvuru.error ?? isaretle.error;
  return (
    <Card title={`YKS ${donem.year} başvurusu`} icon={yapildi ? CheckCircle2 : ClipboardCheck}
      alt={yapildi ? `${gun(basvuru.data!.applied_at)} günü başvuru yapıldı olarak işaretlendi.` : d.metin}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Dönem: {gun(donem.starts_at)} ile {gun(donem.ends_at!)} arası</p>
        {!koc && !yapildi && (
          <Button variant={d.acik ? "highlight" : "outline"} disabled={!d.acik || isaretle.isPending || !basvuru.isSuccess} onClick={() => isaretle.mutate(true)}>
            {!d.acik && <Lock />} Başvurdum
          </Button>
        )}
        {!koc && yapildi && <Button variant="ghost" disabled={isaretle.isPending} onClick={() => isaretle.mutate(false)}>İşareti kaldır</Button>}
        {koc && <span className="text-sm font-semibold">{yapildi ? "Başvurdu" : "Henüz işaretlemedi"}</span>}
      </div>
      {hata && <Hata>{hataMetni(hata)}</Hata>}
    </Card>
  );
}
