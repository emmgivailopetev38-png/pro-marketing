"use server";
import { revalidatePath } from "next/cache";
import { eSamoNapomnyane, pravoNa } from "@/lib/team/prava";
import { getTeamActor, requireTeamActor } from "@/lib/team/session";
import { dobaviZatoplyasht, loadZatoplyane, skriiZatoplyasht } from "@/lib/team/ekip-linkove";
import { proveriNovLink, vizhdaZatoplyane, ZATOPLYANE_KATEGORIYA_LABEL, type ZatoplyashtLink } from "@/lib/team/zatoplyane-rules";
import { postMessage } from "@/lib/team/messages";
import { directKey } from "@/lib/team/messages-rules";
import { participantKey } from "@/lib/team/roles";
import { notifyMessage } from "@/lib/team/notify";
import type { EkipActionResult } from "@/lib/team/types";

/**
 * „Предложи корекция или ново видео“ от „Материали“ → в личната нишка с
 * Ивайло (/ekip/saobshtenia) + известие до него. Така предложенията на екипа
 * за видеата преди срещата не се губят във Viber.
 */
export async function videoFeedbackAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  if (eSamoNapomnyane(actor)) return { ok: false, error: "Профилът ти е само за напомнянията за уебинара." };
  const kind = String(formData.get("kind") ?? "") === "novo" ? "novo" : "korekcia";
  const topic = String(formData.get("topic") ?? "") === "uebinar" ? "uebinar" : "video";
  const which = String(formData.get("which") ?? "").trim().slice(0, 120);
  const text = String(formData.get("text") ?? "").trim().slice(0, 4000);
  if (text.length < 5) return { ok: false, error: "Напиши какво предлагаш — поне едно изречение." };

  const me = participantKey(actor.member);
  const key = directKey("owner", me);
  const head = topic === "uebinar" ? "💡 Съвет за уебинара" : `🎬 ${kind === "novo" ? "Предложение за ново видео" : "Корекция на видео"}`;
  const body = [`${head}${which ? ` · ${which}` : ""}`, text].join("\n");
  const res = await postMessage({ key, authorKey: me, authorName: actor.name, body });
  if (res.error) return { ok: false, error: `Не се изпрати: ${res.error}` };
  if (me !== "owner") {
    await notifyMessage({
      recipientKeys: ["owner"],
      authorName: actor.name,
      body,
      threadTitle: topic === "uebinar" ? "💡 уебинарът" : "🎬 видеата за клиенти",
      href: `/ekip/saobshtenia?t=${encodeURIComponent(key)}`,
    }).catch(() => {});
  }
  return { ok: true, message: "Пратено на Ивайло — стои и в „Съобщения“, в нишката ви." };
}

const SESIYATA = "Сесията е изтекла — влез отново.";

/**
 * „🔥 Затопли“ в картата на лийда — списъкът се чете при първото отваряне (не при всяка карта).
 * Само за екипа по продажбите (lib/team/zatoplyane-rules.ts → vizhdaZatoplyane).
 */
export async function zatoplyaneListAction(): Promise<{ ok: true; linkove: ZatoplyashtLink[] } | { ok: false; error: string }> {
  const actor = await getTeamActor().catch(() => null);
  if (!actor) return { ok: false, error: SESIYATA };
  if (!vizhdaZatoplyane(actor)) return { ok: false, error: "Затоплящите материали са за екипа по продажбите." };
  return { ok: true, linkove: await loadZatoplyane() };
}

/** „➕ Добави линк“ в „🔥 Затоплящи материали“ — сетър, клоузър, мениджър, Ивайло. */
export async function zatoplyaneDobaviAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: SESIYATA };
  }
  const zabrana = pravoNa(actor, "zatoplyane");
  if (zabrana) return { ok: false, error: zabrana };
  const p = proveriNovLink({
    ime: formData.get("ime"),
    url: formData.get("url"),
    kategoriya: formData.get("kategoriya"),
    koga: formData.get("koga"),
  });
  if (!p.ok) return { ok: false, error: p.error };
  const r = await dobaviZatoplyasht(p.value, actor.name);
  if (!r.ok) return { ok: false, error: r.error };
  revalidatePath("/ekip/materiali");
  return { ok: true, message: `Добавено в „${ZATOPLYANE_KATEGORIYA_LABEL[p.value.kategoriya]}“. Вижда се веднага при целия екип.` };
}

/** „🙈 Скрий“ — само мениджърът и Ивайло. Линкът не се трие: active = false. */
export async function zatoplyaneSkriiAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: SESIYATA };
  }
  const zabrana = pravoNa(actor, "zatoplyane_skrii");
  if (zabrana) return { ok: false, error: zabrana };
  const r = await skriiZatoplyasht(String(formData.get("id") ?? "").trim());
  if (!r.ok) return { ok: false, error: r.error };
  revalidatePath("/ekip/materiali");
  return { ok: true, message: `Скрито: „${r.ime}“. Вече не излиза в списъка.` };
}
