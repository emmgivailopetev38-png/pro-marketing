"use server";
import { revalidatePath } from "next/cache";
import { getTeamActor, requireTeamActor } from "@/lib/team/session";
import { pravoNa } from "@/lib/team/prava";
import { cleanMeetUrl, getMemberById, updateMember } from "@/lib/team/repository";
import { freeSlotsByCloser, type CloserSlots } from "@/lib/team/kalendar";
import { canBookLate, readGrafik } from "@/lib/team/grafik-rules";
import type { EkipActionResult } from "@/lib/team/types";
import { moveMeeting, moveSlotsFor, type MoveSlots } from "@/lib/team/premesti";
import { premestiPriKlouzar } from "@/lib/team/premesti-klouzar";

/**
 * „Моят постоянен Meet линк“ — клоузърът си го слага сам. С него тръгват
 * поканите към клиента, съобщенията за срещата и копието за Fathom.
 */
export async function saveMeetUrlAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  if (actor.kind !== "member") return { ok: false, error: "Линкът се слага от профила на клоузъра." };
  const raw = String(formData.get("meet_url") ?? "").trim();
  const url = cleanMeetUrl(raw);
  if (!url || !/^https:\/\/(meet\.google\.com|[\w.-]*zoom\.us|teams\.microsoft\.com|teams\.live\.com)\//.test(url)) {
    return { ok: false, error: "Постави целия линк — започва с https://meet.google.com/ (или Zoom / Teams)." };
  }
  const r = await updateMember(actor.member.id, { meet_url: url });
  if (r.error) return { ok: false, error: `Не се записа: ${r.error}` };
  revalidatePath("/ekip/kalendar");
  revalidatePath("/ekip/ekipat");
  return { ok: true, message: "Линкът е записан — оттук нататък всяка твоя среща е с него." };
}

/**
 * „🗓 Моят график“ — записва се при всяко цъкване (25.11.2026, Теодор; Ивайло: „и на
 * клоузърите, и на сетърите — на целия екип да им е лесно“). Клоузърът и сетърът пипат
 * своя; Ивайло — на всеки; мениджърът — на хората от своята фирма.
 * `grafik: null` = без график (както досега).
 */
export async function saveGrafikAction(input: { memberId?: string | null; grafik: unknown }): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const own = actor.kind === "member" && (actor.member.role === "sales" || actor.member.role === "setter");
  const targetId = own ? actor.member!.id : (input.memberId ?? null);
  if (!targetId) return { ok: false, error: "Графикът се нагласява от профила на човека." };
  const target = await getMemberById(targetId).catch(() => null);
  if (!target || !target.active || (target.role !== "sales" && target.role !== "setter")) return { ok: false, error: "Няма такъв човек в екипа." };
  const orgOf = (m: { org?: string | null }) => (m.org ?? "").trim() || "promarketing";
  const may = own || actor.kind === "owner" || (actor.kind === "member" && actor.member.role === "manager" && orgOf(actor.member) === orgOf(target));
  if (!may) return { ok: false, error: "Графика го нагласява самият човек (или Ивайло)." };
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" });
  const grafik = input.grafik === null ? null : readGrafik(input.grafik, today) ?? { week: {}, days: {} };
  const r = await updateMember(targetId, { availability: grafik });
  if (r.error) return { ok: false, error: `Не се записа: ${r.error}` };
  revalidatePath("/ekip/kalendar");
  return { ok: true, message: grafik ? "Графикът е записан." : "Графикът е махнат — могат да те записват по всяко време от 10:00." };
}

/** Свободните часове на клоузърите — под „Записах среща“ (клоузърът вижда само своите). */
export async function freeSlotsAction(): Promise<{ ok: boolean; closers: CloserSlots[] }> {
  const actor = await getTeamActor().catch(() => null);
  if (!actor) return { ok: false, closers: [] };
  const only = actor.kind === "member" && actor.member.role === "sales" ? actor.member.id : null;
  const closers = await freeSlotsByCloser(new Date(), only).catch(() => [] as CloserSlots[]);
  // 🌙 Късните часове (до 20:00) са само за сетъра, мениджъра и собственика.
  const late = canBookLate(actor.kind === "owner" ? "owner" : actor.member.role);
  return { ok: true, closers: late ? closers : closers.map((c) => ({ ...c, late: [] })) };
}

/** „🕐 Премести“ — свободните часове на водещия за тази среща (30.11.2026). */
export async function moveSlotsAction(bookingId: string): Promise<MoveSlots> {
  const actor = await getTeamActor().catch(() => null);
  if (!actor) return { ok: false, error: "Сесията е изтекла — влез отново." };
  const zabrana = pravoNa(actor, "premesti");
  if (zabrana) return { ok: false, error: zabrana };
  return moveSlotsFor(actor, String(bookingId ?? "").trim()).catch(() => ({ ok: false, error: "Часовете не се заредиха — опитай пак." }));
}

/**
 * „🕐 Премести“ → „Запази новия час“: същата среща с нов час, обновени покани
 * (човекът, клоузърът, копието при Ивайло), запис в картона. Без нова среща, без CAPI.
 */
export async function moveMeetingAction(bookingId: string, local: string): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "premesti");
  if (zabrana) return { ok: false, error: zabrana };
  const r = await moveMeeting(actor, String(bookingId ?? "").trim(), String(local ?? "").trim());
  if (!r.ok) return { ok: false, error: r.error ?? "Не се премести." };
  revalidatePath("/ekip/kalendar");
  revalidatePath("/ekip/prodazhbi");
  revalidatePath("/ekip");
  revalidatePath("/admin/bookings");
  return { ok: true, message: r.message ?? "Срещата е преместена." };
}

/**
 * „🔁 При друг клоузър“ (31.12.2026, Ивайло: „да могат да се местят срещи от единия клоузър
 * на другия“): същата среща, същият час — друг я води, в неговата Meet стая. Поканите се
 * оправят сами (lib/team/premesti-klouzar.ts).
 */
export async function premestiKlouzarAction(bookingId: string, closerId: string): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "premesti");
  if (zabrana) return { ok: false, error: zabrana };
  const r = await premestiPriKlouzar(actor, String(bookingId ?? "").trim(), String(closerId ?? "").trim()).catch(() => ({ ok: false, error: "Не се премести — опитай пак." }) as { ok: boolean; error?: string; message?: string });
  if (!r.ok) return { ok: false, error: r.error ?? "Не се премести." };
  revalidatePath("/ekip/kalendar");
  revalidatePath("/ekip/prodazhbi");
  revalidatePath("/ekip");
  revalidatePath("/admin/bookings");
  return { ok: true, message: r.message ?? "Срещата е преместена." };
}
