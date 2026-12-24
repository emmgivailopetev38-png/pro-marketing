/** Адресът и браузърът на заявката, за следата на договора (24.12.2026). Само в действие или маршрут. */
import "server-only";
import { headers } from "next/headers";
import { clientIp } from "@/lib/uebinar/capi";
import type { Otkade } from "./sreda";

export async function otkade(): Promise<Otkade> {
  const h = await headers();
  return { ip: clientIp(h.get("x-forwarded-for"), h.get("x-real-ip")), ua: h.get("user-agent") };
}
