import { useQuery } from "@tanstack/react-query";
import { Award, BookA, CalendarCheck2, ChartNoAxesColumnIncreasing } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Logo } from "@/components/ui/logo";
import { googleAcik, supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { useOturum } from "./oturum";

type Mod = "giris" | "kayit" | "sifre";
const BASLIK: Record<Mod, string> = { giris: "Giriş yap", kayit: "Hesap oluştur", sifre: "Şifremi unuttum" };

const OZELLIKLER = [
  [CalendarCheck2, "Günlük program ve ödevler"], [ChartNoAxesColumnIncreasing, "Deneme netleri ve hedef takibi"],
  [BookA, "Kelime tekrarları"], [Award, "Rozetler ve sınıf ligi"],
] as const;

const SPAM = "Birkaç dakika içinde gelmezse spam klasörüne bak.";

/** Supabase'in İngilizce giriş hatalarının karşılıkları. */
function girisHatasi(m: string): string {
  if (m === "Invalid login credentials") return "E-posta ya da şifre hatalı. Eski sitede Google ile giriyorduysan şifren yoktur, \"Google ile devam et\" düğmesine bas.";
  if (m === "Email not confirmed") return "Önce e-postana gelen onay bağlantısına tıkla.";
  if (m === "User already registered") return "Bu adresle bir hesap var. Giriş yap ya da şifreni yenile.";
  if (m.startsWith("Error sending")) return "E-posta gönderilemedi. Biraz sonra tekrar dene.";
  if (/rate limit|only request this after/i.test(m)) return "Çok sık denendi. Biraz bekleyip tekrar dene.";
  return m;
}

export function GirisSayfasi() {
  const { session } = useOturum();
  const [mod, setMod] = useState<Mod>("giris");
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [bilgi, setBilgi] = useState("");

  // Düğme, Google girişi Supabase'de açılınca kendiliğinden görünür.
  const google = useQuery({ queryKey: ["google-acik"], queryFn: googleAcik, staleTime: Infinity });

  if (session) return <Navigate to="/" replace />;

  async function gonder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password") ?? "");
    setBekliyor(true);
    setHata("");
    setBilgi("");
    try {
      if (mod === "giris") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mod === "kayit") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setBilgi(`Hesabını onaylamak için e-postana gelen bağlantıya tıkla. ${SPAM}`);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/yeni-sifre` });
        if (error) throw error;
        setBilgi(`Bu adresle bir hesap varsa şifre yenileme bağlantısı gönderildi. ${SPAM}`);
      }
    } catch (err) {
      setHata(girisHatasi(hataMetni(err)));
    } finally {
      setBekliyor(false);
    }
  }

  async function googleIleGir() {
    setHata("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin, queryParams: { prompt: "select_account" } },
    });
    if (error) setHata(hataMetni(error));
  }

  function gec(yeni: Mod) {
    setMod(yeni);
    setHata("");
    setBilgi("");
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="koyu-zemin flex flex-col justify-between gap-10 rounded-b-3xl p-6 pb-14 lg:rounded-none lg:p-14">
        <Logo />
        <div className="max-w-md">
          <h1 className="text-3xl leading-tight font-extrabold lg:text-5xl">Hedefine her gün bir adım daha yaklaş</h1>
          <ul className="mt-8 hidden gap-4 lg:grid">
            {OZELLIKLER.map(([Simge, ad]) => <li key={ad} className="flex items-center gap-3 text-lg"><span className="grid size-10 place-items-center rounded-xl bg-white/12 text-highlight"><Simge className="size-5" aria-hidden /></span>{ad}</li>)}
          </ul>
        </div>
        <p className="hidden text-sm opacity-75 lg:block">Öğrenci, koç ve veli aynı sayfada buluşur.</p>
      </section>
      <div className="mx-auto -mt-10 grid w-full max-w-sm content-center gap-6 p-4 lg:mt-0">
      <Card title={BASLIK[mod]}>
        {google.data && mod !== "sifre" && (
          <div className="mb-4 grid gap-4">
            <Button type="button" variant="outline" onClick={googleIleGir}>Google ile devam et</Button>
            <p className="text-center text-xs text-muted-foreground">ya da e-posta ile</p>
          </div>
        )}
        <form onSubmit={gonder} className="grid gap-4">
          <Field label="E-posta"><Input name="email" type="email" autoComplete="email" required /></Field>
          {mod !== "sifre" && (
            <Field label="Şifre">
              <Input name="password" type="password" required minLength={mod === "kayit" ? 8 : undefined}
                autoComplete={mod === "kayit" ? "new-password" : "current-password"} />
            </Field>
          )}
          {hata && <Hata>{hata}</Hata>}
          {bilgi && <p role="status" className="text-sm">{bilgi}</p>}
          <Button type="submit" disabled={bekliyor}>{mod === "sifre" ? "Bağlantı gönder" : BASLIK[mod]}</Button>
        </form>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-semibold text-primary">
          {mod !== "giris" && <button type="button" onClick={() => gec("giris")}>Giriş yap</button>}
          {mod !== "kayit" && <button type="button" onClick={() => gec("kayit")}>Hesap oluştur</button>}
          {mod !== "sifre" && <button type="button" onClick={() => gec("sifre")}>Şifremi unuttum</button>}
        </div>
      </Card>
      <p className="flex justify-center gap-4 text-xs text-muted-foreground">
        <Link to="/gizlilik" className="underline">Gizlilik</Link>
        <Link to="/kosullar" className="underline">Kullanım koşulları</Link>
      </p>
      </div>
    </main>
  );
}
