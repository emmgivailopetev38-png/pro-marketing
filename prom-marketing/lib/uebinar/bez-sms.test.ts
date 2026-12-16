import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * „🎓 Прати на уебинара“ БЕЗ SMS (Ивайло, 01.12.2026 ~17:00): пратеният от екипа не
 * отива в Notifier по никой път — нито веднага, нито от крона, нито при повторно
 * записване от лендинга. Записаният от лендинга си отива в Notifier както досега.
 * Базата е малка фалшива (в паметта), мрежата (fetch) — подменена.
 */

type Row = Record<string, unknown>;
const h = vi.hoisted(() => ({ db: {} as Record<string, Row[]>, log: [] as string[] }));

function pole(row: Row, key: string): unknown {
  const m = /^(\w+)->>(\w+)$/.exec(key);
  if (m) {
    const v = (row[m[1]] as Row | null)?.[m[2]];
    return v === undefined || v === null ? null : String(v);
  }
  return row[key];
}

function tablica(name: string) {
  const rows = (h.db[name] ??= []);
  const filters: Array<(r: Row) => boolean> = [];
  let op: "select" | "insert" | "update" | "delete" = "select";
  let payload: Row | null = null;
  let one: "single" | "maybe" | null = null;
  let lim = Infinity;
  const b = {
    select: () => b,
    eq: (k: string, v: unknown) => ((filters.push((r) => pole(r, k) === v)), b),
    is: (k: string, v: unknown) => ((filters.push((r) => (pole(r, k) ?? null) === v)), b),
    in: (k: string, vs: unknown[]) => ((filters.push((r) => vs.includes(pole(r, k)))), b),
    like: (k: string, p: string) => ((filters.push((r) => String(pole(r, k)).startsWith(p.replace(/%$/, "")))), b),
    order: () => b,
    range: () => b,
    limit: (n: number) => ((lim = n), b),
    single: () => ((one = "single"), b),
    maybeSingle: () => ((one = "maybe"), b),
    insert: (p: Row) => ((op = "insert"), (payload = p), b),
    update: (p: Row) => ((op = "update"), (payload = p), b),
    delete: () => ((op = "delete"), b),
    then(res: (v: unknown) => void, rej?: (e: unknown) => void) {
      try {
        res(run());
      } catch (e) {
        rej?.(e);
      }
    },
  };
  function run(): { data: unknown; error: { code?: string; message: string } | null } {
    const match = (r: Row) => filters.every((f) => f(r));
    if (op === "insert") {
      const key = payload!.idempotency_key;
      if (key && rows.some((r) => r.idempotency_key === key)) return { data: null, error: { code: "23505", message: "duplicate key" } };
      const row = { id: `${name}-${rows.length + 1}`, ...payload! };
      rows.push(row);
      h.log.push(`insert ${name}${key ? ` ${String(key)}` : ""}`);
      return { data: one ? row : [row], error: null };
    }
    if (op === "update") {
      rows.filter(match).forEach((r) => Object.assign(r, payload));
      return { data: null, error: null };
    }
    if (op === "delete") {
      h.db[name] = rows.filter((r) => !match(r));
      return { data: null, error: null };
    }
    const found = rows.filter(match).slice(0, lim);
    if (one) return { data: found[0] ?? null, error: null };
    return { data: found, error: null };
  }
  return b;
}

vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({ from: (t: string) => tablica(t) }) }));
vi.mock("@/lib/team/ivailo", () => ({ loadIvailoClaims: async () => new Map() }));

import { zapishiZaIzdanieto } from "./zapisvane";
import { BEZ_SMS_DETAIL, kamNotifierSega, notifierKluch, vednagaSledZapisvane } from "./izprashtane";
import { otEkipaIds, zaNotifier } from "./zapis";
import { NA_ZHIVO } from "./na-zhivo";
import { createServiceClient } from "@/lib/supabase/service";

const fetchMock = vi.fn(async (url: string) => {
  h.log.push(`fetch ${url}`);
  return new Response(JSON.stringify({ id: "resend-1" }), { status: 200 });
});

const KONTAKT = { id: "11111111-1111-1111-1111-111111111111", full_name: "Мария Петрова", email: "maria@example.com", phone: "+359888123456", stage: "contacted", source: "meta_lead", created_at: "2026-11-20T10:00:00Z" };
const notifierPovikan = () => fetchMock.mock.calls.some(([u]) => String(u).includes("notifierbg.com"));
const resendPovikan = () => fetchMock.mock.calls.filter(([u]) => String(u).includes("api.resend.com")).length;

beforeEach(() => {
  h.db = { contacts: [{ ...KONTAKT }], contact_activities: [], automation_events: [] };
  h.log = [];
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NOTIFIER_API_KEY", "test-notifier");
  vi.stubEnv("RESEND_UEBINAR_API_KEY", "test-resend");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-01T15:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("пратен от екипа: Notifier по никой път", () => {
  it("записването заема ключа на Notifier („skipped“, bez_sms) ПРЕДИ активността", async () => {
    const sb = createServiceClient();
    const r = await zapishiZaIzdanieto(sb, { contactId: KONTAKT.id, metadata: { iztochnik: "setter", prati_ot: "Сезер" }, createdBy: "Сезер", bezSms: true });
    expect(r).toMatchObject({ already: false, error: null });
    const key = notifierKluch(KONTAKT.id, NA_ZHIVO.slug);
    expect(h.log).toEqual([`insert automation_events ${key}`, "insert contact_activities"]);
    expect(h.db.automation_events[0]).toMatchObject({ status: "skipped", event_type: "uebinar_notifier", detail: BEZ_SMS_DETAIL });
  });

  it("веднага: тръгва само писмо №1, Notifier не се вика", async () => {
    const sb = createServiceClient();
    await zapishiZaIzdanieto(sb, { contactId: KONTAKT.id, metadata: { iztochnik: "setter" }, createdBy: "Сезер", bezSms: true });
    const r = await vednagaSledZapisvane(KONTAKT.id, { otEkipa: true });
    expect(r).toMatchObject({ imeil: "prateno", sms: "spryano", zashto: null });
    expect(resendPovikan()).toBe(1);
    expect(notifierPovikan()).toBe(false);
  });

  it("кронът: прескача го (zaNotifier), а и самото подаване вижда заетия ключ", async () => {
    const sb = createServiceClient();
    await zapishiZaIzdanieto(sb, { contactId: KONTAKT.id, metadata: { iztochnik: "setter" }, createdBy: "Сезер", bezSms: true });
    const regs = h.db.contact_activities as Array<{ contact_id: string; metadata: { iztochnik?: unknown } }>;
    const otEkipa = otEkipaIds(regs);
    expect(zaNotifier([KONTAKT], () => false, otEkipa)).toEqual([]);
    // втората защита: дори да се стигне до подаването — „вече“, без мрежа
    expect(await kamNotifierSega(sb, KONTAKT)).toBe("veche");
    expect(notifierPovikan()).toBe(false);
  });

  it("после се записва и от лендинга (повторно): пак без Notifier", async () => {
    const sb = createServiceClient();
    await zapishiZaIzdanieto(sb, { contactId: KONTAKT.id, metadata: { iztochnik: "setter" }, createdBy: "Сезер", bezSms: true });
    await vednagaSledZapisvane(KONTAKT.id); // пътят на лендинга при „already“
    expect(notifierPovikan()).toBe(false);
  });

  it("отписан: без писма и без SMS", async () => {
    h.db.contact_activities.push({ id: "o1", contact_id: KONTAKT.id, activity_type: "uebinar_otpisvane" });
    const r = await vednagaSledZapisvane(KONTAKT.id, { otEkipa: true });
    expect(r).toMatchObject({ imeil: "spryano", sms: "spryano", zashto: "otpisan" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("записан от лендинга: както досега", () => {
  it("писмо №1 + Notifier (SMS-ите)", async () => {
    const sb = createServiceClient();
    await zapishiZaIzdanieto(sb, { contactId: KONTAKT.id, metadata: {}, createdBy: "website" });
    expect(h.db.automation_events).toHaveLength(0);
    const r = await vednagaSledZapisvane(KONTAKT.id);
    expect(r).toMatchObject({ imeil: "prateno", sms: "prateno" });
    expect(notifierPovikan()).toBe(true);
  });

  it("кронът го подава (не е от екипа)", () => {
    const otEkipa = otEkipaIds([{ contact_id: KONTAKT.id, metadata: { uebinar: NA_ZHIVO.slug } as never }]);
    expect(zaNotifier([KONTAKT], () => false, otEkipa)).toEqual([KONTAKT]);
  });
});

describe("уебинарът е свършил: Notifier не се вика (16.12.2026)", () => {
  it("след началото + 4 ч. kamNotifierSega връща „lipsva“ без мрежа и без ключ", async () => {
    vi.setSystemTime(new Date(new Date(NA_ZHIVO.dateISO).getTime() + 5 * 3600_000));
    const sb = createServiceClient();
    expect(await kamNotifierSega(sb, KONTAKT)).toBe("lipsva");
    expect(notifierPovikan()).toBe(false);
    expect(h.db.automation_events).toHaveLength(0);
  });

  it("преди началото — подава както досега", async () => {
    vi.setSystemTime(new Date(new Date(NA_ZHIVO.dateISO).getTime() - 3600_000));
    const sb = createServiceClient();
    expect(await kamNotifierSega(sb, KONTAKT)).toBe("prateno");
    expect(notifierPovikan()).toBe(true);
  });
});
