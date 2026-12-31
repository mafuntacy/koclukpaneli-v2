import { supabase } from "@/lib/supabase";

export type Destek = "var" | "ana-ekrana-ekle" | "engelli" | "yok";

/** iPhone ve iPad yalnızca ana ekrana eklenmiş sitede bildirime izin verir. */
export function cihazDestegi(): Destek {
  if ("Notification" in window && "serviceWorker" in navigator && "PushManager" in window) return Notification.permission === "denied" ? "engelli" : "var";
  const elma = /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return elma ? "ana-ekrana-ekle" : "yok";
}

const kayit = async () => ("serviceWorker" in navigator ? navigator.serviceWorker.getRegistration("/bildirim-sw.js") : undefined);

const bayt = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function cihazAcik(): Promise<boolean> {
  if (cihazDestegi() !== "var") return false;
  const abone = await (await kayit())?.pushManager.getSubscription();
  if (!abone) return false;
  // Tarayıcıda kayıtlı olması yetmez: cihaz bu hesaba bağlı olmalı.
  const { count, error } = await supabase.from("push_subscriptions").select("endpoint", { count: "exact", head: true }).eq("endpoint", abone.endpoint);
  if (error) throw error;
  return Boolean(count);
}

/** Düğmeye basınca çağrılmalı: tarayıcı izni yalnızca o zaman sorar. */
export async function cihaziAc(anahtar: string): Promise<void> {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Tarayıcı bildirime izin vermedi. Tarayıcının site ayarlarından izin verip yeniden dene.");
  await navigator.serviceWorker.register("/bildirim-sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  await (await pushManager.getSubscription())?.unsubscribe();
  const { endpoint, keys } = (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bayt(anahtar) })).toJSON();
  const { error } = await supabase.rpc("save_push_subscription", { _endpoint: endpoint, _p256dh: keys?.p256dh, _auth: keys?.auth });
  if (error) throw error;
}

export async function cihaziKapat(): Promise<void> {
  const abone = await (await kayit())?.pushManager.getSubscription();
  if (!abone) return;
  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", abone.endpoint);
  if (error) throw error;
  await abone.unsubscribe();
}

/** Çıkışta cihaz bildirimi de kapanır: ortak bilgisayara başkasının bildirimi düşmesin. */
export async function cikisYap(): Promise<void> {
  await cihaziKapat().catch(() => undefined);
  await supabase.auth.signOut();
}
