import { NextResponse } from "next/server";
import { getTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { hedged } from "@/lib/team/asistent-rules";
import { BARZ_MODEL, cyal, DALBOK_MODEL, GeminiGreshka } from "@/lib/suvetnik/gemini";
import { createServiceClient } from "@/lib/supabase/service";
import {
  chistDialog,
  dialogKatoTekst,
  parseRazbor,
  razborKatoTekst,
  scenariiById,
  systemZaLiida,
  systemZaRazbor,
} from "@/lib/team/trenirovka-scenarii";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/ekip/trenirovka — ролевият тренажор (30.11.2026).
 *   {scenarii_id, dialog}              → {reply}  следващата реплика на AI лийда
 *   {scenarii_id, dialog, finish:true} → {razbor, saved}  разборът + запис в trenirovki
 * Към Gemini отиват само измисленият сценарий и репликите от тренировката.
 */
export async function POST(request: Request) {
  const actor = await getTeamActor();
  if (!actor) return NextResponse.json({ error: "Влез отново в системата." }, { status: 401 });
  if (!allowed(actor, "trenirovka")) return NextResponse.json({ error: "Нямаш достъп до тренировката." }, { status: 403 });
  const raw = (await request.json().catch(() => null)) as { scenarii_id?: unknown; dialog?: unknown; finish?: unknown } | null;
  const s = scenariiById(typeof raw?.scenarii_id === "string" ? raw.scenarii_id : null);
  if (!s) return NextResponse.json({ error: "Избери сценарий." }, { status: 400 });
  const dialog = chistDialog(raw?.dialog);
  const finish = raw?.finish === true;

  const models = [...new Set([BARZ_MODEL, DALBOK_MODEL, "gemini-flash-latest", "gemini-2.5-flash"])];
  const stop = new AbortController();

  try {
    if (!finish) {
      if (dialog.length && dialog.at(-1)?.ot !== "az") return NextResponse.json({ error: "Напиши своята реплика." }, { status: 400 });
      const user = dialog.length
        ? `Разговорът досега:\n${dialogKatoTekst(dialog, "Клиентът")}\n\nКакво казва клиентът сега?`
        : "Телефонът звъни и ти вдигаш. Какво казваш?";
      let reply = "";
      try {
        reply = await hedged(
          models.length,
          async (i) => {
            const t = (await cyal({ system: systemZaLiida(s), user, model: models[i], maxTokens: 300, mislene: "minimal", signal: stop.signal }))
              .replace(/^\s*(Клиентът|Клиент)\s*:\s*/i, "")
              .replace(/^["„“]|["„“]$/g, "")
              .trim();
            if (!t) throw new GeminiGreshka("Празен отговор.");
            return t;
          },
          { staggerMs: 7_000, budgetMs: 45_000 },
        );
      } finally {
        stop.abort();
      }
      return NextResponse.json({ reply });
    }

    if (dialog.filter((r) => r.ot === "az").length < 2) {
      return NextResponse.json({ error: "Разменете поне две-три реплики, преди да искаш разбор." }, { status: 400 });
    }
    let text = "";
    try {
      text = await hedged(
        models.length,
        async (i) => {
          const t = await cyal({
            system: systemZaRazbor(s),
            user: `Разговорът:\n${dialogKatoTekst(dialog, "Клиентът")}`,
            model: models[i],
            maxTokens: 1500,
            mislene: "low",
            json: true,
            signal: stop.signal,
          });
          if (!parseRazbor(t)) throw new GeminiGreshka("Разборът не излезе в правилния вид.");
          return t;
        },
        { staggerMs: 10_000, budgetMs: 52_000 },
      );
    } finally {
      stop.abort();
    }
    const razbor = parseRazbor(text)!;

    let saved = false;
    try {
      const sb = createServiceClient();
      const { error } = await sb.from("trenirovki").insert({
        team_member_id: actor.member?.id ?? null,
        scenarii_id: s.id,
        dialog,
        razbor: razborKatoTekst(razbor),
        ocenka: razbor.ocenka,
      });
      saved = !error;
      if (error) console.error("[ekip/trenirovka] запис:", error.message);
    } catch (e) {
      console.error("[ekip/trenirovka] запис:", e instanceof Error ? e.message : e);
    }
    return NextResponse.json({ razbor, saved });
  } catch (e) {
    const status = e instanceof GeminiGreshka ? e.status : 500;
    console.error("[ekip/trenirovka]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "AI-то не отговори в момента. Пробвай пак след малко." }, { status });
  }
}
