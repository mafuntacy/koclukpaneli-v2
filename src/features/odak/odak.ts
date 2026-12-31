/** basladi: çalışıyorsa başlama anı (ms). birikmis: duraklatmadan önceki saniyeler. */
export type Odak = { mod: "pomodoro" | "kronometre"; evre: "calisma" | "mola"; gorev: string; basladi: number | null; birikmis: number };
export const BOS: Odak = { mod: "pomodoro", evre: "calisma", gorev: "", basladi: null, birikmis: 0 };
export const SINIR = { calisma: 25 * 60, mola: 5 * 60 } as const;

export const gecen = (d: Odak, simdi: number) => d.birikmis + (d.basladi ? Math.max(0, Math.floor((simdi - d.basladi) / 1000)) : 0);

const iki = (n: number) => String(n).padStart(2, "0");
export const saatYaz = (sn: number) =>
  sn >= 3600 ? `${Math.floor(sn / 3600)}:${iki(Math.floor(sn / 60) % 60)}:${iki(sn % 60)}` : `${iki(Math.floor(sn / 60))}:${iki(sn % 60)}`;
