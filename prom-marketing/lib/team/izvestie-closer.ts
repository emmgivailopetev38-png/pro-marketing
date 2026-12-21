import "server-only";
import { postMessage } from "./messages";
import { izvestieZaNovaSreshta, type NovaSreshtaZaCloser } from "./izvestie-closer-rules";

/**
 * Съобщение до клоузъра в CRM-а за нова среща, която му е паднала (izvestie-closer-rules.ts).
 * Само вътре в CRM-а: нищо не тръгва към човека. Никога не хвърля.
 */
export async function izvestiKlouzara(a: Omit<NovaSreshtaZaCloser, "site">): Promise<boolean> {
  try {
    const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
    const m = izvestieZaNovaSreshta({ ...a, site });
    if (!m) return false;
    const r = await postMessage({ key: m.key, authorKey: m.authorKey, authorName: m.authorName, body: m.body });
    return !r.error;
  } catch (e) {
    console.error("[izvestie-closer]", e instanceof Error ? e.message : e);
    return false;
  }
}
