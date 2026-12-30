// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/* Малка база в паметта: проверява какво излиза към екрана на надредения и какво се записва. */
type R = Record<string, unknown>;
const h = vi.hoisted(() => ({ b: {} as Record<string, R[]>, padna: "" as string, tg: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("./saobshtenia", () => ({ tgIskaChovek: h.tg, tgBelezhka: vi.fn() }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from(t: string) {
      const f: ((r: R) => boolean)[] = [];
      let op: "chete" | "nov" | "smyana" = "chete";
      let danni: R = {};
      const izpalni = () => {
        if (h.padna === t) return { data: null, error: { message: "падна" }, count: null };
        const vs = (h.b[t] ??= []);
        if (op === "nov") {
          const r = { id: `nov-${vs.length}`, created_at: "2026-12-30T10:00:00Z", ...danni };
          vs.push(r);
          return { data: [r], error: null, count: 1 };
        }
        const r = vs.filter((x) => f.every((g) => g(x)));
        if (op === "smyana") r.forEach((x) => Object.assign(x, danni));
        return { data: r.map((x) => ({ ...x })), error: null, count: r.length };
      };
      const q: R = {
        eq: (k: string, v: unknown) => (f.push((r) => (k.includes("->") ? true : r[k] === v)), q),
        neq: (k: string, v: unknown) => (f.push((r) => r[k] !== v), q),
        is: (k: string, v: unknown) => (f.push((r) => (r[k] ?? null) === v), q),
        in: (k: string, v: unknown[]) => (f.push((r) => v.includes(r[k])), q),
        gte: (k: string, v: string) => (f.push((r) => String(r[k]) >= v), q),
        or: (s: string) => (f.push((r) => s.split(",").some((c) => { const [k, , v] = c.split("."); return r[k] === v; })), q),
        select: () => q, order: () => q, range: () => q, limit: () => q,
        insert: (d: R) => ((op = "nov"), (danni = d), q),
        update: (d: R) => ((op = "smyana"), (danni = d), q),
        maybeSingle: async () => { const x = izpalni(); return { ...x, data: x.data?.[0] ?? null }; },
        single: async () => { const x = izpalni(); return { ...x, data: x.data?.[0] ?? null }; },
        then: (ok: (v: unknown) => unknown, ne: (e: unknown) => unknown) => Promise.resolve(izpalni()).then(ok, ne),
      };
      return q;
    },
  }),
}));

const { dobaviVEkip, moyatEkip, reshiPokana, smeniNadreden, vleziVEkip } = await import("./ekip");
const { zarediPregled } = await import("./pregled");
type Afiliat = import("./baza").Afiliat;

const prof = (id: string, tel: string, o: R = {}) => ({ id, full_name: `Име ${id}`, city: "Русе", phone: `+359${tel}`, phone_key: tel, enabled: true, test: false, nadreden_id: null, nadreden_ot: null, procent_ekip: null, last_seen_at: null, ...o });
const OT = "2026-12-10T10:00:00Z";
const nameri = (id: string) => h.b.afiliati.find((a) => a.id === id)!;
const az = () => nameri("a") as unknown as Afiliat;

beforeEach(() => {
  h.padna = "";
  h.tg.mockReset();
  h.b = {
    afiliati: [prof("a", "888000001", { procent_ekip: 0.05 }), prof("b", "888000002", { nadreden_id: "a", nadreden_ot: OT }), prof("g", "888000003")],
    afiliat_linkove: [{ id: "l", afiliat_id: "a", kod: "abc2345", cel: "/afiliat/registracia", etiket: "Покана за екипа ми", clicks: 0 }],
    afiliat_klienti: [{ id: "k", afiliat_id: "b", contact_id: "c", kak: "forma", person: "Таен Клиент", company: "Тайна ООД", phone: "+359877111222", sastoyanie: "priet", zakrila_do: null, baza_eur: 2000, procent: null, created_at: "2026-12-12T10:00:00Z" }],
    contacts: [{ id: "c", phone: "+359877111222", email: null, stage: "won", followup_status: null, deal_value_eur: null }],
    bookings: [{ status: "completed", scheduled_at: "2026-12-15T10:00:00Z", attendee_phone: "+359877111222", attendee_email: null }],
    afiliat_pokani: [],
  };
});

describe("екранът на надредения", () => {
  it("бройките и парите идват, клиентите на екипа не излизат", async () => {
    const m = await zarediPregled("a");
    expect([...m.keys()]).toEqual(["a"]);
    expect(m.get("a")).toMatchObject({ klienti: [], ekip: [{ id: "b", klienti: 1, sreshti: 1, sdelki: 1 }], smetka: { otEkipa: 100, zaIzplashtane: 100 } });
    const d = await moyatEkip(az());
    expect(d).toMatchObject({ kod: "abc2345", procent: 0.05, otEkipa: 100, hora: [{ ime: "Име b", klienti: 1 }] });
    expect(JSON.stringify([m.get("a"), d])).not.toMatch(/Таен|Тайна|877111222|888000002/);
  });
  it("комисионната на подчинения не намалява", async () => {
    expect((await zarediPregled("b")).get("b")?.smetka).toMatchObject({ nachisleno: 200, otEkipa: 0 });
    const vs = await zarediPregled(null);
    expect(vs.get("a")?.smetka.otEkipa).toBe(100);
    expect(vs.get("b")?.klienti).toHaveLength(1);
  });
  it("без зададен процент сумата е нула", async () => {
    nameri("a").procent_ekip = null;
    expect((await zarediPregled("a")).get("a")?.smetka).toMatchObject({ otEkipa: 0, nachisleno: 0 });
  });
});

describe("регистрацията", () => {
  const nov = { id: "n", phone_key: "888000009" };
  beforeEach(() => void h.b.afiliati.push(prof("n", "888000009")));
  it("с линка за покана", async () => {
    expect((await vleziVEkip(nov, "abc2345"))?.full_name).toBe("Име a");
    expect(nameri("n").nadreden_id).toBe("a");
    expect(nameri("n").nadreden_ot).toBeTruthy();
  });
  it("без линк, по вписания телефон; поканата е изпълнена, чуждата отпада", async () => {
    h.b.afiliat_pokani = [
      { id: "1", afiliat_id: "g", phone_key: "888000009", sastoyanie: "chaka" },
      { id: "2", afiliat_id: "a", phone_key: "888000009", sastoyanie: "chaka" },
    ];
    await vleziVEkip(nov, null);
    expect(nameri("n").nadreden_id).toBe("g");
    expect(h.b.afiliat_pokani.map((p) => [p.sastoyanie, p.profil_id])).toEqual([["v_ekipa", "n"], ["otkazana", "n"]]);
  });
  it("обикновен личен линк не е покана", async () => {
    h.b.afiliat_linkove[0].cel = "/";
    expect(await vleziVEkip(nov, "abc2345")).toBeNull();
    expect(nameri("n").nadreden_id).toBeNull();
  });
  it("паднала база не чупи регистрацията", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    h.padna = "afiliati";
    await expect(vleziVEkip(nov, "abc2345")).resolves.toBeNull();
  });
});

describe("„Добави човек“ и решението на Ивайло", () => {
  const ch = (key: string) => ({ ime: "Петър Димитров", phone: `+359${key}`, key });
  it("нов телефон чака; второ натискане не прави втори ред", async () => {
    expect(await dobaviVEkip(az(), ch("888000009"))).toMatchObject({ ok: true, vid: "chaka" });
    await dobaviVEkip(az(), ch("888000009"));
    expect(h.b.afiliat_pokani).toHaveLength(1);
    expect(h.tg).not.toHaveBeenCalled();
  });
  it("има профил: чака Ивайло, известието е едно, „Сложи под“ го мести", async () => {
    expect(await dobaviVEkip(az(), ch("888000003"))).toMatchObject({ ok: true, vid: "ima_profil" });
    await dobaviVEkip(az(), ch("888000003"));
    expect(h.tg).toHaveBeenCalledTimes(1);
    expect(nameri("g").nadreden_id).toBeNull();
    expect(await reshiPokana(String(h.b.afiliat_pokani[0].id), true)).toBeNull();
    expect(nameri("g").nadreden_id).toBe("a");
    expect(h.b.afiliat_pokani[0].sastoyanie).toBe("v_ekipa");
  });
  it("отказаното не се отваря пак", async () => {
    await dobaviVEkip(az(), ch("888000003"));
    await reshiPokana(String(h.b.afiliat_pokani[0].id), false);
    expect(await dobaviVEkip(az(), ch("888000003"))).toMatchObject({ ok: false });
    expect(h.tg).toHaveBeenCalledTimes(1);
  });
  it("20 покани на ден", async () => {
    h.b.afiliat_pokani = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, afiliat_id: "a", phone_key: `87700000${i}`, sastoyanie: "chaka", created_at: "2026-12-30T09:00:00Z" }));
    expect(await dobaviVEkip(az(), ch("888000009"), new Date("2026-12-30T12:00:00Z"))).toMatchObject({ ok: false, greshka: expect.stringContaining("20") });
  });
  it("админът: кръг не става, същият избор не мести датата, махането я чисти", async () => {
    expect(await smeniNadreden("a", "b")).toMatch(/кръг/);
    expect(await smeniNadreden("b", "a")).toBeNull();
    expect(nameri("b").nadreden_ot).toBe(OT);
    expect(await smeniNadreden("b", null)).toBeNull();
    expect(nameri("b")).toMatchObject({ nadreden_id: null, nadreden_ot: null });
  });
});
