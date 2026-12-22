import "server-only";
import { createHmac } from "node:crypto";
import { ednakvi, klyuchZaPodpis, klyuchoveZaOtpisvane } from "@/lib/email/link-keys";
import { UEBINAR_ORIGIN } from "./domen";

/**
 * Отписване от писмата за уебинара — линк с подпис, за да не може някой да
 * отпише чужд картон. Ключовете са в lib/email/link-keys.ts; старата верига
 * тук е CRON_SECRET (или INTERNAL_SEND_TOKEN).
 */
const staraVeriga = () => process.env.CRON_SECRET || process.env.INTERNAL_SEND_TOKEN || null;

function sign(key: string, contactId: string): string {
  return createHmac("sha256", key).update(`uebinar-otpisvane:${contactId}`).digest("hex").slice(0, 24);
}

export function otpisvaneLink(contactId: string): string {
  return `${UEBINAR_ORIGIN}/api/uebinar/otpisvane?k=${contactId}.${sign(klyuchZaPodpis(staraVeriga()) ?? "", contactId)}`;
}

/** k = „<contactId>.<подпис>“ → contactId, ако подписът е верен. */
export function proveriOtpisvane(k: string | null | undefined): string | null {
  const [id, sig] = (k ?? "").split(".");
  if (!id || !sig || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return klyuchoveZaOtpisvane(staraVeriga()).some((key) => ednakvi(sign(key, id), sig)) ? id : null;
}

export const OTPISVANE_TYPE = "uebinar_otpisvane";
