import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, Hata } from "@/components/ui/card";
import { BaslangicSayfasi } from "@/features/hesap/BaslangicSayfasi";
import { GirisSayfasi } from "@/features/hesap/GirisSayfasi";
import { anaSayfa, OturumProvider, useHesap, useOturum, type Hesap } from "@/features/hesap/oturum";
import { GizlilikSayfasi, KosullarSayfasi } from "@/features/hesap/YasalSayfalar";
import { YeniSifreSayfasi } from "@/features/hesap/YeniSifreSayfasi";
import { YoneticiSayfasi } from "@/features/hesap/YoneticiSayfasi";
import { KocSayfasi } from "@/features/ogrenciler/KocSayfasi";
import { OgrenciDetaySayfasi } from "@/features/ogrenciler/OgrenciDetaySayfasi";
import { OgrenciSayfasi } from "@/features/ogrenciler/OgrenciSayfasi";
import { VeliSayfasi } from "@/features/veli/VeliSayfasi";
import { supabase, supabaseHazir } from "@/lib/supabase";
import { hataMetni } from "@/lib/utils";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

const Orta = ({ children }: { children: ReactNode }) => <main className="mx-auto max-w-md p-8">{children}</main>;

/** Giriş yapılmış alanın çerçevesi. */
function Cerceve() {
  const { session, yukleniyor } = useOturum();
  const hesap = useHesap();
  if (yukleniyor) return <Orta>Yükleniyor…</Orta>;
  if (!session) return <Navigate to="/giris" replace />;
  if (hesap.error) return <Orta><Hata>{hataMetni(hesap.error)}</Hata><Button className="mt-4" onClick={() => hesap.refetch()}>Tekrar dene</Button></Orta>;
  if (!hesap.data) return <Orta>Yükleniyor…</Orta>;
  const baglanti = ({ isActive }: { isActive: boolean }) => (isActive ? "font-semibold text-primary" : "text-muted-foreground");
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3 text-sm">
          <Link to="/" className="mr-auto text-base font-bold">Koçluk Paneli</Link>
          {hesap.data.koc?.status === "approved" && <NavLink to="/koc" className={baglanti}>Öğrencilerim</NavLink>}
          {hesap.data.yonetici && <NavLink to="/yonetici" className={baglanti}>Yönetim</NavLink>}
          <Button variant="ghost" onClick={() => supabase.auth.signOut()}>Çıkış</Button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4 py-6"><Outlet /></main>
    </>
  );
}

function Yalniz({ izin, children }: { izin: (h: Hesap) => boolean; children: ReactNode }) {
  const hesap = useHesap().data!;
  return izin(hesap) ? children : <Navigate to={anaSayfa(hesap)} replace />;
}
const AnaYonlendirme = () => <Navigate to={anaSayfa(useHesap().data!)} replace />;

export function Uygulama() {
  if (!supabaseHazir)
    return <Orta><Card title="Kurulum tamamlanmadı"><p className="text-sm">Supabase bağlantı ayarları eksik. <code>.env.example</code> dosyasına bak.</p></Card></Orta>;
  return (
    <QueryClientProvider client={queryClient}>
      <OturumProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/giris" element={<GirisSayfasi />} />
            <Route path="/yeni-sifre" element={<YeniSifreSayfasi />} />
            <Route path="/veli/:anahtar" element={<VeliSayfasi />} />
            <Route path="/gizlilik" element={<GizlilikSayfasi />} />
            <Route path="/kosullar" element={<KosullarSayfasi />} />
            <Route element={<Cerceve />}>
              <Route index element={<AnaYonlendirme />} />
              <Route path="/baslangic" element={<BaslangicSayfasi />} />
              <Route path="/koc" element={<Yalniz izin={(h) => h.koc?.status === "approved"}><KocSayfasi /></Yalniz>} />
              <Route path="/koc/ogrenci/:id" element={<Yalniz izin={(h) => h.koc?.status === "approved"}><OgrenciDetaySayfasi /></Yalniz>} />
              <Route path="/ogrenci" element={<Yalniz izin={(h) => Boolean(h.ogrenci)}><OgrenciSayfasi /></Yalniz>} />
              <Route path="/yonetici" element={<Yalniz izin={(h) => h.yonetici}><YoneticiSayfasi /></Yalniz>} />
              <Route path="*" element={<Card title="Sayfa bulunamadı"><Link to="/" className="text-primary underline">Ana sayfaya dön</Link></Card>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </OturumProvider>
    </QueryClientProvider>
  );
}
