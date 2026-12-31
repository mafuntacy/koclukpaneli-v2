const ANA = "https://koclukpaneli.app";
const ESKI = ["www.koclukpaneli.app", "koclukpaneli-v2.tayfuncam154.workers.dev"];

/** Site tek adreste kullanılsın: oturum ve telefon bildirimi adrese bağlıdır. Yönlendirme gerekmiyorsa null döner. */
export const anaAdres = (l: Pick<Location, "hostname" | "pathname" | "search" | "hash">) => (ESKI.includes(l.hostname) ? ANA + l.pathname + l.search + l.hash : null);
