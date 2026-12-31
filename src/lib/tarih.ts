/** Tarihler "2026-12-31" biçiminde metin olarak tutulur; saat dilimi kayması olmaz. */
export const bugun = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });

export function gunEkle(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Haftanın pazartesisi. */
export const haftaBasi = (iso: string) => gunEkle(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));

export const gunYaz = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { timeZone: "UTC", day: "numeric", month: "long", weekday: "long" });
export const gunAyYaz = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { timeZone: "UTC", day: "numeric", month: "long" });
export const tarihYaz = (iso: string) => iso.split("-").reverse().join(".");
