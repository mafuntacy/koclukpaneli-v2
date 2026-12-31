import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Ogrenci } from "@/features/ogrenciler/sinavlar";
import { supabase } from "@/lib/supabase";

type Durum = { yukleniyor: boolean; session: Session | null };
const OturumContext = createContext<Durum>({ yukleniyor: true, session: null });

export function OturumProvider({ children }: { children: ReactNode }) {
  const [durum, setDurum] = useState<Durum>({ yukleniyor: true, session: null });
  const queryClient = useQueryClient();

  useEffect(() => {
    // İlk olay INITIAL_SESSION'dır, ayrıca getSession çağırmak gerekmez.
    const { data } = supabase.auth.onAuthStateChange((olay, session) => {
      // Ortak bilgisayarda bir sonraki kişi öncekinin verisini görmesin.
      if (olay === "SIGNED_OUT") queryClient.clear();
      setDurum({ yukleniyor: false, session });
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <OturumContext value={durum}>{children}</OturumContext>;
}

export const useOturum = () => useContext(OturumContext);

export type Hesap = {
  yonetici: boolean;
  koc: { display_name: string; status: "pending" | "approved" | "rejected" } | null;
  ogrenci: Ogrenci | null;
  istek: { full_name: string } | null;
};

/** Girişteki kişinin rolleri. Yetkiyi veritabanı kuralları denetler; bu yalnızca doğru ekranı seçer. */
export function useHesap() {
  const uid = useOturum().session?.user.id;
  return useQuery({
    queryKey: ["hesap", uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Hesap> => {
      const [rol, koc, ogrenci, istek] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid!).eq("role", "admin").maybeSingle(),
        supabase.from("coaches").select("display_name, status").eq("user_id", uid!).maybeSingle(),
        supabase.from("students").select("id, coach_id, full_name, exam_type, grade").eq("user_id", uid!).maybeSingle(),
        supabase.from("student_requests").select("full_name").eq("user_id", uid!).maybeSingle(),
      ]);
      const hata = rol.error ?? koc.error ?? ogrenci.error ?? istek.error;
      if (hata) throw hata;
      return { yonetici: Boolean(rol.data), koc: koc.data, ogrenci: ogrenci.data as Ogrenci | null, istek: istek.data };
    },
  });
}

/** Kişinin açılış sayfası. */
export function anaSayfa(h: Hesap): string {
  if (h.koc?.status === "approved") return "/koc";
  if (h.yonetici) return "/yonetici";
  if (h.ogrenci) return "/ogrenci";
  return "/baslangic";
}
