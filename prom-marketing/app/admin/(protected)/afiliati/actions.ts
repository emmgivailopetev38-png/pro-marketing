"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { AFILIAT_AKTIVNOST } from "@/lib/leads/afiliat";
import { createServiceClient } from "@/lib/supabase/service";
import { generatePassword, hashPassword } from "@/lib/team/password";
import { afiliatPoId } from "@/lib/afiliat/baza";
import { chakashtiKamKartona } from "@/lib/afiliat/belezhki";
import { pole } from "@/lib/afiliat/forma";
import { dnesSofia } from "@/lib/afiliat/rules";

/* Действията на /admin/afiliati. Всяко проверява, че е Ивайло. */

export interface Otgovor {
  ok: boolean;
  tekst: string;
}

const PAK: Otgovor = { ok: false, tekst: "Не се записа. Опитай пак." };
const ID = /^[0-9a-f-]{36}$/i;

function chislo(fd: FormData, ime: string): number | null | undefined {
  const v = pole(fd, ime, 20).replace(/\s/g, "").replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function gotovo(tekst: string): Otgovor {
  revalidatePath("/admin/afiliati");
  return { ok: true, tekst };
}

/** „Признай“: дубликатът става препоръка към съществуващия картон, ако няма друг приет. */
export async function priznai(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  const koi = await requireAdmin();
  const id = pole(fd, "id", 40);
  if (!ID.test(id)) return PAK;
  const sb = createServiceClient();
  const { data } = await sb.from("afiliat_klienti").select("id, afiliat_id, contact_id, belezhka, kak, sastoyanie").eq("id", id).maybeSingle();
  const k = data as { afiliat_id: string; contact_id: string | null; belezhka: string | null; kak: string; sastoyanie: string } | null;
  if (!k) return PAK;
  if (k.sastoyanie === "priet") return { ok: true, tekst: "Вече е признат." };
  if (!k.contact_id) return { ok: false, tekst: "Картонът му е изтрит, няма към какво да се върже." };
  const { error } = await sb.from("afiliat_klienti").update({ sastoyanie: "priet" }).eq("id", id);
  // Частичният уникален индекс пази „един приет на картон“.
  if (error?.code === "23505") return { ok: false, tekst: "Този клиент вече се води на друг афилиейт." };
  if (error) return PAK;
  const a = await afiliatPoId(k.afiliat_id);
  if (a) {
    await sb.from("contact_activities").insert({
      contact_id: k.contact_id,
      activity_type: AFILIAT_AKTIVNOST,
      title: `🤝 Препоръчан от ${[a.full_name, a.city, a.phone].filter(Boolean).join(" · ")}`,
      body: k.belezhka,
      metadata: { afiliat_id: a.id, afiliat_ime: a.full_name, afiliat_grad: a.city, afiliat_tel: a.phone, kak: k.kak, priznat: true },
      occurred_at: new Date().toISOString(),
      created_by: koi,
    });
    // Бележките за бизнеса, писани докато е чакал преглед, влизат в картона сега.
    await chakashtiKamKartona(sb, a, id, k.contact_id);
  }
  return gotovo("Признат е. Води се на афилиейта.");
}

/** Ръчна база (без ДДС) и процент; празно = автоматично. */
export async function korekcia(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const id = pole(fd, "id", 40);
  const baza = chislo(fd, "baza");
  const procent = chislo(fd, "procent");
  if (!ID.test(id) || baza === undefined || procent === undefined || (procent ?? 0) > 100) return { ok: false, tekst: "Напиши число, например 2500 и 10." };
  const { error } = await createServiceClient().from("afiliat_klienti").update({ baza_eur: baza, procent: procent == null ? null : procent / 100 }).eq("id", id);
  return error ? PAK : gotovo("Записано.");
}

export async function dvizhenie(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const afiliat_id = pole(fd, "id", 40);
  const vid = pole(fd, "vid", 20);
  const suma = chislo(fd, "suma");
  const data = pole(fd, "data", 10);
  if (!ID.test(afiliat_id) || (vid !== "izplashtane" && vid !== "nachislenie")) return PAK;
  if (!suma) return { ok: false, tekst: "Напиши сумата." };
  const { error } = await createServiceClient()
    .from("afiliat_dvizhenia")
    .insert({ afiliat_id, vid, suma_eur: Math.round(suma * 100) / 100, na_data: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : dnesSofia(), belezhka: pole(fd, "belezhka", 300) || null });
  return error ? PAK : gotovo(vid === "izplashtane" ? "Изплащането е записано." : "Начислението е записано.");
}

/** Спри/пусни и отметката „проба“. */
export async function prevklyuchi(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const id = pole(fd, "id", 40);
  const kakvo = pole(fd, "kakvo", 10);
  const na = pole(fd, "na", 5) === "true";
  if (!ID.test(id) || (kakvo !== "enabled" && kakvo !== "test")) return PAK;
  const { error } = await createServiceClient().from("afiliati").update({ [kakvo]: na }).eq("id", id);
  return error ? PAK : gotovo("Записано.");
}

/** Новата парола се показва веднъж; старите входове падат веднага. */
export async function novaParola(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const id = pole(fd, "id", 40);
  if (!ID.test(id)) return PAK;
  const parola = generatePassword(8);
  const { error } = await createServiceClient().from("afiliati").update({ password_hash: hashPassword(parola), vhod_greshni: 0, vhod_blok_do: null }).eq("id", id);
  return error ? PAK : { ok: true, tekst: `Новата парола: ${parola} (показва се само сега)` };
}
