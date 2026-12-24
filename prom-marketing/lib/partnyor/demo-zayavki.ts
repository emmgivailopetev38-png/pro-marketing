import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { sendEmail } from "@/lib/email/resend";
import { escapeHtml } from "@/lib/text/escape";
import { sendTelegram } from "@/lib/notifications/telegram";
import { imeilDoSobstvenika } from "@/lib/notifications/sobstvenik-imeil";
import { OBSHTI_COLS, eDublikat, smeniStatus, vzemiRed, type ZayavkaObshto } from "@/lib/demo/zayavki-db";
import {
  BELEZHKA_MAX,
  SAOBSHTENIE_MAX,
  chistTekst,
  chistZapisUrl,
  demoPathPartnyorOk,
  dobaviKamZadanie,
  slozhiLink,
  validirajZadanie,
  zaseednala,
  type KoiPravi,
  type ZayavkaStatus,
} from "@/lib/demo/zayavki-rules";
import { newCode, portalUrl, SITE } from "./rules";
import type { PartnerLead, PartnerRow } from "./types";

/**
 * Поръчките за демо на партньора (17.12.2026) — таблица partner_demo_zayavki.
 * ⛔ Изолирано: само partner_* таблици; известията — в нейния чат, на нейния имейл
 * и в Telegram до Ивайло. Нищо в общия CRM, нищо към екипа.
 */

export interface PartnerDemoZayavka extends ZayavkaObshto {
  partner_id: string;
  lead_id: string;
}

const T = "partner_demo_zayavki";
const COLS = `${OBSHTI_COLS}, partner_id, lead_id`;
const LEAD_COLS = "id, company, person, phone, email, city, industry, need, status, next_step_at, deal_value_eur, created_at, updated_at";
const adminBtn = (partnerId: string) => ({ buttons: [{ text: "🤝 Партньорът", url: `${SITE}/admin/partnyori/${partnerId}` }], puls: { tema: "prodazhba", vazhnost: "normalno" } as const });

type R<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function leadNa(partnerId: string, leadId: string): Promise<PartnerLead | null> {
  const { data } = await createServiceClient().from("partner_leads").select(LEAD_COLS).eq("id", leadId).eq("partner_id", partnerId).maybeSingle();
  return (data as PartnerLead | null) ?? null;
}

export async function zayavkaNa(partnerId: string | null, id: string): Promise<PartnerDemoZayavka | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  let q = createServiceClient().from(T).select(COLS).eq("id", id);
  if (partnerId) q = q.eq("partner_id", partnerId);
  const { data } = await q.maybeSingle();
  return (data as PartnerDemoZayavka | null) ?? null;
}

export async function demoZayavkiNaPartnyor(partnerId: string): Promise<PartnerDemoZayavka[]> {
  const { data } = await createServiceClient().from(T).select(COLS).eq("partner_id", partnerId).order("created_at", { ascending: false }).limit(200);
  return (data ?? []) as PartnerDemoZayavka[];
}

/** Нова поръчка от портала. Отворена (вкл. „трябва още“) → допълва се, не се поръчва пак. */
export async function sazdaiPartnerZayavka(p: PartnerRow, leadId: string, zadanie: unknown, zapisUrl: unknown): Promise<R<{ red: PartnerDemoZayavka; lead: PartnerLead }>> {
  const zad = validirajZadanie(zadanie);
  if (!zad.ok) return { ok: false, error: zad.greshka };
  const zap = chistZapisUrl(zapisUrl);
  if (!zap.ok) return { ok: false, error: zap.greshka };
  const lead = await leadNa(p.id, leadId);
  if (!lead) return { ok: false, error: "Фирмата не е намерена" };
  const sb = createServiceClient();
  const { data: otvorena } = await sb.from(T).select("id").eq("lead_id", lead.id).eq("vid", "novo").in("status", ["nova", "v_rabota", "problem"]).limit(1);
  if ((otvorena ?? []).length > 0) return { ok: false, error: "Вече има поръчка за тази фирма. Добави към нея." };
  const { data, error } = await sb.from(T).insert({ partner_id: p.id, lead_id: lead.id, zadanie: zad.text, zapis_url: zap.url }).select(COLS).single();
  if (eDublikat(error)) return { ok: false, error: "Вече има поръчка за тази фирма. Добави към нея." };
  if (error || !data) return { ok: false, error: "Не се записа. Опитай пак." };
  const red = data as PartnerDemoZayavka;
  const kratko = red.zadanie.length > 300 ? `${red.zadanie.slice(0, 299)}…` : red.zadanie;
  // Telegram и писмо САМО до Ивайло (24.12.2026): нищо към екипа, нищо в общия CRM.
  await Promise.all([
    sendTelegram(`🎁 <b>${escapeHtml(p.full_name)}</b> поръча демо за <b>${escapeHtml(lead.company)}</b>\n<i>${escapeHtml(kratko)}</i>`, adminBtn(p.id)).catch(() => false),
    imeilDoSobstvenika(
      {
        tema: `🎁 ${p.full_name} поръча демо · ${lead.company}`,
        zaglavie: `${p.full_name} поръча демо за ${lead.company}.`,
        redove: [
          { etiket: "Поръча", stoinost: `${p.full_name} (партньор)` },
          { etiket: "Фирма", stoinost: lead.company },
          { etiket: "Човек", stoinost: lead.person },
          { etiket: "Телефон", stoinost: lead.phone },
          { etiket: "Град", stoinost: lead.city },
          { etiket: "Бранш", stoinost: lead.industry },
          { etiket: "Запис на срещата", stoinost: red.zapis_url },
        ],
        tekstEtiket: "Заданието",
        tekst: red.zadanie,
        butoni: [{ text: "Партньорът в админа", url: `${SITE}/admin/partnyori/${p.id}` }],
      },
      { vid: "demo-partnyor", idempotencyKey: `partner-demo-zayavka-${red.id}` }
    ),
  ]);
  return { ok: true, data: { red, lead } };
}

export async function dobaviPartnerZayavka(p: PartnerRow, id: string, tekst: unknown): Promise<R<PartnerDemoZayavka>> {
  const red = await zayavkaNa(p.id, id);
  if (!red || !["nova", "v_rabota", "problem"].includes(red.status)) return { ok: false, error: "Няма отворена поръчка." };
  const nov = dobaviKamZadanie(red.zadanie, tekst, p.full_name);
  if (!nov.ok) return { ok: false, error: nov.greshka };
  const sb = createServiceClient();
  if (red.status === "problem") {
    const r = await smeniStatus<PartnerDemoZayavka>(sb, T, COLS, red, "nova", "targovec", { zadanie: nov.text, belezhka: null });
    return r.ok ? { ok: true, data: r.red } : { ok: false, error: r.greshka };
  }
  const { data } = await sb.from(T).update({ zadanie: nov.text }).eq("id", red.id).eq("status", red.status).select(COLS).maybeSingle();
  return data ? { ok: true, data: data as PartnerDemoZayavka } : { ok: false, error: "Поръчката току-що се промени. Опитай пак." };
}

// ── Задачата на Мака ────────────────────────────────────────────────────

export async function partnerZayavkiZaStroitel(statusi: ZayavkaStatus[], samoZaseednali: boolean): Promise<PartnerDemoZayavka[]> {
  const { data } = await createServiceClient().from(T).select(COLS).in("status", statusi).order("created_at", { ascending: true }).limit(50);
  const redove = (data ?? []) as PartnerDemoZayavka[];
  return samoZaseednali ? redove.filter((r) => r.status !== "v_rabota" || zaseednala(r)) : redove;
}

/** Контекстът за строителя: фирмата, слъгът, последните 40 активности, витрината, готовите демота. */
export async function partnerKontekst(r: PartnerDemoZayavka) {
  const sb = createServiceClient();
  const [{ data: p }, { data: l }, { data: acts }, { data: shows }, { data: gotovi }] = await Promise.all([
    sb.from("partners").select("slug, full_name").eq("id", r.partner_id).maybeSingle(),
    sb.from("partner_leads").select("company, person, industry, city, need, status").eq("id", r.lead_id).maybeSingle(),
    sb.from("partner_activities").select("kind, outcome, body, created_at").eq("lead_id", r.lead_id).order("created_at", { ascending: false }).limit(40),
    sb.from("partner_showcases").select("code").eq("lead_id", r.lead_id).order("created_at", { ascending: true }).limit(1),
    sb.from(T).select("demo_path").eq("lead_id", r.lead_id).eq("status", "gotovo"),
  ]);
  const kod = ((shows ?? []) as Array<{ code: string }>)[0]?.code ?? null;
  const patishta = [...new Set(((gotovi ?? []) as Array<{ demo_path: string | null }>).map((g) => g.demo_path).filter((x): x is string => !!x))];
  return {
    partnyor: { slug: (p as { slug: string } | null)?.slug ?? null, ime: (p as { full_name: string } | null)?.full_name ?? null },
    firma: l ?? null,
    aktivnosti: ((acts ?? []) as Array<{ kind: string; outcome: string | null; body: string | null; created_at: string }>).map((a) => ({ ...a, body: a.body ? a.body.slice(0, 1500) : null })),
    vitrina: kod ? { code: kod } : null,
    gotovi_demota: patishta.map((path) => ({ path, url: kod ? `${SITE}${path}?k=${kod}` : `${SITE}${path}` })),
  };
}

export async function vzemiPartnerZayavka(id: string): Promise<PartnerDemoZayavka | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return vzemiRed<PartnerDemoZayavka>(createServiceClient(), T, COLS, id);
}

/** Кодът на витрината на фирмата — съществуващата или нова (без видеа), за личния линк ?k=. */
async function kodNaVitrina(partnerId: string, lead: PartnerLead): Promise<string | null> {
  const sb = createServiceClient();
  const { data } = await sb.from("partner_showcases").select("code").eq("partner_id", partnerId).eq("lead_id", lead.id).order("created_at", { ascending: true }).limit(1);
  const veche = ((data ?? []) as Array<{ code: string }>)[0]?.code;
  if (veche) return veche;
  for (let i = 0; i < 4; i++) {
    const code = newCode();
    const { error } = await sb.from("partner_showcases").insert({ partner_id: partnerId, lead_id: lead.id, code, title: `Демо · ${lead.company}`.slice(0, 120), video_ids: [] });
    if (!error) return code;
  }
  return null;
}

async function partnerSTokena(partnerId: string): Promise<{ slug: string; full_name: string; email: string | null; token: string } | null> {
  const { data } = await createServiceClient().from("partners").select("slug, full_name, email, token").eq("id", partnerId).maybeSingle();
  return (data as { slug: string; full_name: string; email: string | null; token: string } | null) ?? null;
}

/** Чатът ѝ + имейл (ако има) + Telegram до Ивайло. */
async function izvesti(partnerId: string, p: { full_name: string; email: string | null; token: string }, tema: string, chat: string): Promise<boolean> {
  const sb = createServiceClient();
  const { error } = await sb.from("partner_messages").insert({ partner_id: partnerId, from_owner: true, body: chat.slice(0, 3000) });
  if (p.email) {
    const link = portalUrl(p.token);
    await sendEmail({
      to: p.email,
      subject: tema,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d1221;"><p style="white-space:pre-wrap;">${escapeHtml(chat)}</p><p style="margin-top:18px;"><a href="${link}" style="display:inline-block;background:#0891b2;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold;">Отвори портала</a></p></div>`,
      text: `${chat}\n\n${link}`,
    }).catch(() => null);
  }
  return !error;
}

export async function gotovoPartnerZayavka(id: string, v: { demo_path?: unknown; tema?: unknown; saobshtenie_klient?: unknown; belezhka?: unknown }): Promise<R<{ red: PartnerDemoZayavka; url: string; saobshtenie_klient: string }>> {
  const red = await zayavkaNa(null, id);
  if (!red) return { ok: false, error: "Няма такава поръчка." };
  const p = await partnerSTokena(red.partner_id);
  const lead = await leadNa(red.partner_id, red.lead_id);
  if (!p || !lead) return { ok: false, error: "Партньорът или фирмата ги няма." };
  const path = typeof v.demo_path === "string" ? v.demo_path.trim() : "";
  if (!demoPathPartnyorOk(path, p.slug)) return { ok: false, error: `demo_path трябва да е /t/${p.slug}/demo/<име>.` };
  const kod = await kodNaVitrina(red.partner_id, lead);
  if (!kod) return { ok: false, error: "Витрината (кодът ?k=) не се направи. Опитай пак." };
  const url = `${SITE}${path}?k=${kod}`;
  const tema = chistTekst(v.tema, 200) || "Лично демо";
  const saob = slozhiLink(chistTekst(v.saobshtenie_klient, SAOBSHTENIE_MAX), url);
  const sb = createServiceClient();
  const r = await smeniStatus<PartnerDemoZayavka>(sb, T, COLS, red, "gotovo", "stroitel", {
    demo_path: path,
    tema,
    saobshtenie_klient: saob || null,
    belezhka: chistTekst(v.belezhka, BELEZHKA_MAX) || null,
    gotova_at: new Date().toISOString(),
  });
  if (!r.ok) return { ok: false, error: r.greshka };
  await sb.from("partner_activities").insert({ partner_id: red.partner_id, lead_id: red.lead_id, kind: "note", body: `🎁 Демото е готово: ${url}`, meta: { demo_path: path, zayavka_id: red.id, url } });
  const chat = [`🎁 Демото за ${lead.company} е готово: ${url}`, ...(saob ? ["", "Съобщение за клиента (копирай):", saob] : []), "", "Виж го в портала под фирмата. Оттам можеш да го пратиш и по имейл."].join("\n");
  const ok = await izvesti(red.partner_id, p, `🎁 Демото за ${lead.company} е готово`, chat);
  await sendTelegram(`🎁 Готово демо за <b>${escapeHtml(lead.company)}</b> (поръча ${escapeHtml(p.full_name)}) · ${escapeHtml(url)}`, adminBtn(red.partner_id)).catch(() => false);
  if (ok) await sb.from(T).update({ izvestena_at: new Date().toISOString() }).eq("id", red.id);
  return { ok: true, data: { red: r.red, url, saobshtenie_klient: saob } };
}

export async function problemPartnerZayavka(id: string, belezhka: unknown): Promise<R<PartnerDemoZayavka>> {
  const b = chistTekst(belezhka, BELEZHKA_MAX);
  if (!b) return { ok: false, error: "При „проблем“ belezhka е задължителна." };
  const red = await zayavkaNa(null, id);
  if (!red) return { ok: false, error: "Няма такава поръчка." };
  const p = await partnerSTokena(red.partner_id);
  const lead = await leadNa(red.partner_id, red.lead_id);
  if (!p || !lead) return { ok: false, error: "Партньорът или фирмата ги няма." };
  const sb = createServiceClient();
  const r = await smeniStatus<PartnerDemoZayavka>(sb, T, COLS, red, "problem", "stroitel", { belezhka: b });
  if (!r.ok) return { ok: false, error: r.greshka };
  const chat = `⚠️ Демото за ${lead.company} чака още малко от теб: ${b}\nДопиши в портала под фирмата → „➕ Добави към поръчката“.`;
  const ok = await izvesti(red.partner_id, p, `⚠️ Демото за ${lead.company} чака още малко от теб`, chat);
  await sendTelegram(`⚠️ Демото за <b>${escapeHtml(lead.company)}</b> чака ${escapeHtml(p.full_name)}: ${escapeHtml(b)}`, adminBtn(red.partner_id)).catch(() => false);
  if (ok) await sb.from(T).update({ izvestena_at: new Date().toISOString() }).eq("id", red.id);
  return { ok: true, data: r.red };
}

export async function otkazhiPartnerZayavka(id: string, koi: KoiPravi): Promise<R<PartnerDemoZayavka>> {
  const red = await zayavkaNa(null, id);
  if (!red) return { ok: false, error: "Няма такава поръчка." };
  const r = await smeniStatus<PartnerDemoZayavka>(createServiceClient(), T, COLS, red, "otkazana", koi);
  return r.ok ? { ok: true, data: r.red } : { ok: false, error: r.greshka };
}
