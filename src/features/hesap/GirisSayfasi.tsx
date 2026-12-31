import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { supabase } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";
import { useOturum } from "./oturum";

type Mod = "giris" | "kayit" | "sifre";
const BASLIK: Record<Mod, string> = { giris: "Giriş yap", kayit: "Hesap oluştur", sifre: "Şifremi unuttum" };

export function GirisSayfasi() {
  const { session } = useOturum();
  const [mod, setMod] = useState<Mod>("giris");
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [bilgi, setBilgi] = useState("");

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
        if (!data.session) setBilgi("Hesabını onaylamak için e-postana gelen bağlantıya tıkla.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/yeni-sifre` });
        if (error) throw error;
        setBilgi("Bu adresle bir hesap varsa şifre yenileme bağlantısı gönderildi.");
      }
    } catch (err) {
      const m = hataMetni(err);
      setHata(m === "Invalid login credentials" ? "E-posta ya da şifre hatalı." : m);
    } finally {
      setBekliyor(false);
    }
  }

  function gec(yeni: Mod) {
    setMod(yeni);
    setHata("");
    setBilgi("");
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-sm content-center gap-6 p-4">
      <h1 className="text-center text-2xl font-bold">Koçluk Paneli</h1>
      <Card title={BASLIK[mod]}>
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
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-primary">
          {mod !== "giris" && <button type="button" onClick={() => gec("giris")}>Giriş yap</button>}
          {mod !== "kayit" && <button type="button" onClick={() => gec("kayit")}>Hesap oluştur</button>}
          {mod !== "sifre" && <button type="button" onClick={() => gec("sifre")}>Şifremi unuttum</button>}
        </div>
      </Card>
    </main>
  );
}
