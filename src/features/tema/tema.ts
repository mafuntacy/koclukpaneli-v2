/** Renk paletleri. Renklerin kendisi index.css içinde, `data-tema` seçicilerinde durur. */
export const TEMALAR = [
  { id: "turkuaz", ad: "Turkuaz" },
  { id: "pembe", ad: "Pembe" },
  { id: "mor", ad: "Mor" },
  { id: "mavi", ad: "Mavi" },
  { id: "yesil", ad: "Yeşil" },
  { id: "turuncu", ad: "Turuncu" },
] as const;
export type Tema = (typeof TEMALAR)[number]["id"];

// Eski siteyle aynı anahtar ve adlar: bu adreste kayıtlı bir seçim varsa geçerli kalır.
const ANAHTAR = "app-theme";

export const temaCoz = (deger: string | null): Tema => TEMALAR.find((t) => t.id === deger)?.id ?? "turkuaz";

/** Depolama kapalıysa (gizli sekme vb.) site varsayılan renkle açılır. */
export function kayitliTema(): Tema {
  try { return temaCoz(localStorage.getItem(ANAHTAR)); } catch { return "turkuaz"; }
}

export function temaUygula(tema: Tema) {
  const kok = document.documentElement;
  kok.dataset.tema = tema;
  // Telefonda tarayıcı çubuğu da başlıkla aynı renk olsun.
  const koyu = getComputedStyle(kok).getPropertyValue("--color-deep").trim();
  if (koyu) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", koyu);
}

export function temaSec(tema: Tema) {
  temaUygula(tema);
  try { localStorage.setItem(ANAHTAR, tema); } catch { /* seçim bu sayfa açıkken geçerli */ }
}
