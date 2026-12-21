"use server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { requireTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { isKonsultant } from "@/lib/team/types";
import { kartonVidimZa } from "@/lib/team/karton-rules";
import { izklyucheniyaNaEkipa } from "@/lib/team/za-ekipa";
import { DEMO_REGISTAR, demoUrl, lichniPatishta, normalizePath } from "@/lib/demo/registar";
import { demoPratenoAkt, kanalOt } from "@/lib/demo/demo-status-rules";

export interface PratihDemotoStanje {
  status: "nachalo" | "ok" | "greshka";
  greshka?: string;
}

/**
 * „📤 Пратих демото“ в картона (15.12.2026) — запис demo_sent с линка и канала. Бутонът
 * се вижда по ролята, но действието е публично — затова правата се проверяват пак тук:
 * всеки, който вижда „Лийдове“, без консултанта (той само чете). Пътят идва от браузъра,
 * затова се приема само демо на този човек (от регистъра или вече записано в картона му).
 */
export async function pratihDemotoAction(_prev: PratihDemotoStanje, fd: FormData): Promise<PratihDemotoStanje> {
  const actor = await requireTeamActor().catch(() => null);
  if (!actor) return { status: "greshka", greshka: "Влез отново в профила си." };
  if (!allowed(actor, "liidove") || (actor.kind === "member" && isKonsultant(actor.member))) {
    return { status: "greshka", greshka: "Нямаш права да отбелязваш демота." };
  }
  const contactId = String(fd.get("contact_id") ?? "");
  const path = normalizePath(String(fd.get("path") ?? ""));
  const kanal = kanalOt(fd.get("kanal"));
  if (!/^[0-9a-f-]{36}$/i.test(contactId) || !path.startsWith("/demo/")) return { status: "greshka", greshka: "Липсва демото или човекът." };

  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("id, source").eq("id", contactId).maybeSingle();
  if (
    !c ||
    (!kartonVidimZa((c as { source: string | null }).source, actor.kind === "owner" ? { kind: "owner" } : { kind: "member", pari: true }) &&
      !(await izklyucheniyaNaEkipa(sb)).has(contactId))
  ) {
    return { status: "greshka", greshka: "Няма такъв картон." };
  }
  const reg = DEMO_REGISTAR.find((z) => z.path === path && z.contactId === contactId);
  // Личното демо на Ивайло (`lichno`) е само негово: членът не го вижда, значи не го и отбелязва.
  if ((reg?.lichno || lichniPatishta().has(path)) && actor.kind !== "owner") return { status: "greshka", greshka: "Това демо не е на този човек." };
  let tema = reg?.tema ?? null;
  if (!reg) {
    const { data: zapisano } = await sb
      .from("contact_activities")
      .select("metadata")
      .eq("contact_id", contactId)
      .in("activity_type", ["demo_created", "demo_sent"])
      .contains("metadata", { demo_path: path })
      .limit(1)
      .maybeSingle();
    if (!zapisano) return { status: "greshka", greshka: "Това демо не е на този човек." };
    const t = (zapisano as { metadata: Record<string, unknown> | null }).metadata?.tema;
    tema = typeof t === "string" ? t : null;
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
  const zapis = demoPratenoAkt({ path, url: demoUrl({ path, contactId }, site), kanal, tema, kakvo: String(fd.get("belezhka") ?? "") });
  const { error } = await sb.from("contact_activities").insert({
    contact_id: contactId,
    ...zapis,
    metadata: { ...zapis.metadata, team_member_id: actor.member?.id ?? null },
    occurred_at: new Date().toISOString(),
    created_by: actor.name,
  });
  if (error) return { status: "greshka", greshka: "Не се записа, опитай пак." };
  revalidatePath(`/ekip/liid/${contactId}`);
  revalidatePath("/ekip/demota");
  return { status: "ok" };
}
