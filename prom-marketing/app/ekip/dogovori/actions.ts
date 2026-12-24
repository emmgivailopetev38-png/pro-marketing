"use server";
/**
 * Действията на екипа по договорите (24.12.2026). Кой какво може решава lib/dogovori при всяко
 * извикване; тук се пазят изтеклата сесия и формата на входа.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type KartonZaForma, tarsiKartoni } from "@/lib/dogovori/kartoni";
import { otkade } from "@/lib/dogovori/otkade";
import { logGreshka, ne } from "@/lib/dogovori/sreda";
import { DOGOVOR_VIDOVE } from "@/lib/dogovori/tipove";
import { type Rez, anulirai, izprati, odobri, potvardiHarti, predai, reshiOtkaz, udalzhi, zameni, zapaziChernova } from "@/lib/dogovori/za-stranicite";
import { type TeamActor, getTeamActor } from "@/lib/team/session";

const red = z.object({ kakvo: z.string().max(1000), opisanie: z.string().max(2000) });
const chernova = z.object({
  vid: z.enum(DOGOVOR_VIDOVE),
  poleta: z.record(z.string().max(60), z.union([z.string().max(5000), z.number(), z.boolean(), z.null()])),
  spisaci: z.object({ obhvat: z.array(red).max(60).optional(), kriterii: z.array(red).max(60).optional() }).optional(),
  contact_id: z.string().uuid().nullish(),
  offer_id: z.string().uuid().nullish(),
});
export type ChernovaVhod = z.input<typeof chernova>;
const id = z.string().uuid();

/** Общият ред: вход → проверка на формата → действие → обновяване на екраните. */
async function deistvie<V, T extends object>(shema: z.ZodType<V>, vhod: unknown, rabota: (a: TeamActor, v: V) => Promise<Rez<T>>): Promise<Rez<T>> {
  try {
    const actor = await getTeamActor();
    if (!actor) return ne("Сесията ти изтече. Влез отново в профила си.");
    const v = shema.safeParse(vhod);
    if (!v.success) return ne("Нещо в данните не е наред. Презареди страницата и опитай пак.");
    const r = await rabota(actor, v.data);
    if (r.ok) revalidatePath("/ekip/dogovori", "layout");
    return r;
  } catch (e) {
    logGreshka("действие на екипа", null, e);
    return ne("Не стана. Опитай пак след минута.");
  }
}

export async function zapaziChernovaAction(vhod: ChernovaVhod, dogovorId?: string | null): Promise<Rez<{ id: string }>> {
  return deistvie(z.object({ v: chernova, id: id.nullish() }), { v: vhod, id: dogovorId }, (a, x) => zapaziChernova(a, x.v, x.id));
}
const kanal = z.enum(["Viber", "WhatsApp", "имейл", "телефон", "лично"]);
const den = z.string().max(10);
const proverka = z.object({
  registar: z.object({ data: den, nachin: z.enum(["podelno", "zaedno"]) }).nullish(),
  adres: z.object({ data: den, kanal }).nullish(),
  kanal_link: kanal.nullish(),
});
export type ProverkaVhod = z.input<typeof proverka>;
/** versia = updated_at на черновата, която човекът е прочел: променена ли е междувременно, не тръгва. */
export async function izpratiAction(dogovorId: string, validen_dni: number | undefined, pr: ProverkaVhod | undefined, versia: string): Promise<Rez<{ adres: string; valid_until: string; nomer: string }>> {
  return deistvie(z.object({ id, dni: z.number().int().optional(), pr: proverka.optional(), versia: z.string().max(60) }), { id: dogovorId, dni: validen_dni, pr, versia }, async (a, x) => izprati(a, x.id, { validen_dni: x.dni, proverka: x.pr, versia: x.versia, ...(await otkade()) }));
}
export async function udalzhiAction(dogovorId: string): Promise<Rez<{ valid_until: string }>> {
  return deistvie(id, dogovorId, (a, x) => udalzhi(a, x));
}
export async function predaiAction(dogovorId: string, prichina?: "zaedno"): Promise<Rez> {
  return deistvie(z.object({ id, prichina: z.literal("zaedno").optional() }), { id: dogovorId, prichina }, (a, x) => predai(a, x.id, x.prichina));
}
export async function reshiOtkazAction(dogovorId: string, priema: boolean): Promise<Rez> {
  return deistvie(z.object({ id, priema: z.boolean() }), { id: dogovorId, priema }, (a, x) => reshiOtkaz(a, x.id, x.priema));
}
export async function anuliraiAction(dogovorId: string): Promise<Rez> {
  return deistvie(id, dogovorId, (a, x) => anulirai(a, x));
}
export async function zameniAction(dogovorId: string): Promise<Rez<{ id: string }>> {
  return deistvie(id, dogovorId, (a, x) => zameni(a, x));
}
export async function potvardiHartiAction(dogovorId: string, data: string): Promise<Rez> {
  return deistvie(z.object({ id, data: den }), { id: dogovorId, data }, (a, x) => potvardiHarti(a, x.id, x.data));
}
export async function odobriAction(tekst: string): Promise<Rez<{ partida: string; saobshtenie: { status: string; neuspeshni?: number } }>> {
  return deistvie(z.string().max(20_000), tekst, async (a, x) => odobri(a, { tekst: x, ...(await otkade()) }));
}
export async function tarsiKartoniAction(q: string): Promise<Rez<{ hora: KartonZaForma[] }>> {
  try {
    const actor = await getTeamActor();
    if (!actor) return ne("Сесията ти изтече. Влез отново в профила си.");
    return { ok: true, hora: await tarsiKartoni(actor, String(q)) };
  } catch (e) {
    logGreshka("търсене на картон", null, e);
    return ne("Търсенето не стана. Опитай пак.");
  }
}
