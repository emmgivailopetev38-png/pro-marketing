"use client";
import { useCallback, useEffect, useState } from "react";
import { pulsUstroistvoOt } from "@/lib/puls/types";
import { greshkaTekst, pulsApi } from "./api";

export type IzvestiaSastoyanie =
  | "proveriavam" | "vklyucheni" | "izklyucheni" | "otkazani" | "nyama-podrazhka" | "iphone-instalirai" | "lipsva-klyuch";

export const PULS_SW = "/puls-sw.js";

function eIOS(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}
function eInstalirano(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
const imaPodrazhka = () => "serviceWorker" in navigator && "Notification" in window && "showNotification" in ServiceWorkerRegistration.prototype;

function klyuch(base64url: string): Uint8Array<ArrayBuffer> {
  const b = atob(base64url.trim().replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64url.trim().length / 4) * 4, "="));
  const r = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) r[i] = b.charCodeAt(i);
  return r;
}

const abonamentSega = async () => (await navigator.serviceWorker.getRegistration("/"))?.pushManager?.getSubscription() ?? null;

async function proveri(vapidKey: string | null): Promise<IzvestiaSastoyanie> {
  if (eIOS() && !eInstalirano()) return "iphone-instalirai";
  if (!imaPodrazhka() || !("PushManager" in window)) return "nyama-podrazhka";
  if (!vapidKey) return "lipsva-klyuch";
  if (Notification.permission === "denied") return "otkazani";
  return Notification.permission === "granted" && (await abonamentSega()) ? "vklyucheni" : "izklyucheni";
}

/** Известията на ТОВА устройство (живият режим). */
export function useIzvestia(vapidKey: string | null, aktivno: boolean, saobshti: (t: string) => void) {
  const [sastoyanie, setSastoyanie] = useState<IzvestiaSastoyanie>("proveriavam");
  const [zaet, setZaet] = useState(false);

  useEffect(() => {
    if (!aktivno) return;
    let zhiv = true;
    const vizh = () => proveri(vapidKey).catch((): IzvestiaSastoyanie => "izklyucheni").then((s) => { if (zhiv) setSastoyanie(s); });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register(PULS_SW, { scope: "/" }).catch(() => undefined).finally(vizh);
    else void vizh();
    // Разрешението се сменя в настройките на телефона — проверяваме при връщане.
    const naVrashtane = () => { if (document.visibilityState === "visible") void vizh(); };
    document.addEventListener("visibilitychange", naVrashtane);
    return () => { zhiv = false; document.removeEventListener("visibilitychange", naVrashtane); };
  }, [vapidKey, aktivno]);

  const vklyuchi = useCallback(async (): Promise<boolean> => {
    if (!vapidKey) return false;
    setZaet(true);
    try {
      const razreshenie = await Notification.requestPermission();
      if (razreshenie !== "granted") { setSastoyanie(razreshenie === "denied" ? "otkazani" : "izklyucheni"); return false; }
      await navigator.serviceWorker.register(PULS_SW, { scope: "/" });
      const reg = await navigator.serviceWorker.ready;
      // Стар абонамент може да е с друг ключ — започваме на чисто.
      await (await reg.pushManager.getSubscription())?.unsubscribe();
      const ab = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: klyuch(vapidKey) });
      const j = ab.toJSON();
      try {
        await pulsApi.abonirai({ endpoint: ab.endpoint, keys: { p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" }, ustroistvo: pulsUstroistvoOt(navigator.userAgent) });
      } catch (e) { await ab.unsubscribe(); throw e; }
      setSastoyanie("vklyucheni");
      saobshti("Известията са включени на това устройство.");
      return true;
    } catch (e) {
      saobshti(greshkaTekst(e, "Известията не се включиха."));
      return false;
    } finally { setZaet(false); }
  }, [vapidKey, saobshti]);

  const izklyuchi = useCallback(async () => {
    setZaet(true);
    try {
      const ab = await abonamentSega();
      if (ab) { await pulsApi.otpishi({ endpoint: ab.endpoint }); await ab.unsubscribe(); }
      setSastoyanie("izklyucheni");
      saobshti("Известията на това устройство са изключени.");
    } catch (e) { saobshti(greshkaTekst(e, "Известията не се изключиха.")); }
    finally { setZaet(false); }
  }, [saobshti]);

  /** Всички устройства са махнати на сървъра → и това вече не получава нищо. */
  const zabravi = useCallback(async () => {
    await (await abonamentSega())?.unsubscribe();
    setSastoyanie((s) => (s === "vklyucheni" ? "izklyucheni" : s));
  }, []);

  return { sastoyanie, zaet, vklyuchi, izklyuchi, zabravi };
}

/** Демото: едно примерно известие направо от телефона, без сървър. Връща какво да пише на екрана. */
export async function pokaziDemoIzvestie(): Promise<string> {
  if (eIOS() && !eInstalirano()) return "На iPhone първо сложи приложението на началния екран: Сподели, после „Добави към начален екран“. Отвори го от иконата и натисни пак.";
  if (!imaPodrazhka()) return "Този браузър не показва известия. Отвори демото в Chrome или Safari.";
  if ((await Notification.requestPermission()) !== "granted") return "Известията са спрени за този сайт. Разреши ги от настройките на браузъра и натисни пак.";
  await navigator.serviceWorker.register(PULS_SW, { scope: "/" });
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification("🔥 Ново запитване: Мария от Пловдив", {
    body: "Примерно известие. AI агентът ѝ звъни до 2 минути.",
    icon: "/puls/ikona-192.png",
    badge: "/puls/znachka-96.png",
    tag: "puls-demo",
    data: { otvori: "/puls/demo?s=demo-1" },
  });
  return "Изпратено. Виж известието горе на екрана или в центъра за известия.";
}
