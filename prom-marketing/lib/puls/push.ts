import "server-only";
import * as webpush from "web-push";
import { createServiceClient } from "@/lib/supabase/service";
import type { PulsPushTovar, PulsVazhnost } from "./types";

/**
 * Web push до устройствата на собственика. Ключовете се четат при заявката;
 * без тях нищо не тръгва и нищо не се чупи. Абонаментът никога не влиза в лога.
 */

const TTL_SEK = 12 * 60 * 60;
/** Заявката, която записва събитието, не чака бавен push сървър. */
const CHAKAME_MS = 3000;

interface Abonament {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  greshki: number;
}

export function imaKlyuchove(): boolean {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

/** Връща на колко устройства е тръгнало. Никога не хвърля. */
export async function pratiPush(tovar: PulsPushTovar, opts: { vazhnost?: PulsVazhnost } = {}): Promise<number> {
  if (!imaKlyuchove()) return 0;
  try {
    webpush.setVapidDetails("https://promarketing.pw", process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    const sb = createServiceClient();
    const { data, error } = await sb.from("puls_abonamenti").select("id, endpoint, p256dh, auth, greshki");
    if (error) {
      console.error("[puls] абонаментите:", error.message);
      return 0;
    }
    const abonamenti = (data ?? []) as Abonament[];
    const telo = JSON.stringify(tovar);
    const r = await Promise.allSettled(
      abonamenti.map(async (a) => {
        try {
          await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, telo, {
            TTL: TTL_SEK,
            urgency: opts.vazhnost === "vazhno" ? "high" : "normal",
            timeout: CHAKAME_MS,
          });
        } catch (e) {
          const kod = (e as { statusCode?: number } | null)?.statusCode;
          if (kod === 404 || kod === 410) {
            // Приложението е махнато от устройството — абонаментът е мъртъв.
            await sb.from("puls_abonamenti").delete().eq("id", a.id);
          } else {
            console.error("[puls] известието не тръгна, код:", kod ?? "няма");
            await sb.from("puls_abonamenti").update({ greshki: (a.greshki ?? 0) + 1 }).eq("id", a.id);
          }
          return false;
        }
        await sb.from("puls_abonamenti").update({ posledno_ok_at: new Date().toISOString(), greshki: 0 }).eq("id", a.id);
        return true;
      })
    );
    // Провалът на записа в базата след пратено известие не го прави непратено.
    return r.filter((x) => x.status === "fulfilled" && x.value).length;
  } catch (e) {
    console.error("[puls] push:", e instanceof Error ? e.message : "грешка");
    return 0;
  }
}
