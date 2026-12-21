"use server";
import { revalidatePath } from "next/cache";
import { requireTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { pravoNa } from "@/lib/team/prava";
import { listMembers } from "@/lib/team/repository";
import { seesMoneyOf } from "@/lib/team/manager-rules";
import { gledashtOt, viewerOt, zapishiEod } from "@/lib/team/otchet";
import { dnesSofia, mozheDaPishe, proveriEod } from "@/lib/team/otchet-rules";
import { ZAPISANO_ZA_TABLICATA } from "@/lib/team/otchet-tablica-status";
import type { EkipActionResult } from "@/lib/team/types";

/**
 * „Отчет EOD“ (11.12.2026) — записва дневния отчет. Сетърът и клоузърът — своя, до 7 дни назад;
 * собственикът и мениджърът — на всеки, за всеки ден. Бутоните са скрити по ролята, но сървърът
 * проверява наново (модулът, правата, чий е отчетът), защото ID-тата на действията са в публичния JS.
 */
export async function zapishiOtchetAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла. Влез отново." };
  }
  if (!allowed(actor, "otchet")) return { ok: false, error: "Нямаш достъп до отчета." };
  const zabrana = pravoNa(actor, "otchet");
  if (zabrana) return { ok: false, error: zabrana };

  const p = proveriEod({
    kto: formData.get("kto"),
    tip: formData.get("tip"),
    den: formData.get("den"),
    rating: formData.get("rating"),
    messages: formData.get("messages"),
    cash: formData.get("cash"),
    revenue: formData.get("revenue"),
    objections: formData.get("objections"),
    struggles: formData.get("struggles"),
  });
  if (!p.ok) return { ok: false, error: p.error };

  const now = new Date();
  const g = gledashtOt(actor);
  const ne = mozheDaPishe(g, p.value, dnesSofia(now));
  if (ne) return { ok: false, error: ne };

  // Парите на чужд човек се пишат само от който ги вижда (собственикът, мениджърът на неговия org).
  let paziPari = false;
  if (actor.kind === "member" && p.value.chovekKey !== g.key) {
    const m = (await listMembers()).find((x) => x.slug === p.value.chovekKey);
    paziPari = !m || !seesMoneyOf(viewerOt(actor), m);
  }

  const r = await zapishiEod({ forma: p.value, actor, paziPari, now });
  if (!r.ok) return { ok: false, error: r.error };
  revalidatePath("/ekip/otchet");
  revalidatePath("/ekip/dashboard");
  return { ok: true, message: ZAPISANO_ZA_TABLICATA };
}
