import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeGoogleScript, scriptHeartbeat, type ScriptAuthCfg } from "@/lib/crm/gmail-script-auth";
import { redoveZaTablicata, sinhronSTablicata } from "@/lib/team/otchet-sheet";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Синхронът „Отчет EOD“ ↔ таблицата на Рей („EOD Tracker“, Google Sheet) — 11.12.2026.
 * Вика го Google Apps Script-ът в акаунта на Ивайло (scripts/eod-sinhron/Code.gs) на всеки
 * 15 минути, с OpenID токена си (без таен ключ). За ръчни проби — Хермес токенът.
 */
const EOD_SCRIPT: ScriptAuthCfg = {
  audKey: "eod-sheet-aud",
  audEnv: "EOD_SCRIPT_AUD",
  linkedEvent: "eod_sheet_script_linked",
  linkedSummary: "Скриптът за EOD таблицата на Рей е вързан към CRM-а",
};

/**
 * GET /api/ekip/otchet-sheet — какво CRM-ът иска да има в таблицата (от 11.12.2026 или 35 дни
 * назад до днес): числата от бутоните + дописаното, по колоните на Рей.
 */
export async function GET(request: Request) {
  const auth = await authorizeGoogleScript(request, EOD_SCRIPT);
  if (!auth.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const r = await redoveZaTablicata();
  return NextResponse.json({ ok: true, ...r });
}

const kletka = z.union([z.string().max(60_000), z.number(), z.boolean(), z.null(), z.object({ d: z.string().max(10) })]);
const red = z.object({
  red: z.number().int().min(2).max(200_000),
  v: z.array(kletka).max(80),
  d: z.array(z.string().max(60_000)).max(80),
  f: z.array(z.string().max(10_000)).max(80),
});
const list = z
  .object({
    zaglavia: z.array(z.string().max(500)).max(80),
    zaglaviaF: z.array(z.string().max(10_000)).max(80).optional(),
    redove: z.array(red).max(20_000),
    maxRed: z.number().int().optional(),
  })
  .nullable()
  .optional();
const bodySchema = z.object({
  mozhePishe: z.boolean().default(false),
  popraviDati: z.boolean().default(true),
  settings: z
    .object({
      setters: z.array(z.string().max(200)).max(50).optional(),
      closers: z.array(z.string().max(200)).max(50).optional(),
    })
    .optional(),
  listove: z.object({ setter: list, closer: list }),
});

/**
 * POST /api/ekip/otchet-sheet — листовете „Setter EOD“ и „Closer EOD“, както ги чете скриптът.
 * CRM-ът внася промененото в таблицата и връща плана какво да се пише в нея (скриптът го
 * прилага само ако има право за писане).
 */
export async function POST(request: Request) {
  const auth = await authorizeGoogleScript(request, EOD_SCRIPT);
  if (!auth.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues.slice(0, 20) }, { status: 400 });
  }
  const r = await sinhronSTablicata(parsed.data);
  if ("greshka" in r) return NextResponse.json({ error: r.greshka }, { status: r.status });
  if (auth.viaScript) {
    await scriptHeartbeat(`EOD таблицата: прочетени ${r.procheteni} реда · внесени ${r.vneseni} · ${r.mozhePishe ? `за писане ${r.novi} нови реда и ${r.kletki} клетки` : "писането чака правото от Рей"}`, {
      event: "eod_sheet_run",
      key: "eod-sheet-run",
    });
  }
  return NextResponse.json({ ok: true, ...r });
}
