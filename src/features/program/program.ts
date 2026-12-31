export type Plan = { id: string; title: string; start_date: string; end_date: string };
export type Gorev = {
  id: string;
  task_date: string;
  subject: string;
  topic: string;
  topic_minutes: number;
  question_minutes: number;
  question_count: number;
  review_minutes: number;
  note: string | null;
  completed: boolean;
  solved: number | null;
  minutes: number | null;
};

/** Bugünü kapsayan program; yoksa en son başlayan. Liste yeniden eskiye sıralıdır. */
export const acilacakPlan = (planlar: Plan[], gun: string) =>
  planlar.find((p) => p.start_date <= gun && gun <= p.end_date) ?? planlar[0];

export function gorevOzeti(g: Gorev): string {
  return [
    g.topic_minutes > 0 && `konu ${g.topic_minutes} dk`,
    g.question_count > 0 && `${g.question_count} soru`,
    g.question_minutes > 0 && `soru çözümü ${g.question_minutes} dk`,
    g.review_minutes > 0 && `tekrar ${g.review_minutes} dk`,
  ].filter(Boolean).join(" · ");
}

/** Eski siteden gelen kayıtlarda "girilmedi" 0 olarak durur; ikisi de boş sayılır. */
export const sonucYaz = (v: { solved: number | null; minutes: number | null }) =>
  [v.solved && `${v.solved} soru çözüldü`, v.minutes && `${v.minutes} dk çalışıldı`].filter(Boolean).join(" · ");

export const sayiYaDaBos = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));
