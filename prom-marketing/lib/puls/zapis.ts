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
