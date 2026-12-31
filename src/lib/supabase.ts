import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseHazir = Boolean(url && key);

/** Ayar yoksa uygulama kurulum ekranını gösterir, istemci hiç kullanılmaz. */
export const supabase = createClient(url || "http://localhost:54321", key || "ayarlanmadi");

/** Google girişi Supabase ayarlarında açık mı? Ayar okunamazsa düğme gizli kalır. */
export async function googleAcik(): Promise<boolean> {
  try {
    const yanit = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key ?? "" } });
    return yanit.ok && Boolean((await yanit.json()).external?.google);
  } catch {
    return false;
  }
}
