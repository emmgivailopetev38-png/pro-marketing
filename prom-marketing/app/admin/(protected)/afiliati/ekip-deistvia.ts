"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { reshiPokana, smeniNadreden } from "@/lib/afiliat/ekip";
import { MAX_PROCENT_EKIP } from "@/lib/afiliat/ekip-rules";
import { pole } from "@/lib/afiliat/forma";
import { eUuid } from "@/lib/afiliat/rules";
import { createServiceClient } from "@/lib/supabase/service";
import type { Otgovor } from "./actions";

/* Екипите на афилиейтите (30.12.2026): само Ивайло мести човек, който вече има профил. */

const PAK: Otgovor = { ok: false, tekst: "Не се записа. Опитай пак." };

function otgovor(greshka: string | null, tekst: string): Otgovor {
  if (greshka) return { ok: false, tekst: greshka };
  revalidatePath("/admin/afiliati");
  return { ok: true, tekst };
}

/** Под кого е профилът; празно = под никого. */
export async function zapishiNadreden(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const id = pole(fd, "id", 40);
  const nadreden = pole(fd, "nadreden", 40);
  if (!eUuid(id) || (nadreden && !eUuid(nadreden))) return PAK;
  return smeniNadreden(id, nadreden || null).then((g) => otgovor(g, "Записано."), () => PAK);
}

/** Процентът от сделките на екипа; празно = не е зададен и нищо не се смята. */
export async function zapishiProcentEkip(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const id = pole(fd, "id", 40);
  const v = pole(fd, "procent", 10).replace(/[\s%]/g, "").replace(",", ".");
  const n = v ? Number(v) / 100 : null;
  if (!eUuid(id)) return PAK;
  if (n != null && !(n >= 0 && n <= MAX_PROCENT_EKIP)) return { ok: false, tekst: `Напиши число от 0 до ${MAX_PROCENT_EKIP * 100} или остави празно.` };
  const { error } = await createServiceClient().from("afiliati").update({ procent_ekip: n }).eq("id", id);
  return error ? PAK : otgovor(null, "Записано.");
}

/** „Сложи под <А>“ или „Откажи“ за човек, който вече има профил. */
export async function resheniePokana(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const id = pole(fd, "id", 40);
  const kakvo = pole(fd, "kakvo", 10);
  if (!eUuid(id) || (kakvo !== "slozhi" && kakvo !== "otkazhi")) return PAK;
  return reshiPokana(id, kakvo === "slozhi").then((g) => otgovor(g, "Готово."), () => PAK);
}
