"use server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { requireTeamActor, type TeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { isKonsultant } from "@/lib/team/types";
import { kartonVidimZa } from "@/lib/team/karton-rules";
import { izklyucheniyaNaEkipa } from "@/lib/team/za-ekipa";
import { participantKey } from "@/lib/team/roles";
import { ownerEmail } from "@/lib/team/notify";
import { sofiaLocalToIso } from "@/lib/team/time";
import { dobaviKamZayavka, otkazhiZayavka, sazdaiZayavka } from "@/lib/demo/zayavki";
import { pratiDemoImeil, zapaziSaobshtenie } from "@/lib/demo/demo-imeil";

/**
 * „🎁 Демо“ в картона (17.12.2026): поръчка, допълване, отказ, редакция на съобщението
 * за клиента и „📧 Прати по имейл“. Правата се проверяват тук пак: всеки с „Лийдове“
 * без консултанта (той само чете); личните хора на Ивайло — само той.
 */

export interface DemoStanje {
  status: "nachalo" | "ok" | "greshka";
  saobshtenie?: string;
  greshka?: string;
}

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const UUID = /^[0-9a-f-]{36}$/i;

async function pazach(contactId: string): Promise<{ actor: TeamActor } | { greshka: string }> {
  const actor = await requireTeamActor().catch(() => null);
  if (!actor) return { greshka: "Влез отново в профила си." };
  if (!allowed(actor, "liidove") || (actor.kind === "member" && isKonsultant(actor.member))) return { greshka: "Нямаш права за това." };
  if (!UUID.test(contactId)) return { greshka: "Липсва човекът." };
  const { data: c } = await createServiceClient().from("contacts").select("source").eq("id", contactId).maybeSingle();
  if (
    !c ||
    (!kartonVidimZa((c as { source: string | null }).source, actor.kind === "owner" ? { kind: "owner" } : { kind: "member", pari: true }) &&
      !(await izklyucheniyaNaEkipa()).has(contactId))
  ) {
    return { greshka: "Няма такъв картон." };
  }
  return { actor };
}

const gotovo = (contactId: string, saobshtenie: string): DemoStanje => {
  revalidatePath(`/ekip/liid/${contactId}`);
  revalidatePath("/ekip/demota");
  return { status: "ok", saobshtenie };
};

export async function poruchaiDemoAction(_p: DemoStanje, fd: FormData): Promise<DemoStanje> {
  const contactId = s(fd, "contact_id");
  const g = await pazach(contactId);
  if ("greshka" in g) return { status: "greshka", greshka: g.greshka };
  const bookingId = s(fd, "booking_id");
  const vid = s(fd, "vid") === "popravka" ? "popravka" : "novo";
  const vtori = s(fd, "vtori_razgovor");
  const r = await sazdaiZayavka({
    contactId,
    bookingId: UUID.test(bookingId) ? bookingId : null,
    vid,
    popravkaNa: vid === "popravka" ? s(fd, "popravka_na") : null,
    poruchal: { key: participantKey(g.actor.member), ime: g.actor.name },
    zadanie: String(fd.get("zadanie") ?? ""),
    zapisUrl: s(fd, "zapis_url"),
    vtoriRazgovorAt: vtori ? sofiaLocalToIso(vtori) : null,
  });
  if (!r.ok) return { status: "greshka", greshka: r.greshka };
  return gotovo(contactId, "Поръчано. Claude го прави и ще ти пише в „Съобщения“ и на имейла, щом е готово.");
}

export async function dobaviDemoAction(_p: DemoStanje, fd: FormData): Promise<DemoStanje> {
  const contactId = s(fd, "contact_id");
  const g = await pazach(contactId);
  if ("greshka" in g) return { status: "greshka", greshka: g.greshka };
  const r = await dobaviKamZayavka({ id: s(fd, "id"), contactId, tekst: String(fd.get("tekst") ?? ""), ime: g.actor.name, koi: g.actor.kind === "owner" ? "ivailo" : "targovec" });
  if (!r.ok) return { status: "greshka", greshka: r.greshka };
  return gotovo(contactId, "Добавено към поръчката.");
}

export async function otkazhiDemoAction(_p: DemoStanje, fd: FormData): Promise<DemoStanje> {
  const contactId = s(fd, "contact_id");
  const g = await pazach(contactId);
  if ("greshka" in g) return { status: "greshka", greshka: g.greshka };
  const r = await otkazhiZayavka({ id: s(fd, "id"), contactId, koi: g.actor.kind === "owner" ? "ivailo" : "targovec" });
  if (!r.ok) return { status: "greshka", greshka: r.greshka };
  return gotovo(contactId, "Поръчката е отказана.");
}

export async function zapaziSaobshtenieAction(_p: DemoStanje, fd: FormData): Promise<DemoStanje> {
  const contactId = s(fd, "contact_id");
  const g = await pazach(contactId);
  if ("greshka" in g) return { status: "greshka", greshka: g.greshka };
  const r = await zapaziSaobshtenie({ id: s(fd, "id"), contactId, tekst: String(fd.get("tekst") ?? "") });
  if (!r.ok) return { status: "greshka", greshka: r.greshka };
  return gotovo(contactId, "Запазено.");
}

export async function pratiDemoImeilAction(_p: DemoStanje, fd: FormData): Promise<DemoStanje> {
  const contactId = s(fd, "contact_id");
  const g = await pazach(contactId);
  if ("greshka" in g) return { status: "greshka", greshka: g.greshka };
  const imeil = g.actor.kind === "owner" ? ownerEmail() : g.actor.member.email ?? null;
  const r = await pratiDemoImeil({ id: s(fd, "id"), contactId, tema: s(fd, "tema"), tekst: String(fd.get("tekst") ?? ""), ot: { ime: g.actor.name, imeil } });
  if (!r.ok) return { status: "greshka", greshka: r.greshka };
  return gotovo(contactId, `Пратено на ${r.data.to}. Отговорите идват при теб.`);
}
