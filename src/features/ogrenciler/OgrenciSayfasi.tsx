import { useHesap } from "@/features/hesap/oturum";
import { OgrenciSekmeleri } from "./OgrenciSekmeleri";
import { sinavAdi } from "./sinavlar";

export function OgrenciSayfasi() {
  const ogrenci = useHesap().data!.ogrenci!;
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-xl font-bold">Merhaba, {ogrenci.full_name}</h1>
        <p className="text-sm text-muted-foreground">{sinavAdi(ogrenci.exam_type)}</p>
      </div>
      <OgrenciSekmeleri ogrenci={ogrenci} koc={false} />
    </div>
  );
}
