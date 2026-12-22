// Service worker на „Пулс“: само известия. Нарочно няма слушател за fetch —
// сайтът и CRM-ът не минават през него.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

function tovarOt(data) {
  try {
    const t = data && data.json();
    if (t && typeof t.zaglavie === "string" && t.zaglavie) return t;
  } catch {
    // невалиден товар → общото известие по-долу
  }
  return { zaglavie: "Пулс · ново събитие", tekst: null, otvori: "/puls" };
}

self.addEventListener("push", (e) => {
  const t = tovarOt(e.data);
  const raboti = [
    self.registration.showNotification(t.zaglavie, {
      body: t.tekst || "",
      icon: "/puls/ikona-192.png",
      badge: "/puls/znachka-96.png",
      tag: t.id || "puls",
      lang: "bg",
      data: { otvori: t.otvori || "/puls" },
    }),
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((p) => p.forEach((c) => c.postMessage({ vid: "puls-novo" }))),
  ];
  if (typeof t.neprocheteni === "number" && self.navigator.setAppBadge) {
    raboti.push((t.neprocheteni > 0 ? self.navigator.setAppBadge(t.neprocheteni) : self.navigator.clearAppBadge()).catch(() => undefined));
  }
  e.waitUntil(Promise.all(raboti));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  let cel = new URL("/puls", self.location.origin);
  try {
    const u = new URL((e.notification.data && e.notification.data.otvori) || "/puls", self.location.origin);
    if (u.origin === self.location.origin) cel = u; // чужд адрес не се отваря
  } catch {
    // остава /puls
  }
  e.waitUntil(
    (async () => {
      const prozorci = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Същият екран: живото не превзема прозореца с демото и обратно.
      const otvoren = prozorci.find((c) => new URL(c.url).pathname === cel.pathname);
      if (otvoren) {
        try {
          await otvoren.focus();
          if (await otvoren.navigate(cel.href)) return;
        } catch {
          // прозорецът не се управлява от нас → нов
        }
      }
      await self.clients.openWindow(cel.href);
    })(),
  );
});
