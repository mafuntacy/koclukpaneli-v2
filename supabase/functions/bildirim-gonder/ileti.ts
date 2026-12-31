export type Bildirim = { id: string; kind: string; title: string; body: string | null; link: string | null };

/** Rozet ve gün bitirme haberleri telefona gider, gelen kutusunu doldurmaz. */
const POSTASIZ = new Set(["rozet", "gun"]);
export const postalik = (liste: Bildirim[]) => liste.filter((b) => !POSTASIZ.has(b.kind));

const satir = (b: Bildirim) => [b.title, b.body].filter(Boolean).join(": ");

/** Aynı anda gelen bildirimler tek iletide toplanır. */
export function ozet(liste: Bildirim[]) {
  const ilk = liste[0]!;
  if (liste.length === 1) return { title: ilk.title, body: ilk.body ?? "", link: ilk.link ?? "/" };
  const ayni = liste.every((b) => b.link === ilk.link);
  const fazla = liste.length > 3 ? `\nve ${liste.length - 3} bildirim daha` : "";
  return { title: `${liste.length} yeni bildirimin var`, body: liste.slice(0, 3).map(satir).join("\n") + fazla, link: ayni ? ilk.link ?? "/" : "/" };
}

const kacis = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function eposta(liste: Bildirim[], site: string) {
  const o = ozet(liste);
  const adres = new URL(o.link.startsWith("/") ? o.link : "/", site).href;
  const son = "Bu iletileri istemiyorsan siteye girip zil simgesinden kapatabilirsin.";
  const maddeler = liste.map((b) => `<li style="margin:0 0 10px"><strong>${kacis(b.title)}</strong>${b.body ? `<br>${kacis(b.body)}` : ""}</li>`).join("");
  return {
    subject: o.title.replace(/[\r\n]+/g, " "),
    text: `${liste.map((b) => `- ${satir(b)}`).join("\n")}\n\nAç: ${adres}\n\n${son}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#12313a"><div style="background:#0b3a45;color:#fff;padding:16px 20px;border-radius:12px 12px 0 0;font-size:18px;font-weight:bold">Koçluk Paneli</div><div style="border:1px solid #d9e2e3;border-top:0;border-radius:0 0 12px 12px;padding:20px"><ul style="padding-left:18px;margin:0 0 20px">${maddeler}</ul><a href="${kacis(adres)}" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:11px 18px;border-radius:10px;font-weight:bold">Panelde aç</a><p style="color:#6b7c80;font-size:12px;margin:20px 0 0">${son}</p></div></div>`,
  };
}
