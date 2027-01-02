// @vitest-environment node
/* Входът за заявките от въпросника на кампанията: какво се записва, кого намира, какво тръгва
   след отговора. Базата е подменена с малък записвач на заявките. */
import { beforeEach, describe, expect, it, vi } from "vitest";

type Zayavka = { tablica: string; vid: "select" | "insert" | "update"; red?: Record<string, unknown>; filtri: Array<[string, string, unknown]>; broene: boolean };
type Otgovor = { data?: unknown; error?: { message: string } | null; count?: number };

const h = vi.hoisted(() => ({
  zayavki: [] as Zayavka[],
  baza: (() => ({ data: null, error: null })) as (z: Zayavka) => Otgovor,
  sled: [] as Array<() => Promise<void>>,
  route: vi.fn<(id: string, o?: { split?: boolean }) => Promise<null>>(async () => null),
  notify: vi.fn<(l: Record<string, unknown>) => Promise<void>>(async () => {}),
  give: vi.fn<(v: Record<string, unknown>) => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  claim: vi.fn<(id: string, o: unknown) => Promise<{ why: string } | null>>(async () => null),
  telegram: vi.fn<(t: string, o: unknown) => Promise<boolean>>(async () => true),
}));

vi.mock("next/server", async (o) => ({ ...(await o<typeof import("next/server")>()), after: (f: () => Promise<void>) => void h.sled.push(f) }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from(tablica: string) {
      const z: Zayavka = { tablica, vid: "select", filtri: [], broene: false };
      const q: Record<string, unknown> = {};
      const filtar = (ime: string) => (kol: string, st: unknown) => (z.filtri.push([ime, kol, st]), q);
      Object.assign(q, {
        select: (_k: string, o?: { count?: string }) => ((z.broene = !!o?.count), q),
        insert: (red: Record<string, unknown>) => ((z.vid = "insert"), (z.red = red), q),
        update: (red: Record<string, unknown>) => ((z.vid = "update"), (z.red = red), q),
        eq: filtar("eq"),
        in: filtar("in"),
        gte: filtar("gte"),
        order: () => q,
        limit: () => q,
        single: () => q,
        then: (ok: (v: Otgovor) => unknown, ne?: (e: unknown) => unknown) => {
          h.zayavki.push(z);
          return Promise.resolve(h.baza(z)).then(ok, ne);
        },
      });
      return q;
    },
  }),
}));
vi.mock("@/lib/contacts/repository", () => ({ phoneVariants: (t: string) => [t, t.replace("+359", "0")] }));
vi.mock("@/lib/team/routing", () => ({ routeNewLead: h.route }));
vi.mock("@/lib/team/notify", () => ({ notifyTeamNewLead: h.notify }));
vi.mock("@/lib/team/assign", () => ({ giveToTeam: h.give }));
vi.mock("@/lib/team/ivailo", () => ({ ivailoClaimFor: h.claim }));
vi.mock("@/lib/notifications/telegram", () => ({ sendTelegram: h.telegram }));

const { POST, OPTIONS } = await import("./route");

const ADRES = "https://promarketing.pw/api/kampania/liid";
const PALNA = {
  ime: "Иван Петров",
  telefon: "0888 123 456",
  imeil: "ivan@firma.bg",
  firma: "firma.bg",
  otgovori: { task: "Оферти", team: "4–10 души" },
  ot: "vsl",
  stranica: "automation.ivailopetev.com/",
  utm_campaign: "VSL Cold",
  utm_content: "Видео 1",
};
let ipBroyach = 0;
function zayavka(telo: unknown, glavi: Record<string, string> = {}) {
  ipBroyach++;
  return new Request(ADRES, {
    method: "POST",
    body: typeof telo === "string" ? telo : JSON.stringify(telo),
    headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (iPhone)", "x-forwarded-for": `10.0.${Math.floor(ipBroyach / 250)}.${ipBroyach % 250}`, ...glavi },
  });
}
const sledOtgovora = async () => {
  for (const f of h.sled.splice(0)) await f();
};
const samo = (tablica: string, vid: Zayavka["vid"]) => h.zayavki.filter((z) => z.tablica === tablica && z.vid === vid);

/** Нов човек: търсенията не намират нищо, записите минават. */
function praznaBaza(): (z: Zayavka) => Otgovor {
  return (z) => {
    if (z.tablica === "contacts" && z.vid === "select") return { data: [], error: null };
    if (z.tablica === "contacts" && z.vid === "insert") return { data: { id: "nov-1" }, error: null };
    if (z.tablica === "contact_activities" && z.vid === "select") return z.broene ? { count: 0 } : { data: [] };
    return { data: null, error: null };
  };
}
/** Познат човек: намира се по телефона. */
function sPoznat(chovek: Record<string, unknown>, opiti = 0, skoroshna = false): (z: Zayavka) => Otgovor {
  return (z) => {
    if (z.tablica === "contacts" && z.vid === "select") return { data: z.filtri.some(([f, k]) => f === "in" && k === "phone") ? [chovek] : [], error: null };
    if (z.tablica === "contact_activities" && z.vid === "select") return z.broene ? { count: opiti } : { data: skoroshna ? [{ id: "a-1" }] : [] };
    return { data: null, error: null };
  };
}

beforeEach(() => {
  h.zayavki.length = 0;
  h.sled.length = 0;
  h.baza = praznaBaza();
  for (const f of [h.route, h.notify, h.give, h.claim, h.telegram]) f.mockClear();
  h.claim.mockResolvedValue(null);
  h.give.mockResolvedValue({ ok: true });
});

describe("/api/kampania/liid: достъпът от чужда страница", () => {
  it("OPTIONS пуска POST с JSON от всеки сайт", () => {
    const r = OPTIONS();
    expect(r.status).toBe(204);
    expect(r.headers.get("access-control-allow-origin")).toBe("*");
    expect(r.headers.get("access-control-allow-methods")).toBe("POST, OPTIONS");
    expect(r.headers.get("access-control-allow-headers")).toBe("Content-Type");
  });
  it("всеки отговор носи CORS заглавката, и грешката", async () => {
    const dobar = await POST(zayavka(PALNA));
    expect(dobar.headers.get("access-control-allow-origin")).toBe("*");
    const losh = await POST(zayavka({ ime: "Иван" }));
    expect(losh.status).toBe(400);
    expect(losh.headers.get("access-control-allow-origin")).toBe("*");
    expect(await losh.json()).toEqual({ ok: false, error: "Телефонът не изглежда верен." });
  });
});

describe("/api/kampania/liid: какво не стига до базата", () => {
  it("развален JSON, прекалено голямо тяло, липсващо име", async () => {
    for (const telo of ["{не е json", JSON.stringify({ ...PALNA, firma: "ф".repeat(25_000) }), { telefon: "0888123456" }]) {
      const r = await POST(zayavka(telo));
      expect(r.status).toBe(400);
    }
    expect(h.zayavki).toEqual([]);
    expect(h.sled).toEqual([]);
  });
  it("пробната заявка минава проверките и не записва нищо", async () => {
    const r = await POST(zayavka({ ...PALNA, test: true }));
    expect(await r.json()).toEqual({ ok: true, test: true });
    expect(h.zayavki).toEqual([]);
    expect(h.sled).toEqual([]);
  });
  it("попълнено скрито поле или робот: „ок“ и нищо повече", async () => {
    expect(await (await POST(zayavka({ ...PALNA, website: "http://spam.example" }))).json()).toEqual({ ok: true });
    expect(await (await POST(zayavka(PALNA, { "user-agent": "Googlebot/2.1" }))).json()).toEqual({ ok: true });
    expect(h.zayavki).toEqual([]);
    expect(h.sled).toEqual([]);
  });
  it("тридесет и първата заявка от един адрес за 10 минути се отказва", async () => {
    const glavi = { "x-forwarded-for": "203.0.113.77" };
    for (let i = 0; i < 30; i++) expect((await POST(zayavka({ ...PALNA, test: true }, glavi))).status).toBe(200);
    const r = await POST(zayavka({ ...PALNA, test: true }, glavi));
    expect(r.status).toBe(429);
    expect(r.headers.get("access-control-allow-origin")).toBe("*");
  });
  it("базата не отговаря на търсенето → грешка, без втори картон", async () => {
    h.baza = () => ({ data: null, error: { message: "timeout" } });
    const r = await POST(zayavka(PALNA));
    expect(r.status).toBe(500);
    expect(samo("contacts", "insert")).toEqual([]);
    expect(h.sled).toEqual([]);
  });
  it("търсенето по имейл пада → грешка, без втори картон", async () => {
    const osnova = praznaBaza();
    h.baza = (z) => (z.tablica === "contacts" && z.vid === "select" && z.filtri.some(([f, k]) => f === "eq" && k === "email") ? { data: null, error: { message: "timeout" } } : osnova(z));
    const r = await POST(zayavka(PALNA));
    expect(r.status).toBe(500);
    expect(samo("contacts", "insert")).toEqual([]);
    expect(samo("contact_activities", "insert")).toEqual([]);
    expect(h.sled).toEqual([]);
  });
});

describe("/api/kampania/liid: нов човек", () => {
  it("картон с източник „kampania“, активност с отговорите, после сетърът, писмото и Telegram", async () => {
    const r = await POST(zayavka(PALNA));
    expect(await r.json()).toEqual({ ok: true });

    const [kartoni] = samo("contacts", "insert");
    expect(kartoni.red).toEqual({ full_name: "Иван Петров", phone: "+359888123456", company: "firma.bg", stage: "lead", source: "kampania", notes: "Въпросникът на кампанията", email: "ivan@firma.bg" });
    expect(samo("contacts", "insert")).toHaveLength(1);

    const [akt] = samo("contact_activities", "insert");
    expect(akt.red).toMatchObject({ contact_id: "nov-1", activity_type: "website_form", title: "📝 Въпросникът на кампанията · заявка за разговор", created_by: "website" });
    expect(String(akt.red!.body)).toContain("• Колко души има в екипа\n  4–10 души");
    expect(akt.red!.metadata).toMatchObject({
      form_id: "kampania-vaprosnik",
      kanal: "kampania",
      page: "automation.ivailopetev.com/",
      message: "Въпросникът на кампанията · vsl · automation.ivailopetev.com/",
      phone: "+359888123456",
      company: "firma.bg",
      otgovori: { task: "Оферти", team: "4–10 души" },
      kampania: { ot: "vsl", utm: { utm_campaign: "VSL Cold", utm_content: "Видео 1" }, fbclid: false, stranica: "automation.ivailopetev.com/" },
      utm_campaign: "VSL Cold",
      utm_source: null,
    });

    // Преди отговора нищо странично не е тръгнало.
    expect(h.route).not.toHaveBeenCalled();
    await sledOtgovora();
    expect(h.route).toHaveBeenCalledWith("nov-1", { split: false });
    expect(h.give).not.toHaveBeenCalled();
    expect(h.notify).toHaveBeenCalledTimes(1);
    expect(h.notify.mock.calls[0][0]).toMatchObject({
      contactId: "nov-1",
      fullName: "Иван Петров",
      phone: "+359888123456",
      email: "ivan@firma.bg",
      sourceLabel: "Въпросникът на кампанията · vsl",
      campaignName: "VSL Cold",
      adName: "Видео 1",
      produkt: "ai_avtomatizacii",
    });
    expect(h.telegram).toHaveBeenCalledTimes(1);
    expect(h.telegram.mock.calls[0][0]).toBe("<b>📞 Нов лийд от кампанията: Иван Петров · +359888123456 · vsl</b>");
    expect(h.telegram.mock.calls[0][1]).toMatchObject({ buttons: [{ text: "Отвори картона", url: "https://promarketing.pw/admin/clients/nov-1" }] });
  });
  it("имейлът вече е на друг картон → новият се прави без него", async () => {
    let opit = 0;
    const osnova = praznaBaza();
    h.baza = (z) => (z.tablica === "contacts" && z.vid === "insert" ? (++opit === 1 ? { data: null, error: { message: "duplicate key" } } : { data: { id: "nov-2" }, error: null }) : osnova(z));
    const r = await POST(zayavka(PALNA));
    expect(await r.json()).toEqual({ ok: true });
    const kartoni = samo("contacts", "insert");
    expect(kartoni).toHaveLength(2);
    expect(kartoni[1].red).not.toHaveProperty("email");
    expect(samo("contact_activities", "insert")[0].red).toMatchObject({ contact_id: "nov-2" });
  });
  it("двоен клик: другата заявка е направила картона току-що → намира се при второто търсене, втори не се прави", async () => {
    const drugiyat = { id: "nov-0", full_name: "Иван Петров", email: "ivan@firma.bg", phone: "+359888123456", company: "firma.bg", stage: "lead", owner_id: null, created_at: "2027-01-02T13:00:00Z" };
    let vmaknato = false;
    const osnova = praznaBaza();
    h.baza = (z) => {
      if (z.tablica === "contacts" && z.vid === "insert") return (vmaknato = true), { data: null, error: { message: "duplicate key value violates unique constraint" } };
      if (z.tablica === "contacts" && z.vid === "select" && vmaknato) return { data: z.filtri.some(([f, k]) => f === "in" && k === "phone") ? [drugiyat] : [], error: null };
      return osnova(z);
    };
    const r = await POST(zayavka(PALNA));
    expect(await r.json()).toEqual({ ok: true });
    expect(samo("contacts", "insert")).toHaveLength(1);
    expect(samo("contact_activities", "insert")[0].red).toMatchObject({ contact_id: "nov-0" });
    await sledOtgovora();
    expect(h.route).toHaveBeenCalledWith("nov-0", { split: false });
  });
  it("вмъкването пада и второто търсене също → грешка, без картон без имейл", async () => {
    let vmaknato = false;
    const osnova = praznaBaza();
    h.baza = (z) => {
      if (z.tablica === "contacts" && z.vid === "insert") return (vmaknato = true), { data: null, error: { message: "duplicate key" } };
      if (z.tablica === "contacts" && z.vid === "select" && vmaknato) return { data: null, error: { message: "timeout" } };
      return osnova(z);
    };
    const r = await POST(zayavka(PALNA));
    expect(r.status).toBe(500);
    expect(samo("contacts", "insert")).toHaveLength(1);
    expect(samo("contact_activities", "insert")).toEqual([]);
  });
  it("картонът не се записва → грешка и никакви известия", async () => {
    const osnova = praznaBaza();
    h.baza = (z) => (z.tablica === "contacts" && z.vid === "insert" ? { data: null, error: { message: "няма връзка" } } : osnova(z));
    const r = await POST(zayavka({ ...PALNA, imeil: "" }));
    expect(r.status).toBe(500);
    expect(samo("contacts", "insert")).toHaveLength(1);
    expect(samo("contact_activities", "insert")).toEqual([]);
    expect(h.sled).toEqual([]);
  });
});

describe("/api/kampania/liid: познат човек", () => {
  const stariyat = { id: "star-1", full_name: "Иван П.", email: null, phone: "+359888123456", company: null, stage: "lead", owner_id: null, created_at: "2026-12-01T10:00:00Z" };

  it("нов картон не се прави; допълват се само празните полета; остава при своя сетър", async () => {
    h.baza = sPoznat(stariyat);
    const r = await POST(zayavka(PALNA));
    expect(await r.json()).toEqual({ ok: true });
    expect(samo("contacts", "insert")).toEqual([]);
    expect(samo("contacts", "update")[0].red).toEqual({ email: "ivan@firma.bg", company: "firma.bg" });
    expect(samo("contact_activities", "insert")[0].red).toMatchObject({ contact_id: "star-1", activity_type: "website_form" });
    await sledOtgovora();
    expect(h.route).toHaveBeenCalledWith("star-1", { split: false });
    expect(h.notify).toHaveBeenCalledTimes(1);
  });
  it("същият въпросник до 10 минути не се записва втори път", async () => {
    h.baza = sPoznat({ ...stariyat, email: "ivan@firma.bg", company: "firma.bg" }, 0, true);
    const r = await POST(zayavka(PALNA));
    expect(await r.json()).toEqual({ ok: true, already: true });
    expect(samo("contact_activities", "insert")).toEqual([]);
    expect(samo("contacts", "update")).toEqual([]);
    expect(h.sled).toEqual([]);
  });
  it("клиент: активността се записва, екипът не получава нов лийд", async () => {
    h.baza = sPoznat({ ...stariyat, stage: "won", owner_id: "ivo" });
    await POST(zayavka(PALNA));
    expect(samo("contact_activities", "insert")).toHaveLength(1);
    await sledOtgovora();
    expect(h.route).not.toHaveBeenCalled();
    expect(h.give).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
    expect(h.telegram).toHaveBeenCalledTimes(1);
  });
  it("звънян лийд, който пак оставя данни, се връща най-горе в „Нови“ с причината", async () => {
    h.baza = sPoznat({ ...stariyat, created_at: "2026-11-01T10:00:00Z" }, 3);
    await POST(zayavka(PALNA));
    await sledOtgovora();
    expect(h.give).toHaveBeenCalledTimes(1);
    expect(h.give.mock.calls[0][0]).toMatchObject({
      contactId: "star-1",
      kind: "relead",
      createdBy: "website",
      reason: "🔁 Пак остави данни · Въпросникът на кампанията (vsl) — звънни като на нов лийд.",
      extra: { form_id: "kampania-vaprosnik" },
    });
    const pismo = h.notify.mock.calls[0][0] as { extra: Array<{ label: string; value: string | null }> };
    expect(pismo.extra.find((e) => e.label === "Картонът")?.value).toContain("пак остави данни");
  });
  it("лийд на Ивайло не се дава на екипа", async () => {
    h.baza = sPoznat({ ...stariyat, created_at: "2026-11-01T10:00:00Z" }, 3);
    h.claim.mockResolvedValue({ why: "ivailo" });
    await POST(zayavka(PALNA));
    await sledOtgovora();
    expect(h.give).not.toHaveBeenCalled();
  });
});
