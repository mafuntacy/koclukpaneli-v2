export type Kelime = { id: string; word: string; meaning: string; level: number; next_review: string; created_at: string };

/** "abandon - terk etmek", "abandon = terk etmek", "abandon: ..." ya da sekmeyle ayrılmış satırları çiftlere ayırır. Yalnızca kelime yazılan satırda anlam boş kalır. */
export function kelimeleriAyikla(metin: string): { word: string; meaning: string }[] {
  const gorulen = new Set<string>();
  return metin.split(/\r?\n/).flatMap((satir) => {
    const temiz = satir.trim().replace(/^(\d+[.)]|[-*•])\s+/, "");
    const m = temiz.match(/^(.+?)(?:\t+|\s+[-–—]\s+|\s*[=:]\s*)(.+)$/);
    const word = (m ? m[1]! : temiz).trim(), meaning = m ? m[2]!.trim() : "", key = word.toLowerCase();
    if (!word || word.length > 100 || meaning.length > 200 || gorulen.has(key)) return [];
    gorulen.add(key);
    return [{ word, meaning }];
  });
}

export const tekrarZamani = (liste: Kelime[], gun: string) =>
  liste.filter((k) => k.next_review <= gun).sort((a, b) => a.next_review.localeCompare(b.next_review) || a.level - b.level);

/** Sözlükte aranacak biçimler: "to run" → "run", "studies" → "study", "stopped" → "stop". */
export function aramaBicimleri(kelime: string): string[] {
  const k = kelime.trim().toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").replace(/^(to|a|an|the) (?=.)/, "").replace(/[.!?]+$/, "");
  const [ilk = "", ...kalan] = k.split(" ");
  const kokler = [ilk];
  const ekle = (ek: RegExp, ...yerine: string[]) => { if (ek.test(ilk) && ilk.length > 4) kokler.push(...yerine.map((y) => ilk.replace(ek, y))); };
  ekle(/ies$/, "y"); ekle(/es$/, "", "e"); ekle(/s$/, "");
  ekle(/ied$/, "y"); ekle(/([a-z])\1(ed|ing)$/, "$1"); ekle(/(ed|ing)$/, "", "e");
  ekle(/ly$/, "");
  return [...new Set(kokler)].map((x) => [x, ...kalan].join(" "));
}

const dosyalar = new Map<string, Promise<Record<string, string>>>();
function harfDosyasi(harf: string): Promise<Record<string, string>> {
  let dosya = dosyalar.get(harf);
  if (!dosya) {
    dosya = fetch(`/sozluk/${harf}.json`).then((y) => {
      if (!y.ok) throw new Error("Sözlük açılamadı, bağlantını kontrol et.");
      return y.json() as Promise<Record<string, string>>;
    });
    // Bağlantı kesildiyse bir sonraki aramada yeniden denenir.
    dosya.catch(() => dosyalar.delete(harf));
    dosyalar.set(harf, dosya);
  }
  return dosya;
}

/** Siteyle birlikte gelen sözlükten Türkçe karşılık; yoksa null. Kelime başka bir hizmete gönderilmez. */
export async function cevir(kelime: string): Promise<string | null> {
  for (const bicim of aramaBicimleri(kelime)) {
    if (!/^[a-z]/.test(bicim)) return null;
    const sozler = await harfDosyasi(bicim[0]!);
    if (Object.hasOwn(sozler, bicim)) return sozler[bicim]!;
  }
  return null;
}
