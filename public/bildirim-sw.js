// Yalnızca bildirimleri gösterir; sayfaları saklamaz, ağ isteklerine karışmaz.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let v = {};
  try { v = e.data.json(); } catch { /* boş ileti */ }
  e.waitUntil(self.registration.showNotification(v.title || "Koçluk Paneli", {
    body: v.body || "", icon: "/simge-192.png", badge: "/simge-192.png", lang: "tr", data: { link: v.link || "/" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const adres = new URL(e.notification.data?.link || "/", self.location.origin);
  if (adres.origin !== self.location.origin) return;
  e.waitUntil((async () => {
    const [acik] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!acik) return self.clients.openWindow(adres.href);
    await acik.focus();
    return acik.navigate(adres.href).catch(() => self.clients.openWindow(adres.href));
  })());
});
