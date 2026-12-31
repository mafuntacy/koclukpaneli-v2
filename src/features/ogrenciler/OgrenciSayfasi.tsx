import { Card } from "@/components/ui/card";
import { useHesap } from "@/features/hesap/oturum";
import { sinavAdi } from "./sinavlar";

export function OgrenciSayfasi() {
  const ogrenci = useHesap().data!.ogrenci!;
  return (
    <Card title={`Merhaba, ${ogrenci.full_name}`}>
      <p className="text-sm text-muted-foreground">{sinavAdi(ogrenci.exam_type)} öğrencisi olarak koçuna bağlısın.</p>
    </Card>
  );
}
