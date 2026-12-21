"use server";
/**
 * Записите от разговорите (15.12.2026): започни качване (подписан линк), потвърди и препиши,
 * чуй. Файлът НЕ минава оттук — браузърът го качва направо в бъкета.
 */
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { requireTeamActor, type TeamActor } from "@/lib/team/session";
import { pravoNa } from "@/lib/team/prava";
import { isUuid } from "@/lib/team/razgovor-zapis-rules";
import { linkZaSlushane, potvardiKachvane, prepishi, zapochniZapis } from "@/lib/team/razgovor-zapis";

type Res<T> = ({ ok: true } & T) | { ok: false; error: string };

async function actor(): Promise<TeamActor | null> {
  try {
    return await requireTeamActor();
  } catch {
    return null;
  }
}

const ktoOf = (a: TeamActor) => (a.kind === "owner" ? ({ kind: "owner" } as const) : ({ kind: "member", member: a.member } as const));

export async function zapochniZapisAction(input: {
  contactId: string;
  vid: "glasova" | "razgovor";
  mime: string;
  name: string | null;
  size: number;
  sekundi: number | null;
}): Promise<Res<{ id: string; path: string; token: string; mime: string }>> {
  const a = await actor();
  if (!a) return { ok: false, error: "Сесията е изтекла. Влез отново." };
  const zabrana = pravoNa(a, "zvanene");
  if (zabrana) return { ok: false, error: zabrana };
  if (!isUuid(input.contactId)) return { ok: false, error: "Невалиден картон." };
  return zapochniZapis({
    contactId: input.contactId,
    vid: input.vid,
    mime: input.mime,
    name: input.name,
    size: Number(input.size),
    sekundi: input.sekundi == null ? null : Number(input.sekundi),
    memberId: a.member?.id ?? null,
    chovekKey: a.slug,
    by: a.name,
  });
}

/**
 * Файлът е качен. Гласовата бележка се преписва веднага (текстът отива в полето за бележка);
 * записът на разговора — във фон, преписът излиза в картона по-късно.
 */
export async function zavarshiZapisAction(id: string): Promise<Res<{ prepis: string | null; vFon: boolean; sekundi: number | null }>> {
  const a = await actor();
  if (!a) return { ok: false, error: "Сесията е изтекла. Влез отново." };
  if (!isUuid(id)) return { ok: false, error: "Невалиден запис." };
  const r = await potvardiKachvane(id, a.member?.id ?? null);
  if (!r.ok) return r;
  revalidatePath(`/ekip/liid/${r.row.contact_id}`);
  if (r.row.vid === "razgovor") {
    after(async () => {
      await prepishi(id);
      revalidatePath(`/ekip/liid/${r.row.contact_id}`);
    });
    return { ok: true, prepis: null, vFon: true, sekundi: r.row.prodalzhitelnost_s };
  }
  return { ok: true, prepis: await prepishi(id), vFon: false, sekundi: r.row.prodalzhitelnost_s };
}

export async function chuiZapisAction(id: string): Promise<Res<{ url: string; prepis: string | null }>> {
  const a = await actor();
  if (!a) return { ok: false, error: "Сесията е изтекла. Влез отново." };
  if (!isUuid(id)) return { ok: false, error: "Невалиден запис." };
  return linkZaSlushane(id, ktoOf(a));
}
