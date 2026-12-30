import "server-only";
import { cookies } from "next/headers";
import { linkPoKod } from "@/lib/afiliat/baza";
import { REF_COOKIE } from "@/lib/afiliat/zakachi";
import { publicCloserSlots } from "@/lib/team/public-booking";
import { parvoIme } from "./ime";

/* Общото за двете страници, към които водят личните линкове на партньорите: /prezentacia и /chas. */

/** Първото име на партньора, пратил линка. Без бисквитка, при спрян или пробен профил и при паднала база: никой. */
export async function koyKani(): Promise<string | null> {
  const kod = (await cookies()).get(REF_COOKIE)?.value;
  if (!kod) return null;
  const n = await linkPoKod(kod).catch(() => null);
  return n && !n.afiliat.test ? parvoIme(n.afiliat.full_name) : null;
}

/** Часовете от календара на /booking. Грешка тук не чупи страницата: остава формата за телефон. */
export async function chasove() {
  const vsichki = await publicCloserSlots(undefined, { all: true }).catch((e: unknown) => {
    console.error("[prezentacia] часовете не се заредиха:", e instanceof Error ? e.message : e);
    return null;
  });
  // Нито един консултант = базата не е отговорила; „изчерпаха се“ е само когато ги има, но без часове.
  return { closers: (vsichki ?? []).filter((c) => c.slots.length > 0), greshka: !vsichki?.length };
}
