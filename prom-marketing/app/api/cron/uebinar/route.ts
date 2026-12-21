import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { loadAkademiaIds, loadIvailoClaims } from "@/lib/team/ivailo";
import { NAPOMNYANIA, SADARZHANIE, dalzhimiImeili, sglobiImeil } from "@/lib/uebinar/napomnyania";
import { BEZ, EV_IMEIL, SLUG, ZAPAZENO, kamNotifier, kamNotifierSega, podatel, prati, pratiImeil } from "@/lib/uebinar/izprashtane";
import { VIBER_MEDIA, VIBER_ODOBRENI, dalzhimiPostove, viberPostZa, type ViberPost } from "@/lib/uebinar/viber-postove";
import { SLED_BROI_OT, VIBER_SLED_ODOBRENI, dalzhimiSled, sglobiSled, viberSledZa, type ViberKanal } from "@/lib/uebinar/viber-sled";
import { OTPISVANE_TYPE } from "@/lib/uebinar/otpisvane";
import { UEBINAR_LINKOVE } from "@/lib/uebinar/linkove";
import { sinhroniziraiPrisastvie } from "@/lib/uebinar/prisastvie";
import { pratiSledUebinara } from "@/lib/uebinar/sled-izprashtane";
import { vPoredicata } from "@/lib/uebinar/sled-uebinara";
import { otEkipaIds, zaNotifier } from "@/lib/uebinar/zapis";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Vercel Cron: GET /api/cron/uebinar — на всеки 5 минути.
 *
 * Праща дължимите писма за уебинара (графикът е в lib/uebinar/napomnyania.ts)
 * и пуска постовете във Viber канала. Всяко писмо и всеки пост първо се
 * „запазва“ в automation_events с уникален ключ, после се праща: повторно
 * пускане или две пускания едновременно не пращат второ писмо.
 *
 * Не получават: клиентите (stage won), хората в оферта, хората от Академията
 * (правилото на Ивайло), отписаните. Докато NAPOMNYANIA.vklyucheni е false,
 * не прави нищо.
 *
 * Auth: Vercel праща `Authorization: Bearer ${CRON_SECRET}`; ръчно — INTERNAL_SEND_TOKEN.
 */
const EV_VIBER = "uebinar_viber";

const pauza = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const ok =
    (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) ||
    (process.env.INTERNAL_SEND_TOKEN && auth === `Bearer ${process.env.INTERNAL_SEND_TOKEN}`);
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // Веднъж на час: работят ли ключовете (Notifier, Viber канала) — записва се само резултатът, никога ключът.
  await proveriVrazkite();
  await probaNaPodatelya();
  await probaSms();
  // Кой е дошъл и докога е стоял (Notifier) → опашките за звънене след уебинара и статистиката.
  // Работи и когато напомнянията са спрени; извън прозореца на уебинара не прави нищо.
  const prisastvie = await sinhroniziraiPrisastvie().catch((e) => ({ ok: false, prichina: e instanceof Error ? e.message : String(e) }));
  if (!NAPOMNYANIA.vklyucheni) return NextResponse.json({ ok: true, off: true, prisastvie });

  const started = Date.now();
  const now = Date.now();
  const sb = createServiceClient();
  const out = { imeili: 0, greshki: 0, viber: 0, sms: 0, propusnati: 0 };

  // 1) Записаните и кога са се записали (първото записване).
  const regs = await allRows<{ contact_id: string; occurred_at: string; metadata: { iztochnik?: unknown } | null }>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, occurred_at, metadata")
      .eq("activity_type", "uebinar_registration")
      .eq("metadata->>uebinar", SLUG)
      .order("occurred_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to)
  );
  const zapisan = new Map<string, string>();
  for (const r of regs.rows) if (!zapisan.has(r.contact_id)) zapisan.set(r.contact_id, r.occurred_at);
  const ids = [...zapisan.keys()];

  type C = { id: string; full_name: string | null; email: string | null; phone: string | null; stage: string | null; source: string | null; created_at: string };
  const contacts: C[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await sb.from("contacts").select("id, full_name, email, phone, stage, source, created_at").in("id", ids.slice(i, i + 200));
    contacts.push(...((data ?? []) as C[]));
  }

  // 2) Кой не получава: Академията (правилото), отписаните.
  let akademia = new Set<string>();
  try {
    const claims = await loadIvailoClaims(contacts, { now: new Date(now) }, sb);
    akademia = new Set([...claims].filter(([, c]) => c.why === "akademia").map(([id]) => id));
  } catch (e) {
    console.error("[cron/uebinar] claims", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "claims" }, { status: 500 });
  }
  const { data: otp } = await sb.from("contact_activities").select("contact_id").eq("activity_type", OTPISVANE_TYPE);
  const otpisani = new Set(((otp ?? []) as Array<{ contact_id: string }>).map((o) => o.contact_id));

  // 3) Какво вече е пратено.
  const prefix = `uebinar:${SLUG}:imeil:`;
  const sent = await allRows<{ idempotency_key: string; created_at: string }>((from, to) =>
    sb
      .from("automation_events")
      .select("idempotency_key, created_at")
      .eq("event_type", EV_IMEIL)
      .like("idempotency_key", `${prefix}%`)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to)
  );
  const pratenoNa = new Map<string, { nomera: Set<number>; poslednoSadarzhanie: number | null }>();
  for (const s of sent.rows) {
    const [n, cid] = s.idempotency_key.slice(prefix.length).split(":");
    const e = pratenoNa.get(cid) ?? { nomera: new Set<number>(), poslednoSadarzhanie: null };
    e.nomera.add(Number(n));
    if ((SADARZHANIE as readonly number[]).includes(Number(n))) e.poslednoSadarzhanie = new Date(s.created_at).getTime();
    pratenoNa.set(cid, e);
  }

  // 4) Писмата (потвърждението №1 обикновено вече е тръгнало при записването — ключът е същият).
  for (const c of contacts) {
    if (Date.now() - started > 240_000) break;
    const email = (c.email ?? "").trim();
    if (!email || BEZ.has(c.stage ?? "") || akademia.has(c.id) || otpisani.has(c.id)) {
      out.propusnati += 1;
      continue;
    }
    const due = dalzhimiImeili(zapisan.get(c.id)!, now, pratenoNa.get(c.id) ?? { nomera: new Set() });
    for (const n of due) {
      const r = await pratiImeil(sb, c, n);
      if (r === "prateno") out.imeili += 1;
      else if (r === "greshka") out.greshki += 1;
      if (r !== "veche") await pauza(550); // Resend: 2 заявки в секунда
    }
  }

  // 4б) Поредицата „След уебинара“ (П1–П3 към безплатния разговор) — lib/uebinar/sled-uebinara.ts.
  //     П2/П3 и до записаните само за предишните издания (Ивайло, 04.12.2026: „имейл кампания… заедно с календара“).
  const predishni = await predishniZapisani(sb, new Set(ids), akademia).catch((e) => {
    console.error("[cron/uebinar] predishni", e instanceof Error ? e.message : e);
    return [] as string[];
  });
  const sled = await pratiSledUebinara(sb, { ids, idsPredishni: predishni, akademia, otpisani, now, doKoga: started + 270_000 }).catch((e) => {
    console.error("[cron/uebinar] sled", e instanceof Error ? e.message : e);
    return { greshka: true };
  });

  // 5) SMS-ите: всеки записан с телефон отива веднъж в Notifier (обикновено още при записването).
  //    Пратените от екипа („🎓 Прати на уебинара“) — НЕ: без SMS, линка им го праща сетърът във Viber.
  const otEkipa = otEkipaIds(regs.rows);
  const izklyucheni = (id: string) => {
    const c = contacts.find((x) => x.id === id);
    return !c || BEZ.has(c.stage ?? "") || akademia.has(id) || otpisani.has(id);
  };
  for (const c of zaNotifier(contacts, izklyucheni, otEkipa)) {
    if (Date.now() - started > 280_000) break;
    if ((await kamNotifierSega(sb, c)) === "prateno") out.sms += 1;
  }

  // 6) Viber каналът (Channels Post API) — само ако има ключ и Ивайло е одобрил новите постове.
  const token = process.env.VIBER_KANAL_TOKEN;
  if (token && VIBER_ODOBRENI) {
    const { data: vp } = await sb.from("automation_events").select("idempotency_key").eq("event_type", EV_VIBER).like("idempotency_key", `uebinar:${SLUG}:viber:%`);
    const pusnati = new Set(((vp ?? []) as Array<{ idempotency_key: string }>).map((v) => v.idempotency_key.split(":").pop()!));
    const dalzhimi = dalzhimiPostove(now, pusnati);
    if (dalzhimi.length > 0) {
      const ot = await viberSuperAdmin(token);
      for (const kluch of dalzhimi) {
        const key = `uebinar:${SLUG}:viber:${kluch}`;
        const { data: claim, error } = await sb
          .from("automation_events")
          .insert({ event_type: EV_VIBER, status: ZAPAZENO, idempotency_key: key, summary: `Уебинар · Viber пост ${kluch}` })
          .select("id")
          .single();
        if (error || !claim) continue;
        const r = ot ? await viberPusni(token, ot, viberPostZa(kluch)) : { ok: false, error: "няма супер админ" };
        if (r.ok) {
          await sb
            .from("automation_events")
            .update({ status: "success", detail: r.error ? { zabelezhka: r.error } : {} })
            .eq("id", (claim as { id: string }).id);
          out.viber += 1;
        } else {
          // не излезе → ключът се освобождава и следващото пускане (след 5 мин.) опитва пак
          console.error("[cron/uebinar] viber", kluch, r.error);
          await sb.from("automation_events").delete().eq("id", (claim as { id: string }).id);
        }
      }
    }
  }

  // 7) След уебинара: постовете за записване на разговор (lib/uebinar/viber-sled.ts) — новият канал
  //    с VIBER_KANAL_TOKEN, старият с VIBER_KANAL_TOKEN_STAR (ако Ивайло го е сложил). По един пост наведнъж на канал.
  if (VIBER_SLED_ODOBRENI) {
    const kanali: Array<[ViberKanal, string | undefined]> = [
      ["nov", process.env.VIBER_KANAL_TOKEN],
      ["star", process.env.VIBER_KANAL_TOKEN_STAR],
    ];
    if (kanali.some(([, tok]) => tok)) {
      const { data: vp } = await sb.from("automation_events").select("idempotency_key").eq("event_type", EV_VIBER).like("idempotency_key", `uebinar:${SLUG}:viber:%`);
      const pusnati = new Set(((vp ?? []) as Array<{ idempotency_key: string }>).map((v) => v.idempotency_key.split(":").pop()!));
      let broi: number | null | undefined;
      for (const [kanal, tok] of kanali) {
        if (!tok) continue;
        const dalzhimi = dalzhimiSled(kanal, now, pusnati);
        if (dalzhimi.length === 0) continue;
        const ot = await viberSuperAdmin(tok);
        for (const kluch of dalzhimi) {
          const key = `uebinar:${SLUG}:viber:${kluch}`;
          const { data: claim, error } = await sb
            .from("automation_events")
            .insert({ event_type: EV_VIBER, status: ZAPAZENO, idempotency_key: key, summary: `Уебинар · Viber пост след уебинара ${kluch}` })
            .select("id")
            .single();
          if (error || !claim) continue;
          const p = viberSledZa(kluch);
          if (p.tekst.includes("{zapisani}") && broi === undefined) broi = await zapisaniOtRazgovor(sb);
          const r = ot ? await viberPusni(tok, ot, sglobiSled(p, broi ?? null)) : { ok: false, error: "няма супер админ" };
          if (r.ok) {
            await sb
              .from("automation_events")
              .update({ status: "success", detail: { kanal, ...(broi != null ? { zapisani: broi } : {}), ...(r.error ? { zabelezhka: r.error } : {}) } })
              .eq("id", (claim as { id: string }).id);
            out.viber += 1;
          } else {
            console.error("[cron/uebinar] viber след", kanal, kluch, r.error);
            await sb.from("automation_events").delete().eq("id", (claim as { id: string }).id);
          }
        }
      }
    }
  }

  return NextResponse.json({ ok: true, zapisani: contacts.length, ...out, sled, prisastvie });
}

/**
 * Записаните само за предишни издания (не и за сегашното), без хората от Академията —
 * те се добавят към `akademia`, за да ги изключи и поредицата. Само докато тече „След уебинара“.
 */
async function predishniZapisani(sb: ReturnType<typeof createServiceClient>, segashni: ReadonlySet<string>, akademia: Set<string>): Promise<string[]> {
  if (!vPoredicata(Date.now())) return [];
  const { rows } = await allRows<{ contact_id: string }>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id")
      .eq("activity_type", "uebinar_registration")
      .neq("metadata->>uebinar", SLUG)
      .order("id", { ascending: true })
      .range(from, to)
  );
  const ids = [...new Set(rows.map((r) => r.contact_id))].filter((id) => !segashni.has(id));
  if (ids.length === 0) return [];
  for (const id of await loadAkademiaIds(ids, sb)) akademia.add(id);
  return ids;
}

/** Колко души са си записали час сами от /razgovor след началото на уебинара (както пулта на суфльора). */
async function zapisaniOtRazgovor(sb: ReturnType<typeof createServiceClient>): Promise<number | null> {
  const { count, error } = await sb
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .gte("created_at", new Date(SLED_BROI_OT).toISOString())
    .ilike("raw_payload->>notes", "%Записа се сам от /razgovor%")
    .not("status", "in", "(cancelled,rejected)");
  return error ? null : (count ?? null);
}

const VIBER_WEBHOOK = "https://promarketing.pw/api/webhooks/viber-kanal";

/**
 * Проверка на връзките (веднъж на час, ключ в automation_events): Notifier —
 * четене на уебинара (нищо не праща); Viber — информацията за канала и дали има
 * webhook (без него Viber не публикува; ако липсва — задава го). В записа:
 * статуси, името на канала, брой абонати. Ключовете не се пишат никъде.
 */
async function proveriVrazkite(): Promise<void> {
  try {
    const sb = createServiceClient();
    const chas = new Date().toISOString().slice(0, 13);
    const key = `uebinar:${SLUG}:proverka:v2:${chas}`;
    const { data: claim, error } = await sb
      .from("automation_events")
      .insert({ event_type: "uebinar_proverka", status: ZAPAZENO, idempotency_key: key, summary: "Уебинар · проверка на Notifier и Viber" })
      .select("id")
      .single();
    if (error || !claim) return;
    const detail: Record<string, unknown> = {};
    const nKey = process.env.NOTIFIER_API_KEY;
    const nWeb = UEBINAR_LINKOVE.notifierWebinar;
    if (nKey && nWeb) {
      try {
        const r = await fetch(`https://notifierbg.com/api/v1/webinars/${encodeURIComponent(nWeb)}`, {
          headers: { Authorization: `Bearer ${nKey}` },
          signal: AbortSignal.timeout(10_000),
        });
        const j = (await r.json().catch(() => ({}))) as { webinar?: { name?: string; tracksLeads?: boolean; startAt?: string } };
        detail.notifier = { status: r.status, ime: j.webinar?.name ?? null, tracksLeads: j.webinar?.tracksLeads ?? null, startAt: j.webinar?.startAt ?? null };
      } catch (e) {
        detail.notifier = { greshka: e instanceof Error ? e.message : String(e) };
      }
    } else detail.notifier = { klyuch: !!nKey, webinar: !!nWeb };
    detail.viber = await proveriViberKanal(process.env.VIBER_KANAL_TOKEN);
    // Старият канал (у1, 29.11) — само ако Ивайло е сложил ключа му (постовете след уебинара).
    if (process.env.VIBER_KANAL_TOKEN_STAR) detail.viberStar = await proveriViberKanal(process.env.VIBER_KANAL_TOKEN_STAR);
    await sb.from("automation_events").update({ status: "success", detail }).eq("id", (claim as { id: string }).id);
  } catch (e) {
    console.error("[cron/uebinar] proverka", e instanceof Error ? e.message : e);
  }
}

/**
 * Еднократна проба на подателя ivailopetev.com (Ивайло, 25.11.2026): писмо №1
 * с „[ПРОБА]“ в темата до адреса за отговори (EMAIL_REPLY_TO, Gmail-ът на Ивайло).
 * v1 отиде до ivailo@promarketing.pw, който НЕ приема поща (MX → Vercel).
 * Ключ в automation_events → тръгва само веднъж, само с отделния ключ.
 */
async function probaNaPodatelya(): Promise<void> {
  const do_ = process.env.EMAIL_REPLY_TO;
  if (!process.env.RESEND_UEBINAR_API_KEY || !do_) return;
  try {
    const sb = createServiceClient();
    const key = `uebinar:${SLUG}:proba-podatel:v2`;
    const { data: claim, error } = await sb
      .from("automation_events")
      .insert({ event_type: "uebinar_proba", status: ZAPAZENO, idempotency_key: key, summary: "Уебинар · пробно писмо от ivailopetev.com" })
      .select("id")
      .single();
    if (error || !claim) return;
    const m = sglobiImeil(1, "Ивайло Петев", "https://ivailopetev.com/");
    const r = await prati({
      from: podatel(),
      to: do_,
      subject: `[ПРОБА] ${m.tema}`,
      html: m.html,
      text: m.tekst,
      replyTo: process.env.EMAIL_REPLY_TO || undefined,
      idempotencyKey: key,
    });
    await sb
      .from("automation_events")
      .update({ status: r.error ? "failed" : "success", detail: r.error ? { error: r.error, status: r.statusCode, from: podatel() } : { resend_id: r.id, from: podatel() } })
      .eq("id", (claim as { id: string }).id);
  } catch (e) {
    console.error("[cron/uebinar] proba", e instanceof Error ? e.message : e);
  }
}

/**
 * Еднократна проба на SMS-ите (Ивайло, 25.11.2026: „тествай SMS с моя
 * телефон“): Ивайло се записва в уебинара в Notifier като участник → идва
 * SMS-ът „при записване“ (после и 24 ч., 1 ч. и при начало, като на всички).
 * Ключ в automation_events → само веднъж. Картон в CRM не се прави.
 */
async function probaSms(): Promise<void> {
  const nKey = process.env.NOTIFIER_API_KEY;
  const nWeb = UEBINAR_LINKOVE.notifierWebinar;
  const email = process.env.EMAIL_REPLY_TO;
  if (!nKey || !nWeb || !email) return;
  try {
    const sb = createServiceClient();
    const key = `uebinar:${SLUG}:proba-sms:v1`;
    const { data: claim, error } = await sb
      .from("automation_events")
      .insert({ event_type: "uebinar_proba", status: ZAPAZENO, idempotency_key: key, summary: "Уебинар · проба на SMS (Notifier) към Ивайло" })
      .select("id")
      .single();
    if (error || !claim) return;
    const r = await kamNotifier(nKey, nWeb, { name: "Ивайло Петев", phone: "+359877399963", email });
    await sb
      .from("automation_events")
      .update({ status: r.ok ? "success" : "failed", detail: r.ok ? {} : { error: r.error } })
      .eq("id", (claim as { id: string }).id);
  } catch (e) {
    console.error("[cron/uebinar] proba sms", e instanceof Error ? e.message : e);
  }
}


/** Проверка на един Viber канал: работи ли ключът, кой канал е и има ли webhook (без него Viber не публикува — задава го). */
async function proveriViberKanal(vTok: string | undefined): Promise<Record<string, unknown>> {
  if (!vTok) return { klyuch: false };
  try {
    const r = await fetch("https://chatapi.viber.com/pa/get_account_info", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Viber-Auth-Token": vTok },
      body: JSON.stringify({ auth_token: vTok }),
      signal: AbortSignal.timeout(10_000),
    });
    const j = (await r.json()) as { status?: number; status_message?: string; id?: string; uri?: string; icon?: string; name?: string; webhook?: string; subscribers_count?: number; members?: Array<{ role: string }> };
    const v: Record<string, unknown> = {
      status: j.status,
      status_message: j.status_message,
      ime: j.name ?? null,
      // Кой канал е това (01.12.2026: два канала с едно и също име) — публични данни, не ключът.
      id: j.id ?? null,
      uri: j.uri ?? null,
      ikona: j.icon ?? null,
      abonati: j.subscribers_count ?? null,
      superadmin: !!j.members?.some((m) => m.role === "superadmin"),
      webhook: j.webhook || null,
    };
    if (j.status === 0 && !j.webhook) {
      const w = await fetch("https://chatapi.viber.com/pa/set_webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Viber-Auth-Token": vTok },
        body: JSON.stringify({ auth_token: vTok, url: VIBER_WEBHOOK }),
        signal: AbortSignal.timeout(10_000),
      });
      const wj = (await w.json().catch(() => ({}))) as { status?: number; status_message?: string };
      v.set_webhook = { status: wj.status, status_message: wj.status_message };
    }
    return v;
  } catch (e) {
    return { greshka: e instanceof Error ? e.message : String(e) };
  }
}

async function viberSuperAdmin(token: string): Promise<string | null> {
  try {
    const res = await fetch("https://chatapi.viber.com/pa/get_account_info", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Viber-Auth-Token": token },
      body: JSON.stringify({ auth_token: token }),
      signal: AbortSignal.timeout(10_000),
    });
    const j = (await res.json()) as { members?: Array<{ id: string; role: string }> };
    return j.members?.find((m) => m.role === "superadmin")?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Един пост в канала: картинка с текст, видео + текстът веднага след него
 * (API-то не дава текст на видеото) или само текст.
 */
async function viberPusni(token: string, from: string, p: ViberPost): Promise<{ ok: boolean; error?: string }> {
  if (p.kartina) {
    return viberPost(token, { from, type: "picture", media: `${VIBER_MEDIA}/${p.kartina}`, text: p.tekst });
  }
  if (p.video) {
    const v = await viberPost(token, {
      from,
      type: "video",
      media: `${VIBER_MEDIA}/${p.video.fajl}`,
      size: p.video.razmer,
      duration: p.video.sekundi,
      thumbnail: `${VIBER_MEDIA}/${p.video.thumb}`,
    });
    if (!v.ok) return v;
    const t = await viberPost(token, { from, type: "text", text: p.tekst });
    return t.ok ? t : { ok: true, error: `видеото излезе, текстът не: ${t.error}` };
  }
  return viberPost(token, { from, type: "text", text: p.tekst });
}

async function viberPost(token: string, body: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch("https://chatapi.viber.com/pa/post", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Viber-Auth-Token": token },
      body: JSON.stringify({ auth_token: token, ...body }),
      signal: AbortSignal.timeout(10_000),
    });
    const j = (await res.json()) as { status?: number; status_message?: string };
    return j.status === 0 ? { ok: true } : { ok: false, error: `${j.status}: ${j.status_message}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
