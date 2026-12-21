import { describe, it, expect, beforeEach, vi } from "vitest";
import { createFakeSupabase, resetFakeIds, type FakeSupabase } from "@/lib/crm/fake-supabase";

/**
 * Имейлът от демото „Протоколи“ — без мрежа: Resend, PDF-ът и базата са
 * подменени. Проверява белия списък, копието до собственика, тавана и записа
 * в картона.
 */
const h = vi.hoisted(() => ({
  fake: null as unknown as FakeSupabase,
  pisma: [] as Array<Record<string, unknown>>,
  resendGreshka: null as string | null,
}));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.fake }));
vi.mock("@/lib/team/notify", () => ({ ownerEmail: () => "sobstvenik@example.com" }));
vi.mock("@/lib/email/relay-from", () => ({ relayFromAddress: () => "sistema@example.com" }));
vi.mock("@/lib/pdf/protokol-document", () => ({ protokolPdf: async () => Buffer.from("%PDF-1.4 test") }));
vi.mock("@/lib/email/resend", () => ({
  sendRelayEmail: async (args: Record<string, unknown>) => {
    if (h.resendGreshka) return { id: null, error: h.resendGreshka, statusCode: 500 };
    h.pisma.push(args);
    return { id: `re_${h.pisma.length}`, error: null, statusCode: null };
  },
}));

import { POST } from "./route";
import { FIRMI, OBSHTA_FIRMA, type Obekt } from "@/lib/protokol/firmi";
import { kanonichenTekst, prazniProverki, sha256Hex, vsichkoIzpravno, type ProtokolSadarzhanie, type ProtokolZapis } from "@/lib/protokol/logika";
import { izgradiPismo } from "@/lib/protokol/pismo";

const KONTAKT = "aa67bcf2-b5de-44e1-a1cf-c22a1fbc271a";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function zapis(firma = "tisoft", promeni: Partial<ProtokolSadarzhanie> = {}): ProtokolZapis {
  const f = firma === "obshto" ? OBSHTA_FIRMA : FIRMI[firma];
  const { vazli, ...obekt } = f.obekti[0] as Obekt;
  const p = vsichkoIzpravno(prazniProverki(), "1M", null);
  const s: ProtokolSadarzhanie = {
    firma: f.slug,
    nomer: 1,
    datum: "2026-12-07",
    vid: "1M",
    obekt,
    proverki: p.proverki,
    pozharogasitelna: { status: null, zabelezhka: "" },
    vazli,
    sistemataRaboti: "normalno",
    zabelezhki: "",
    sledvashto: "2027-01-07",
    snimka: null,
    tehnik: { id: f.tehnitsi[0].id, ime: f.tehnitsi[0].ime },
    podpisalVazlozhitel: "Мария Иванова",
    ...promeni,
  };
  return {
    versia: 1,
    sadarzhanie: s,
    podpisVazlozhitel: PNG,
    podpisIzpalnitel: PNG,
    sazdadenNa: "2026-12-07T12:32:15.000Z",
    odit: {
      hash: sha256Hex(kanonichenTekst(s)),
      ustroistvo: "Chrome 131 · Android 14",
      vazlozhitel: { vreme: "2026-12-07T12:31:58.000Z", nachin: "ekran" },
      izpalnitel: { vreme: "2026-12-07T12:32:15.000Z", avtomatichen: true },
    },
  };
}

const zayavka = (tyalo: unknown) =>
  new Request("http://localhost/api/demo/protokol/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tyalo) });

const zapisi = () => (h.fake.store.contact_activities ?? []) as Array<Record<string, unknown>>;

beforeEach(() => {
  resetFakeIds();
  h.fake = createFakeSupabase({ contact_activities: [] });
  h.pisma = [];
  h.resendGreshka = null;
});

describe("POST /api/demo/protokol/email", () => {
  it("праща до адреса от белия списък: PDF + знак, копие и отговор до собственика, запис в картона", async () => {
    const r = await POST(zayavka({ zapis: zapis(), do: "firma" }));
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j).toMatchObject({ ok: true, do: "Тихомир · tisoftnet@abv.bg", kopie: true });
    expect(h.pisma).toHaveLength(1);
    const p = h.pisma[0];
    expect(p.to).toBe("tisoftnet@abv.bg");
    expect(p.bcc).toBe("sobstvenik@example.com");
    expect(p.replyTo).toBe("sobstvenik@example.com");
    expect(p.from).toBe("ТИСОФТ НЕТ · Протоколи <sistema@example.com>");
    expect(p.subject).toBe("Протокол № 0001 · Административна сграда (пример) · 07.12.2026 (демо)");
    const prikacheni = p.attachments as Array<Record<string, unknown>>;
    expect(prikacheni.map((a) => a.filename)).toEqual(["Protokol-0001-Administrativna-sgrada-primer.pdf", "znak.png"]);
    expect(prikacheni[1].contentId).toBe("znak");
    expect(zapisi()).toHaveLength(1);
    expect(zapisi()[0]).toMatchObject({
      contact_id: KONTAKT,
      activity_type: "email_sent",
      title: "📧 Демо протоколът № 0001 пратен на tisoftnet@abv.bg",
      metadata: expect.objectContaining({ demo: "protokol", nomer: "0001", obekt: "Административна сграда (пример)", do: "tisoftnet@abv.bg" }),
    });
  });

  it("пробата до собственика: без скрито копие до самия него, „(проба)“ в заглавието", async () => {
    const r = await POST(zayavka({ zapis: zapis(), do: "proba" }));
    expect((await r.json()).kopie).toBe(false);
    expect(h.pisma[0].to).toBe("sobstvenik@example.com");
    expect(h.pisma[0].bcc).toBeUndefined();
    expect(zapisi()[0].title).toBe("📧 Демо протоколът № 0001 пратен на sobstvenik@example.com (проба)");
  });

  it("свободен адрес и общото демо → отказ, нищо не тръгва", async () => {
    expect((await POST(zayavka({ zapis: zapis(), do: "nyakoi@example.com" }))).status).toBe(400);
    expect((await POST(zayavka({ zapis: zapis("obshto"), do: "firma" }))).status).toBe(404);
    expect(h.pisma).toHaveLength(0);
    expect(zapisi()).toHaveLength(0);
  });

  it("същата проверка като PDF-а: пипнат протокол след подписа → 409", async () => {
    const z = zapis();
    z.sadarzhanie.zabelezhki = "подменено";
    expect((await POST(zayavka({ zapis: z, do: "firma" }))).status).toBe(409);
    expect(h.pisma).toHaveLength(0);
  });

  it("второ натискане за същия протокол и адрес не праща пак", async () => {
    await POST(zayavka({ zapis: zapis(), do: "firma" }));
    const r = await POST(zayavka({ zapis: zapis(), do: "firma" }));
    expect((await r.json()).povtorno).toBe(true);
    expect(h.pisma).toHaveLength(1);
  });

  it("таван: 10 на час и 30 на ден за фирма, по записите в CRM-а", async () => {
    const sega = Date.now();
    const red = (minuti: number, i: number) => ({
      id: `a${minuti}-${i}`,
      contact_id: KONTAKT,
      activity_type: "email_sent",
      occurred_at: new Date(sega - minuti * 60_000).toISOString(),
      metadata: { demo: "protokol", hash: `h${i}`, do: "x@example.com" },
    });
    h.fake = createFakeSupabase({ contact_activities: Array.from({ length: 10 }, (_, i) => red(20, i)) });
    expect((await POST(zayavka({ zapis: zapis(), do: "proba" }))).status).toBe(429);
    h.fake = createFakeSupabase({ contact_activities: Array.from({ length: 30 }, (_, i) => red(120, i)) });
    expect((await POST(zayavka({ zapis: zapis(), do: "proba" }))).status).toBe(429);
    h.fake = createFakeSupabase({ contact_activities: Array.from({ length: 9 }, (_, i) => red(20, i)) });
    expect((await POST(zayavka({ zapis: zapis(), do: "proba" }))).status).toBe(200);
    expect(h.pisma).toHaveLength(1);
  });

  it("Resend отказа → ясна грешка и няма запис в картона", async () => {
    h.resendGreshka = "boom";
    const r = await POST(zayavka({ zapis: zapis(), do: "firma" }));
    expect(r.status).toBe(502);
    expect((await r.json()).greshka).toMatch(/не тръгна/);
    expect(zapisi()).toHaveLength(0);
  });
});

describe("писмото", () => {
  it("на български, с фирмата и без наши адреси", () => {
    const p = izgradiPismo(zapis(), FIRMI.tisoft);
    expect(p.tema).toBe("Протокол № 0001 · Административна сграда (пример) · 07.12.2026 (демо)");
    expect(p.tekst).toContain("Изпращаме Ви подписания протокол от абонаментното обслужване на Административна сграда (пример) от 07.12.2026 г.");
    expect(p.tekst).toContain("Системата работи нормално.");
    expect(p.tekst).toContain("Следващо обслужване: януари 2027.");
    expect(p.tekst).toContain("„ТИСОФТ НЕТ“ ООД · Силистра · 086 822 127");
    expect(p.html).toContain("cid:znak");
    expect(p.html).toContain("Писмо от демото на системата за протоколи.");
    expect(`${p.html}${p.tekst}`).not.toMatch(/promarketing|petevai|Ивайло/i);
  });
});
