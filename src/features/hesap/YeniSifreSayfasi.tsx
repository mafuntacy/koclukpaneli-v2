import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { supabase } from "@/lib/supabase";
import { useOturum } from "./oturum";

export function YeniSifreSayfasi() {
  const { session, yukleniyor } = useOturum();
  const navigate = useNavigate();
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function kaydet(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    setBekliyor(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBekliyor(false);
    if (error) setHata(error.message);
    else navigate("/", { replace: true });
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-sm content-center p-4">
      <Card title="Yeni şifre belirle">
        {yukleniyor ? <p>Yükleniyor…</p> : !session ? (
          <p className="text-sm">Bağlantının süresi dolmuş. <Link className="text-primary underline" to="/giris">Yeni bağlantı iste</Link></p>
        ) : (
          <form onSubmit={kaydet} className="grid gap-4">
            <Field label="Yeni şifre"><Input name="password" type="password" minLength={8} required autoComplete="new-password" /></Field>
            {hata && <Hata>{hata}</Hata>}
            <Button type="submit" disabled={bekliyor}>Kaydet</Button>
          </form>
        )}
      </Card>
    </main>
  );
}
