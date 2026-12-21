"use server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { requireTeamActor, type TeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { pravoNa } from "@/lib/team/prava";
import { normalizeBgPhone } from "@/lib/leads/obuchenie-az";
import { PRODUKT_INFO } from "@/lib/leads/produkt";
import { otkadeLabel } from "@/lib/leads/ruchen";
import { phoneKey9 } from "@/lib/team/manager-rules";
import { dobaviBelezhka, nameriVBazata, sazdaiRuchenLiid, zarediKandidati, type Aktyor, type NameremDublikat } from "@/lib/team/ruchen-liid";
import { POLETA, chiyE, dublikatTekst, istinskiImeil, validirai, type NovLiidStanje, type NovLiidVhod } from "@/lib/team/ruchen-liid-rules";

/**
 * „➕ Нов лийд“ на ръка (11.12.2026) — от „Звънене“ и „Лийдове“. Бутонът се вижда по
 * ролята, но id-то на действието е в публичния JS — затова правата се проверяват пак тук.
 *
 * rezhim=nov      — проверка за дубликат → нов картон (или „вече е в CRM-а“);
 * rezhim=belezhka — „📝 Добави бележката към него“: човекът се търси наново по
 *                   телефона/имейла от формата (id от браузъра не се приема).
 */
export async function novLiidAction(_prev: NovLiidStanje, fd: FormData): Promise<NovLiidStanje> {
  const actor = await requireTeamActor().catch(() => null);
  if (!actor) return { status: "greshka", greshka: "Влез отново в профила си." };
  const zabrana = pravoNa(actor, "nov_liid");
  if (zabrana) return { status: "greshka", greshka: zabrana };

  const vhod: NovLiidVhod = {};
  for (const p of POLETA) vhod[p] = String(fd.get(p) ?? "");
  const aktyor: Aktyor = { name: actor.name, slug: actor.slug, memberId: actor.member?.id ?? null };
  const sb = createServiceClient();

  if (String(fd.get("rezhim") ?? "") === "belezhka") {
    const telefon = normalizeBgPhone(vhod.telefon ?? "");
    const imeil = istinskiImeil(vhod.imeil);
    if (!telefon && !imeil) return { status: "greshka", greshka: "Трябва телефонът или имейлът, за да го намеря." };
    const d = await nameriVBazata(sb, { telefon: telefon ?? "", imeil }).catch(() => null);
    if (!d) return { status: "greshka", greshka: "Не го намерих в CRM-а — запиши го като нов." };
    const r = await dobaviBelezhka({ dublikat: d, aktyor, otkade: vhod.otkade ?? null, belezhka: vhod.belezhka ?? null });
    if (!r.ok) return { status: "greshka", greshka: r.greshka };
    obnovi();
    return { status: "belezhka", tekst: `✅ Бележката е добавена към ${d.ime}.`, link: linkKam(actor, d) };
  }

  const v = validirai(vhod);
  if (!v.ok) return { status: "greshka", greshka: "Поправи отбелязаното отдолу.", greshki: v.greshki };
  const danni = v.danni;

  const reshenie = chiyE({ kto: actor, aktyorId: aktyor.memberId, izbor: danni.chiy, kandidati: await zarediKandidati() });
  if (reshenie.vid === "greshka") return { status: "greshka", greshka: reshenie.greshka, greshki: { chiy: reshenie.greshka } };

  let d: NameremDublikat | null;
  try {
    d = await nameriVBazata(sb, { telefon: danni.telefon, imeil: danni.imeil });
  } catch {
    return { status: "greshka", greshka: "Не успях да проверя дали вече е в CRM-а. Опитай пак след малко." };
  }
  if (d) return dublikatStanje(actor, d);

  const r = await sazdaiRuchenLiid({ danni, reshenie, aktyor });
  if (!r.ok) return "dublikat" in r ? dublikatStanje(actor, r.dublikat) : { status: "greshka", greshka: r.greshka };
  obnovi(r.contactId);

  const produkt = PRODUKT_INFO[danni.produkt].label;
  const otkade = otkadeLabel(danni.otkade) ?? danni.otkade;
  const pri = !r.pri
    ? "още при никого — няма кой да поеме (кажи на Ивайло)"
    : r.pri === actor.name
      ? "при теб — в „🆕 Нови“ за първи разговор"
      : `при ${r.pri}${r.poRotacia ? " (по ротацията)" : ""}`;
  return {
    status: "zapisan",
    tekst: `✅ ${danni.ime} е в CRM-а · ${produkt} · ${otkade} · ${pri}. Без автоматични писма и без Ели — звъни човекът.`,
    link: linkKam(actor, { vid: "kontakt", telefon: danni.telefon }),
  };
}

function dublikatStanje(actor: TeamActor, d: NameremDublikat): NovLiidStanje {
  return { status: "dublikat", vid: d.vid, tekst: dublikatTekst(d), link: linkKam(actor, d) };
}

/** Къде се отваря човекът: картата в „Звънене“ (търсачката), иначе в „Лийдове“; студената — в „❄️ Студени“. */
function linkKam(actor: TeamActor, d: { vid: "kontakt" | "studen"; telefon: string | null }): string | null {
  const k = phoneKey9(d.telefon);
  if (d.vid === "studen") return allowed(actor, "zvanene") ? "/ekip?vid=studeni" : null;
  if (!k) return null;
  if (allowed(actor, "zvanene")) return `/ekip?q=${k}`;
  if (allowed(actor, "liidove")) return `/ekip/liidove?q=${k}`;
  return null;
}

function obnovi(contactId?: string) {
  revalidatePath("/ekip");
  revalidatePath("/ekip/liidove");
  revalidatePath("/ekip/prodazhbi");
  revalidatePath("/ekip/dashboard");
  revalidatePath("/admin");
  if (contactId) revalidatePath(`/admin/clients/${contactId}`);
}
