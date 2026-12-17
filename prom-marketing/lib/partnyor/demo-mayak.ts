import "server-only";
import { headers } from "next/headers";
import { eBot } from "@/lib/site/chastni-patishta";
import { showcaseByCode, touchShowcase } from "./repository";
import { isValidCode } from "./rules";
import type { PartnerRow } from "./types";

/**
 * Маякът на всяко демо под /t/<slug>/demo/* (17.12.2026, изнесен от /t/kamelia/demo/nish):
 * ?k=<код на витрина на този партньор> → броячът и „👀 гледа“ в портала му.
 * Само за хора (не за ботове) и само с валиден код. Нищо друго не се записва и не се праща.
 */
export async function demoMayak(partner: PartnerRow, k: string | string[] | undefined): Promise<void> {
  const kod = typeof k === "string" ? k : null;
  if (!kod || !isValidCode(kod)) return;
  if (eBot((await headers()).get("user-agent"))) return;
  const s = await showcaseByCode(partner, kod);
  if (s) await touchShowcase(partner, s);
}
