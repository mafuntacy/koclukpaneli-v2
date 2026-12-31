export type Kelime = { id: string; word: string; meaning: string; level: number; next_review: string; created_at: string };

/** "abandon - terk etmek", "abandon = terk etmek", "abandon: ..." ya da sekmeyle ayrılmış satırları çiftlere ayırır. */
export function kelimeleriAyikla(metin: string): { word: string; meaning: string }[] {
  const gorulen = new Set<string>();
  return metin.split(/\r?\n/).flatMap((satir) => {
    const m = satir.trim().match(/^(.+?)(?:\t+|\s+[-–—]\s+|\s*[=:]\s*)(.+)$/);
    if (!m) return [];
    const word = m[1]!.trim(), meaning = m[2]!.trim(), key = word.toLowerCase();
    if (word.length > 100 || meaning.length > 200 || gorulen.has(key)) return [];
    gorulen.add(key);
    return [{ word, meaning }];
  });
}

export const tekrarZamani = (liste: Kelime[], gun: string) =>
  liste.filter((k) => k.next_review <= gun).sort((a, b) => a.next_review.localeCompare(b.next_review) || a.level - b.level);
