import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { broiNeprocheteni, chetiNastroiki } from "./baza";
import { pratiPush } from "./push";
import { daPratimIzvestie, pushTovar, validiraiSabitie } from "./rules";
import type { NovoSabitie } from "./types";

export interface RezultatZapis {
  id: string | null;
  dublirano: boolean;
  prateni: number;
}

const NISHTO: RezultatZapis = { id: null, dublirano: false, prateni: 0 };

function drugiKlyuchove(danni: Record<string, unknown> | undefined): string[] {
  const k = danni?.klyuchove;
  return Array.isArray(k) ? k.filter((x): x is string => typeof x === "string" && x.length > 0).slice(0, 4) : [];
}

/** Има ли вече събитие с някой от тези ключове (последните 30 дни). При грешка → не, записът продължава. */
async function vecheIma(klyuchove: string[]): Promise<boolean> {
  try {
    const sb = createServiceClient();
    const ot = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data } = await sb.from("puls_sabitia").select("id").in("dedupe_key", klyuchove).gte("created_at", ot).limit(1);
    if (data?.length) return true;
    for (const k of klyuchove) {
      const { data: d } = await sb.from("puls_sabitia").select("id").contains("danni", { klyuchove: [k] }).gte("created_at", ot).limit(1);
      if (d?.length) return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Записва събитие в лентата и праща известие, ако важността, темата и часът го
 * позволяват. НИКОГА не хвърля — бизнес операцията не пада заради Пулс.
 * Винаги се чака (await): Vercel убива висящите обещания след отговора.
 */
export async function zapishiPuls(s: NovoSabitie): Promise<RezultatZapis> {
  try {
    const v = validiraiSabitie(s);
    if (!v.ok) {
      console.error("[puls] невалидно събитие:", v.greshka);
      return NISHTO;
    }
    const x = v.s;
    // Същата среща може да дойде с друг ключ (телефон срещу имейл) — едно събитие, едно известие.
    const klyuchove = drugiKlyuchove(x.danni);
    if (klyuchove.length > 0 && (await vecheIma(klyuchove))) return { id: null, dublirano: true, prateni: 0 };
    const red = {
      tema: x.tema,
      vazhnost: x.vazhnost ?? "normalno",
      zaglavie: x.zaglavie,
      tekst: x.tekst ?? null,
      url: x.url ?? null,
      izvor: x.izvor ?? "crm",
      dedupe_key: x.dedupe_key ?? null,
      danni: x.danni ?? {},
    };
    const { data, error } = await createServiceClient().from("puls_sabitia").insert(red).select("id").single();
    if (error) {
      if (error.code === "23505") return { id: null, dublirano: true, prateni: 0 };
      console.error("[puls] записът:", error.message);
      return NISHTO;
    }
    const id = String(data.id);
    try {
      if (!daPratimIzvestie(red, await chetiNastroiki(), new Date())) return { id, dublirano: false, prateni: 0 };
      const prateni = await pratiPush(pushTovar({ ...red, id }, await broiNeprocheteni()), { vazhnost: red.vazhnost });
      return { id, dublirano: false, prateni };
    } catch (e) {
      // Събитието е в лентата — само известието не тръгна.
      console.error("[puls] известието:", e instanceof Error ? e.message : "грешка");
      return { id, dublirano: false, prateni: 0 };
    }
  } catch (e) {
    console.error("[puls] записът:", e instanceof Error ? e.message : "грешка");
    return NISHTO;
  }
}
