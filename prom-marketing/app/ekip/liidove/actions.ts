"use server";
import { getTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { istoriaNaLiid } from "@/lib/team/liidove";
import { fmtSofia } from "@/lib/team/time";
import { istoriaZaEkrana, type IstoriaRed } from "@/lib/team/liidove-istoria-rules";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * „история · N“ на реда в „Всички лийдове“ — зарежда се при отваряне (15.12.2026).
 * Същите права като страницата: влязъл човек с модула „Лийдове“; личните контакти
 * на Ивайло не излизат (проверката е в istoriaNaLiid, на сървъра).
 */
export async function zarediIstoriaNaLiid(contactId: string): Promise<{ ok: true; redove: IstoriaRed[] } | { ok: false; error: string }> {
  const actor = await getTeamActor();
  if (!actor) return { ok: false, error: "Влез отново в системата." };
  if (!allowed(actor, "liidove")) return { ok: false, error: "Нямаш достъп до „Лийдове“." };
  if (!UUID.test(contactId)) return { ok: false, error: "Няма такъв картон." };
  try {
    const h = await istoriaNaLiid(contactId);
    if (h === null) return { ok: false, error: "Няма такъв картон." };
    return { ok: true, redove: istoriaZaEkrana(h, fmtSofia) };
  } catch {
    return { ok: false, error: "Историята не се зареди. Опитай пак." };
  }
}
