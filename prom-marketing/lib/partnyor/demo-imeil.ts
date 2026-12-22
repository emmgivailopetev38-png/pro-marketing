import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { sendEmail } from "@/lib/email/resend";
import { escapeHtml } from "@/lib/text/escape";
import { sendTelegram } from "@/lib/notifications/telegram";
import { TEKST_MAX, demoPismo, imeilOk, podatel, posledenDoskoro, tekstSLink, validirajPismo } from "@/lib/demo/demo-imeil-rules";
import { zayavkaNa } from "./demo-zayavki";
import { SITE } from "./rules";
import type { PartnerRow } from "./types";

/**
 * „📧 Прати по имейл“ за готовото демо на партньора (17.12.2026): от системата, подател
 * „<партньорът> · ProMarketing“, reply-to — нейният имейл. Записът е в partner_activities
 * (showcase_sent); ⛔ нищо в общия CRM.
 */

type R<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function gotovaUrl(p: PartnerRow, id: string) {
  const red = await zayavkaNa(p.id, id);
  if (!red || red.status !== "gotovo" || !red.demo_path) return null;
  const { data } = await createServiceClient().from("partner_showcases").select("code").eq("partner_id", p.id).eq("lead_id", red.lead_id).order("created_at", { ascending: true }).limit(1);
  const kod = ((data ?? []) as Array<{ code: string }>)[0]?.code;
  return { red, url: kod ? `${SITE}${red.demo_path}?k=${kod}` : `${SITE}${red.demo_path}` };
}

export async function zapaziPartnerSaobshtenie(p: PartnerRow, id: string, tekst: unknown): Promise<R> {
  const g = await gotovaUrl(p, id);
  if (!g) return { ok: false, error: "Няма такова готово демо." };
  const t = typeof tekst === "string" ? tekst.replace(/\r\n/g, "\n").trim() : "";
  if (t.length > TEKST_MAX) return { ok: false, error: `Текстът е до ${TEKST_MAX} знака.` };
  const { error } = await createServiceClient().from("partner_demo_zayavki").update({ saobshtenie_klient: t || null }).eq("id", g.red.id).eq("partner_id", p.id);
  return error ? { ok: false, error: "Не се записа. Опитай пак." } : { ok: true, data: null };
}

export async function pratiPartnerDemoImeil(p: PartnerRow, id: string, tema: unknown, tekst: unknown): Promise<R<{ to: string }>> {
  const g = await gotovaUrl(p, id);
  if (!g || !g.red.demo_path) return { ok: false, error: "Няма такова готово демо." };
  const sb = createServiceClient();
  const { data: l } = await sb.from("partner_leads").select("company, email").eq("id", g.red.lead_id).eq("partner_id", p.id).maybeSingle();
  const lead = l as { company: string; email: string | null } | null;
  if (!lead || !imeilOk(lead.email)) return { ok: false, error: "Няма имейл на фирмата. Добави го." };
  const v = validirajPismo({ to: lead.email, tema, tekst });
  if (!v.ok) return { ok: false, error: v.greshka };

  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data: prateni } = await sb
    .from("partner_activities")
    .select("created_at, meta")
    .eq("partner_id", p.id)
    .eq("lead_id", g.red.lead_id)
    .eq("kind", "showcase_sent")
    .gte("created_at", since);
  const posledno = posledenDoskoro(
    ((prateni ?? []) as Array<{ created_at: string; meta: Record<string, unknown> | null }>)
      .filter((r) => r.meta?.demo_path === g.red.demo_path)
      .map((r) => ({ at: r.created_at, to: typeof r.meta?.to === "string" ? r.meta.to : null })),
    v.to
  );
  if (posledno) {
    const chas = new Date(posledno).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
    return { ok: false, error: `Вече е пратено в ${chas}. Изчакай 10 минути.` };
  }

  const finalen = tekstSLink(v.tekst, g.url);
  const pismo = demoPismo({ tekst: finalen, url: g.url });
  const r = await sendEmail({
    to: v.to,
    subject: v.tema,
    html: pismo.html,
    text: pismo.text,
    replyTo: imeilOk(p.email) ? p.email : undefined,
    fromName: (f) => podatel(f, p.full_name),
    tags: [{ name: "potok", value: "demo-partnyor" }],
  });
  if (r.error) return { ok: false, error: "Писмото не тръгна. Опитай пак след малко." };

  await sb.from("partner_activities").insert({
    partner_id: p.id,
    lead_id: g.red.lead_id,
    kind: "showcase_sent",
    body: `📧 Демото пратено на ${v.to} · ${v.tema}`,
    meta: { demo_path: g.red.demo_path, url: g.url, to: v.to, subject: v.tema, zayavka_id: g.red.id, by: p.full_name, resend_id: r.id },
  });
  if (finalen !== g.red.saobshtenie_klient) await sb.from("partner_demo_zayavki").update({ saobshtenie_klient: finalen }).eq("id", g.red.id);
  await sendTelegram(`📧 <b>${escapeHtml(p.full_name)}</b> прати демото на <b>${escapeHtml(lead.company)}</b> · ${escapeHtml(g.url)}`, {
    buttons: [{ text: "🤝 Партньорът", url: `${SITE}/admin/partnyori/${p.id}` }],
    puls: { tema: "prodazhba", vazhnost: "normalno" },
  }).catch(() => false);
  return { ok: true, data: { to: v.to } };
}
