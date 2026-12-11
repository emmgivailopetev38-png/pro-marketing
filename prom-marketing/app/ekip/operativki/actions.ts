"use server";
import { revalidatePath } from "next/cache";
import { requireTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { pravoNa } from "@/lib/team/prava";
import { dobaviOperativka, popraviOperativka, skriiOperativka } from "@/lib/team/operativki";
import { proveriOperativka } from "@/lib/team/operativki-rules";
import type { EkipActionResult } from "@/lib/team/types";

/**
 * „🎥 Оперативки“ (11.12.2026) — добавя, поправя и скрива запис. Само собственикът и
 * мениджърът (prava.ts → „operativki“); сетърът и клоузърът само гледат. Бутоните са скрити
 * по ролята, но сървърът проверява наново, защото ID-тата на действията са в публичния JS.
 */

const SESIYATA = "Сесията е изтекла. Влез отново.";

async function kto(): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: SESIYATA };
  }
  if (!allowed(actor, "operativki")) return { ok: false, error: "Нямаш достъп до оперативките." };
  const zabrana = pravoNa(actor, "operativki");
  if (zabrana) return { ok: false, error: zabrana };
  return { ok: true, name: actor.name };
}

function otFormata(fd: FormData) {
  return proveriOperativka({
    url: fd.get("url"),
    koga: fd.get("koga"),
    title: fd.get("title"),
    duration: fd.get("duration"),
    summary: fd.get("summary"),
    decisions: fd.get("decisions"),
    tasks: fd.get("tasks"),
    participants: fd.get("participants"),
  });
}

function obnovi() {
  revalidatePath("/ekip/operativki");
  revalidatePath("/ekip/dashboard");
}

export async function dobaviOperativkaAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  const k = await kto();
  if (!k.ok) return { ok: false, error: k.error };
  const p = otFormata(formData);
  if (!p.ok) return { ok: false, error: p.error };
  const r = await dobaviOperativka(p.value, k.name);
  if (!r.ok) return { ok: false, error: r.error };
  obnovi();
  const extra = p.value.preduprezhdenie ? ` ⚠️ ${p.value.preduprezhdenie}` : "";
  return { ok: true, message: `Добавено: „${p.value.title}“. Екипът я вижда веднага.${extra}` };
}

export async function popraviOperativkaAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  const k = await kto();
  if (!k.ok) return { ok: false, error: k.error };
  const p = otFormata(formData);
  if (!p.ok) return { ok: false, error: p.error };
  const r = await popraviOperativka(String(formData.get("id") ?? "").trim(), p.value);
  if (!r.ok) return { ok: false, error: r.error };
  obnovi();
  const extra = p.value.preduprezhdenie ? ` ⚠️ ${p.value.preduprezhdenie}` : "";
  return { ok: true, message: `Записано.${extra}` };
}

export async function skriiOperativkaAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  const k = await kto();
  if (!k.ok) return { ok: false, error: k.error };
  const hidden = String(formData.get("hidden") ?? "1") === "1";
  const r = await skriiOperativka(String(formData.get("id") ?? "").trim(), hidden);
  if (!r.ok) return { ok: false, error: r.error };
  obnovi();
  return { ok: true, message: hidden ? `Скрито: „${r.title}“. Екипът вече не я вижда.` : `Върнато: „${r.title}“.` };
}
