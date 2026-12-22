import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { sendEmail } from "@/lib/email/resend";
import { sendTelegram } from "@/lib/notifications/telegram";
import { escapeHtml } from "@/lib/text/escape";
import { fmtSofia } from "@/lib/team/time";
import { demoUrl } from "./registar";
import { demoPratenoAkt } from "./demo-status-rules";
import { TEKST_MAX, demoPismo, imeilOk, podatel, posledenDoskoro, tekstSLink, validirajPismo } from "./demo-imeil-rules";
import { zayavkaPoId } from "./zayavki";

/**
 * „📧 Прати по имейл“ за готовото демо на екипа (17.12.2026). Писмото тръгва от системата
 * през sendEmail (същият EMAIL_FROM като офертите), подател „<търговец> · ProMarketing“,
 * reply-to — имейлът на търговеца. Записва се като demo_sent с канал имейл — значката
 * „📤 пратено … · имейл“ в картона светва сама.
 */

const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");

type R<T = null> = { ok: true; data: T } | { ok: false; greshka: string };

async function gotovaNaKontakta(id: string, contactId: string) {
  const red = await zayavkaPoId(id);
  if (!red || red.contact_id !== contactId) return null;
  if (red.status !== "gotovo" || !red.demo_path) return null;
  return red;
}

export async function zapaziSaobshtenie(a: { id: string; contactId: string; tekst: unknown }): Promise<R> {
  const red = await gotovaNaKontakta(a.id, a.contactId);
  if (!red) return { ok: false, greshka: "Няма такова готово демо." };
  const tekst = typeof a.tekst === "string" ? a.tekst.replace(/\r\n/g, "\n").trim() : "";
  if (tekst.length > TEKST_MAX) return { ok: false, greshka: `Текстът е до ${TEKST_MAX} знака.` };
  const { error } = await createServiceClient().from("demo_zayavki").update({ saobshtenie_klient: tekst || null }).eq("id", red.id);
  return error ? { ok: false, greshka: "Не се записа. Опитай пак." } : { ok: true, data: null };
}

export interface Podatel {
  ime: string;
  /** имейлът на търговеца — за reply-to */
  imeil: string | null;
}

export async function pratiDemoImeil(a: { id: string; contactId: string; tema: unknown; tekst: unknown; ot: Podatel }): Promise<R<{ to: string }>> {
  const red = await gotovaNaKontakta(a.id, a.contactId);
  if (!red || !red.demo_path) return { ok: false, greshka: "Няма такова готово демо." };
  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("full_name, company, email").eq("id", a.contactId).maybeSingle();
  const k = c as { full_name: string | null; company: string | null; email: string | null } | null;
  if (!k || !imeilOk(k.email)) return { ok: false, greshka: "Няма имейл. Добави го в картона." };
  const p = validirajPismo({ to: k.email, tema: a.tema, tekst: a.tekst });
  if (!p.ok) return { ok: false, greshka: p.greshka };

  const url = demoUrl({ path: red.demo_path, contactId: a.contactId }, SITE());
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data: prateni } = await sb
    .from("contact_activities")
    .select("occurred_at, metadata")
    .eq("contact_id", a.contactId)
    .eq("activity_type", "demo_sent")
    .contains("metadata", { demo_path: red.demo_path })
    .gte("occurred_at", since);
  const posledno = posledenDoskoro(
    ((prateni ?? []) as Array<{ occurred_at: string; metadata: Record<string, unknown> | null }>).map((r) => ({ at: r.occurred_at, to: typeof r.metadata?.to === "string" ? r.metadata.to : null })),
    p.to
  );
  if (posledno) return { ok: false, greshka: `Вече е пратено в ${fmtSofia(posledno)}. Изчакай 10 минути.` };

  const tekst = tekstSLink(p.tekst, url);
  const pismo = demoPismo({ tekst, url });
  const r = await sendEmail({
    to: p.to,
    subject: p.tema,
    html: pismo.html,
    text: pismo.text,
    replyTo: a.ot.imeil ?? undefined,
    fromName: (f) => podatel(f, a.ot.ime),
    tags: [{ name: "potok", value: "demo" }],
  });
  if (r.error) return { ok: false, greshka: "Писмото не тръгна. Опитай пак след малко." };

  const zapis = demoPratenoAkt({ path: red.demo_path, url, kanal: "email", tema: red.tema });
  await sb.from("contact_activities").insert({
    contact_id: a.contactId,
    ...zapis,
    body: `Тема: ${p.tema}\n\n${tekst}`,
    metadata: { ...zapis.metadata, to: p.to, subject: p.tema, zayavka_id: red.id, by: a.ot.ime, resend_id: r.id },
    occurred_at: new Date().toISOString(),
    created_by: a.ot.ime,
  });
  if (tekst !== red.saobshtenie_klient) await sb.from("demo_zayavki").update({ saobshtenie_klient: tekst }).eq("id", red.id);
  const ime = (k.full_name ?? "").trim() || k.company?.trim() || "клиента";
  await sendTelegram(`📧 <b>${escapeHtml(a.ot.ime)}</b> прати демото на <b>${escapeHtml(ime)}</b> · ${escapeHtml(url)}`, {
    buttons: [{ text: "Картонът", url: `${SITE()}/ekip/liid/${a.contactId}#demo` }],
    puls: { tema: "prodazhba", vazhnost: "normalno" },
  }).catch(() => false);
  return { ok: true, data: { to: p.to } };
}
