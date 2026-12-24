/** Знаците, че подписът трябва да се погледне от човек (24.12.2026). Влизат в листа и в писмото до управителя. */
import "server-only";
import { listMembers } from "@/lib/team/repository";
import type { Sabitie } from "./baza";
import { logGreshka } from "./sreda";
import type { DogovorRed } from "./tipove";

export async function signali(d: Pick<DogovorRed, "id" | "klient_imeil" | "podpis_ip" | "podpis_ua">, s: Sabitie[]): Promise<string[]> {
  const izpraten = s.filter((x) => x.vid === "izpraten").at(-1);
  const podpis = s.filter((x) => x.vid === "podpisan").at(-1)?.danni;
  const r: string[] = [];
  const sverka = (izpraten?.danni.imeil as { sverka?: string } | undefined)?.sverka;
  if (sverka === "razlichen") r.push("Имейлът за кода е различен от този в картона.");
  if (sverka === "nyama") r.push("В картона няма имейл за сверка (или няма картон): адресът за кода е вписан от търговеца.");
  if (s.some((x) => x.vid === "redaktiran" && x.danni.mahnata_ugovorka)) r.push("От черновата е махната допълнителна уговорка. Провери какво е обещано.");
  if (d.podpis_ip && izpraten?.ip === d.podpis_ip) r.push(`Подписът е от същия интернет адрес, от който договорът е изпратен${d.podpis_ua && izpraten.user_agent === d.podpis_ua.slice(0, 400) ? ", и със същия вид браузър" : ""}.`);
  try {
    if ((await listMembers()).some((m) => m.email?.trim().toLowerCase() === d.klient_imeil)) r.push("Имейлът за кода е на член на екипа на Изпълнителя.");
  } catch (e) {
    logGreshka("сверка на имейла с екипа", d.id, e);
  }
  const k = podpis?.kachestvo as { vid?: string } | undefined;
  if (k?.vid && k.vid !== "vpisan") r.push("Подписал е човек, различен от вписания в договора представляващ.");
  return r;
}
