import { denemeNeti, type Deneme } from "@/features/denemeler/sonuc";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";
import { bugun, gunAyYaz, gunEkle, haftaBasi } from "@/lib/tarih";

export type RaporTuru = "hafta" | "ay" | "donem";
export type Aralik = { tur: RaporTuru; bas: string; son: string; ad: string };
type Is = { subject: string; topic: string; solved: number | null; minutes: number | null };
export type RaporGorevi = Is & { task_date: string; completed: boolean };
export type RaporOdevi = Is & { due_date: string; target_count: number | null; submitted_at: string | null };
export type RaporDenemesi = Omit<Deneme, "note" | "entered_by_student">;
export type Rapor = {
  ogrenci: Pick<Ogrenci, "id" | "full_name" | "exam_type" | "grade">;
  gorevler: RaporGorevi[];
  odevler: RaporOdevi[];
  /** Dönem sonuna kadarki bütün denemeler, eskiden yeniye. */
  denemeler: RaporDenemesi[];
};

/** Verilen güne göre haftanın, ayın ya da eylülden başlayan eğitim döneminin sınırları. */
export function aralikBul(tur: RaporTuru, gun: string): Aralik {
  if (tur === "hafta") {
    const bas = haftaBasi(gun), son = gunEkle(bas, 6);
    return { tur, bas, son, ad: `${gunAyYaz(bas)} - ${gunAyYaz(son)} haftası` };
  }
  const yil = Number(gun.slice(0, 4)), ay = Number(gun.slice(5, 7));
  if (tur === "ay") {
    const bas = `${gun.slice(0, 7)}-01`;
    const son = gunEkle(`${ay === 12 ? yil + 1 : yil}-${String(ay === 12 ? 1 : ay + 1).padStart(2, "0")}-01`, -1);
    return { tur, bas, son, ad: new Date(`${bas}T00:00:00Z`).toLocaleDateString("tr-TR", { timeZone: "UTC", month: "long", year: "numeric" }) };
  }
  const ilk = ay >= 9 ? yil : yil - 1;
  return { tur, bas: `${ilk}-09-01`, son: `${ilk + 1}-08-31`, ad: `${ilk}-${ilk + 1} dönemi` };
}
export const aralikKaydir = (a: Aralik, yon: 1 | -1) => aralikBul(a.tur, yon === 1 ? gunEkle(a.son, 1) : gunEkle(a.bas, -1));
/** Hafta başında ilk açılan rapor geçen haftanınkidir. */
export const ilkAralik = () => aralikBul("hafta", gunEkle(bugun(), -2));

export function raporOzeti(r: Rapor, a: Pick<Aralik, "bas" | "son">, gun = bugun()) {
  // Günü henüz bitmemiş görev uyum oranını düşürmez.
  const gelen = r.gorevler.filter((g) => g.completed || g.task_date < gun);
  const teslim = r.odevler.filter((o) => o.submitted_at);
  const topla = (alan: "solved" | "minutes") => r.gorevler.reduce((t, g) => t + (g[alan] ?? 0), 0) + teslim.reduce((t, o) => t + (o[alan] ?? 0), 0);
  const biten = r.gorevler.filter((g) => g.completed).length;
  return {
    soru: topla("solved"), dakika: topla("minutes"), biten, gorev: gelen.length, uyum: gelen.length ? Math.round((biten / gelen.length) * 100) : null,
    teslim: teslim.length, odev: r.odevler.length, deneme: r.denemeler.filter((d) => d.exam_date >= a.bas).length,
  };
}
export type Ozet = ReturnType<typeof raporOzeti>;

export const sureYaz = (dk: number) => (dk < 60 ? `${dk} dk` : `${Math.floor(dk / 60)} sa${dk % 60 ? ` ${dk % 60} dk` : ""}`);

/** Ders ders toplam; en çok soru çözülen ders üstte. */
export function dersOzeti(r: Rapor) {
  const m = new Map<string, { ders: string; soru: number; dakika: number; biten: number; gorev: number }>();
  const al = (ders: string) => { let x = m.get(ders); if (!x) m.set(ders, (x = { ders, soru: 0, dakika: 0, biten: 0, gorev: 0 })); return x; };
  for (const g of r.gorevler) { const x = al(g.subject); x.gorev++; if (g.completed) x.biten++; x.soru += g.solved ?? 0; x.dakika += g.minutes ?? 0; }
  for (const o of r.odevler) if (o.submitted_at) { const x = al(o.subject); x.soru += o.solved ?? 0; x.dakika += o.minutes ?? 0; }
  return [...m.values()].sort((a, b) => b.soru - a.soru || b.dakika - a.dakika || a.ders.localeCompare(b.ders, "tr"));
}

/** En çok girilen deneme türünün son denemeleri; tek denemede eğilim olmaz. */
export function netEgilimi(denemeler: RaporDenemesi[], enCok = 10) {
  const sayilar = new Map<RaporDenemesi["kind"], number>();
  for (const d of denemeler) if (d.kind !== "brans" && d.kind !== "kazanim") sayilar.set(d.kind, (sayilar.get(d.kind) ?? 0) + 1);
  const [tur, adet = 0] = [...sayilar].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!tur || adet < 2) return null;
  return { tur, noktalar: denemeler.filter((d) => d.kind === tur).slice(-enCok).map((d) => ({ tarih: d.exam_date, net: Math.round(denemeNeti(d as Deneme) * 100) / 100 })) };
}

export function veliMesaji(r: Rapor, a: Aralik): string {
  const o = raporOzeti(r, a);
  return [
    `Merhaba, ${r.ogrenci.full_name} için ${a.ad} özeti:`, "",
    `• Program: ${o.gorev ? `${o.biten}/${o.gorev} görev (%${o.uyum})` : "bu dönemde program yok"}`,
    `• Çözülen soru: ${o.soru}`, `• Çalışma süresi: ${sureYaz(o.dakika)}`, `• Ödev: ${o.odev ? `${o.teslim}/${o.odev} teslim` : "yok"}`,
  ].join("\n");
}

/** wa.me yalnızca ülke koduyla başlayan rakam ister. */
export function waTelefon(telefon: string | null | undefined): string {
  const n = (telefon ?? "").replace(/\D/g, "").replace(/^00/, "");
  return n.length === 11 && n.startsWith("0") ? `9${n}` : n.length === 10 ? `90${n}` : n;
}

/** Sunucu tek istekte en çok 1000 satır döndürür. */
export async function hepsiniOku<T>(sayfa: (bas: number, son: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const hepsi: T[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await sayfa(i, i + 999);
    if (error) throw error;
    const satirlar = data as T[];
    hepsi.push(...satirlar);
    if (satirlar.length < 1000) return hepsi;
  }
}

export async function raporlariGetir(ogrenciler: Rapor["ogrenci"][], a: Aralik): Promise<Rapor[]> {
  const idler = ogrenciler.map((o) => o.id);
  if (!idler.length) return [];
  const [gorevler, odevler, denemeler] = await Promise.all([
    hepsiniOku<RaporGorevi & { study_plans: { student_id: string } }>((i, j) => supabase.from("study_tasks")
      .select("task_date, subject, topic, completed, solved, minutes, study_plans!inner(student_id)").in("study_plans.student_id", idler)
      .gte("task_date", a.bas).lte("task_date", a.son).order("task_date").order("legacy_id").order("id").range(i, j)),
    hepsiniOku<RaporOdevi & { student_id: string }>((i, j) => supabase.from("homework")
      .select("student_id, subject, topic, due_date, target_count, solved, minutes, submitted_at").in("student_id", idler)
      .gte("due_date", a.bas).lte("due_date", a.son).order("due_date").order("id").range(i, j)),
    hepsiniOku<RaporDenemesi & { student_id: string }>((i, j) => supabase.from("exams")
      .select("id, student_id, kind, name, exam_date, correct, wrong, total, exam_sections(section_key, correct, wrong)").in("student_id", idler)
      .lte("exam_date", a.son).order("exam_date").order("created_at").order("id").range(i, j)),
  ]);
  return ogrenciler.map((ogrenci) => ({
    ogrenci, gorevler: gorevler.filter((g) => g.study_plans.student_id === ogrenci.id),
    odevler: odevler.filter((o) => o.student_id === ogrenci.id), denemeler: denemeler.filter((d) => d.student_id === ogrenci.id),
  }));
}
