import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, Hata, Yukleniyor } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { cikisYap } from "@/features/bildirim/cihaz";
import { Zil } from "@/features/bildirim/Zil";
import { BaslangicSayfasi } from "@/features/hesap/BaslangicSayfasi";
import { GirisSayfasi } from "@/features/hesap/GirisSayfasi";
import { anaSayfa, OturumProvider, useHesap, useOturum, type Hesap } from "@/features/hesap/oturum";
import { GizlilikSayfasi, KosullarSayfasi } from "@/features/hesap/YasalSayfalar";
import { YeniSifreSayfasi } from "@/features/hesap/YeniSifreSayfasi";
import { YoneticiSayfasi } from "@/features/hesap/YoneticiSayfasi";
import { KocSayfasi } from "@/features/ogrenciler/KocSayfasi";
import { OgrenciDetaySayfasi } from "@/features/ogrenciler/OgrenciDetaySayfasi";
import { OgrenciSayfasi } from "@/features/ogrenciler/OgrenciSayfasi";
import { RaporlarSayfasi } from "@/features/rapor/RaporlarSayfasi";
import { KocSezonSayfasi, OgrenciSezonSayfasi } from "@/features/sezon/SezonSayfasi";
import { TemaSecici } from "@/features/tema/TemaSecici";
import { TopluSayfasi } from "@/features/toplu/TopluSayfasi";
import { AylikMesajlar } from "@/features/veli/AylikMesajlar";
import { VeliSayfasi } from "@/features/veli/VeliSayfasi";
import { supabaseHazir } from "@/lib/supabase";
import { cn, hataMetni } from "@/lib/utils";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

const Orta = ({ children }: { children: ReactNode }) => <main className="mx-auto max-w-md p-6 sm:p-8">{children}</main>;

/** Giriş yapılmış alanın çerçevesi. */
function Cerceve() {
  const { session, yukleniyor } = useOturum();
  const hesap = useHesap();
  if (yukleniyor) return <Orta><Yukleniyor /></Orta>;
  if (!session) return <Navigate to="/giris" replace />;
  if (hesap.error) return <Orta><Hata>{hataMetni(hesap.error)}</Hata><Button className="mt-4" onClick={() => hesap.refetch()}>Tekrar dene</Button></Orta>;
  if (!hesap.data) return <Orta><Yukleniyor /></Orta>;
  const baglanti = ({ isActive }: { isActive: boolean }) => cn("rounded-xl px-3 py-2 font-semibold transition-colors max-sm:px-2 max-sm:text-xs", isActive ? "bg-white/15" : "opacity-80 hover:bg-white/10 hover:opacity-100");
  const { koc, yonetici } = hesap.data;
  return (
    <>
      <header className="koyu-zemin sticky top-0 z-40 shadow-md">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 text-sm max-sm:gap-1 max-sm:px-3">
          <Link to="/" className="mr-auto rounded-xl" aria-label="Ana sayfa"><Logo className={yonetici && koc ? "max-sm:gap-0 max-sm:text-[0px]" : undefined} /></Link>
          {koc?.status === "approved" && <NavLink to="/koc" className={baglanti}>Öğrencilerim</NavLink>}
          {yonetici && <NavLink to="/yonetici" className={baglanti}>Yönetim</NavLink>}
          <TemaSecici />
          <Zil uid={session.user.id} />
          <Button size="icon" className="bg-white/10 shadow-none hover:bg-white/20" aria-label="Çıkış yap" title="Çıkış yap" onClick={() => cikisYap()}><LogOut /></Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-3 py-4 sm:p-4 sm:py-6"><Outlet /></main>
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
              <Route path="/koc/ogrenci/:id/sezon" element={<Yalniz izin={(h) => h.koc?.status === "approved"}><KocSezonSayfasi /></Yalniz>} />
              <Route path="/koc/toplu" element={<Yalniz izin={(h) => h.koc?.status === "approved"}><TopluSayfasi /></Yalniz>} />
              <Route path="/koc/raporlar" element={<Yalniz izin={(h) => h.koc?.status === "approved"}><RaporlarSayfasi /></Yalniz>} />
              <Route path="/koc/veli-mesajlari" element={<Yalniz izin={(h) => h.koc?.status === "approved"}><AylikMesajlar /></Yalniz>} />
              <Route path="/ogrenci" element={<Yalniz izin={(h) => Boolean(h.ogrenci)}><OgrenciSayfasi /></Yalniz>} />
              <Route path="/ogrenci/sezon" element={<Yalniz izin={(h) => Boolean(h.ogrenci)}><OgrenciSezonSayfasi /></Yalniz>} />
              <Route path="/yonetici" element={<Yalniz izin={(h) => h.yonetici}><YoneticiSayfasi /></Yalniz>} />
              <Route path="*" element={<Card title="Sayfa bulunamadı"><Link to="/" className="text-primary underline">Ana sayfaya dön</Link></Card>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </OturumProvider>
    </QueryClientProvider>
  );
}
