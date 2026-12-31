import { useId } from "react";
import { Field, Input } from "@/components/ui/field";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { ogrenciKonulari } from "./konular";
import { ENGLISH, SUBJECTS, TYT_SUBJECTS } from "./mufredat";

const DERSLER = [...new Set<string>([...TYT_SUBJECTS.map((d) => d.label), ...SUBJECTS, ENGLISH])];

/** Öneri listeli ders ve konu kutuları; koç listede olmayan bir şey de yazabilir. */
export function DersKonuAlanlari({ ogrenci, ders, konu }: { ogrenci: Ogrenci; ders?: string; konu?: string }) {
  const id = useId();
  const basliklar = [...new Set(ogrenciKonulari(ogrenci.exam_type, ogrenci.grade).map((k) => k.baslik))];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Ders"><Input name="ders" list={`${id}d`} required maxLength={60} defaultValue={ders} /></Field>
      <Field label="Konu"><Input name="konu" list={`${id}k`} required maxLength={150} defaultValue={konu} /></Field>
      <datalist id={`${id}d`}>{DERSLER.map((d) => <option key={d} value={d} />)}</datalist>
      <datalist id={`${id}k`}>{basliklar.map((d) => <option key={d} value={d} />)}</datalist>
    </div>
  );
}
