// Bekleyen bildirimleri telefona ve e-postaya gönderir. pg_cron, bekleyen varsa dakikada bir çağırır (trigger_delivery).
// E-posta için Supabase'de iki gizli değer gerekir: GMAIL_ADRES ve GMAIL_SIFRE (uygulama şifresi). Yoksa yalnızca telefon bildirimi gider.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@7";
import webpush from "npm:web-push@3.6.7";
import { eposta, ozet, postalik, type Bildirim } from "./ileti.ts";

type Cihaz = { endpoint: string; keys: { p256dh: string; auth: string } };
type Kisi = { user_id: string; email: string | null; items: Bildirim[]; devices: Cihaz[] };

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const tamam = <T>({ data, error }: { data: T; error: { message: string } | null }) => { if (error) throw new Error(error.message); return data; };

Deno.serve(async (istek) => {
  const ayar = tamam(await db.from("delivery_config").select("token, vapid, email_ready, site_url").single())!;
  if (istek.headers.get("x-teslim-anahtari") !== ayar.token) return new Response("Yetkisiz", { status: 401 });

  if (!ayar.vapid) {
    tamam(await db.from("delivery_config").update({ vapid: webpush.generateVAPIDKeys() }).is("vapid", null));
    ayar.vapid = tamam(await db.from("delivery_config").select("vapid").single())!.vapid;
  }
  const gmail = Deno.env.get("GMAIL_ADRES")?.trim(), sifre = Deno.env.get("GMAIL_SIFRE")?.replace(/\s/g, "");
  const postaVar = Boolean(gmail && sifre);
  if (postaVar !== ayar.email_ready) tamam(await db.from("delivery_config").update({ email_ready: postaVar }).eq("id", true));

  const { people, site_url, mail_left } = tamam(await db.rpc("claim_deliveries")) as { people: Kisi[]; site_url: string | null; mail_left: number };
  const sayi = { kisi: people.length, telefon: 0, eposta: 0, hata: 0,
    // Yanlış yazılmış ad kolay bulunsun: yalnızca adlar, değerler asla.
    ...(!postaVar && { gmail_adlari: Object.keys(Deno.env.toObject()).filter((k) => /mail|adres|[sş][iıİ]fre/i.test(k)) }) };
  webpush.setVapidDetails(site_url ?? Deno.env.get("SUPABASE_URL")!, ayar.vapid.publicKey, ayar.vapid.privateKey);

  const telefon = people.flatMap((k) => k.devices.map(async (c) => {
    try {
      await webpush.sendNotification(c, JSON.stringify(ozet(k.items)), { TTL: 86400, timeout: 10_000 });
      sayi.telefon++;
    } catch (e) {
      const kod = (e as { statusCode?: number }).statusCode;
      // Cihaz bildirimi kapatmış ya da siteyi silmiş.
      if (kod === 404 || kod === 410) await db.from("push_subscriptions").delete().eq("endpoint", c.endpoint);
      else { sayi.hata++; console.error("telefon bildirimi gitmedi", kod ?? (e as Error).message); }
    }
  }));

  const posta: Promise<void>[] = [];
  if (postaVar && site_url) {
    const tasiyici = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: gmail, pass: sifre }, pool: true, maxConnections: 3, connectionTimeout: 15_000 });
    const alicilar = people.filter((k) => k.email && postalik(k.items).length).slice(0, mail_left);
    posta.push(...alicilar.map(async (k) => {
      const liste = postalik(k.items);
      try {
        await tasiyici.sendMail({ from: { name: "Koçluk Paneli", address: gmail! }, to: k.email!, ...eposta(liste, site_url) });
        sayi.eposta++;
        tamam(await db.from("notifications").update({ emailed_at: new Date().toISOString() }).in("id", liste.map((b) => b.id)));
      } catch (e) {
        sayi.hata++;
        console.error("e-posta gitmedi", (e as { code?: string }).code ?? "bilinmiyor");
      }
    }));
    await Promise.all(posta);
    tasiyici.close();
  }
  await Promise.all(telefon);
  return Response.json(sayi);
});
