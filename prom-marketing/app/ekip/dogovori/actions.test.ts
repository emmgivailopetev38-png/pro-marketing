// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denSofia } from "@/lib/dogovori/dati-rules";
import { falshivaBaza } from "@/lib/dogovori/falshiva-baza";
import { obrazec } from "@/lib/dogovori/obrazci";
import { primerDanni } from "@/lib/dogovori/obrazci/primer";
import type { TeamActor } from "@/lib/team/session";

const h = vi.hoisted(() => ({
  baza: null as unknown as ReturnType<typeof import("@/lib/dogovori/falshiva-baza").falshivaBaza>,
  actor: null as unknown,
  chlenove: [] as unknown[],
  osvezheno: 0,
  sled: [] as (() => unknown)[],
  pisma: [] as string[],
}));
vi.mock("next/cache", () => ({ revalidatePath: () => void h.osvezheno++ }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7", "user-agent": "Mozilla/5.0 (iPhone)" }) }));
vi.mock("next/server", async (o) => ({ ...(await o<object>()), after: (f: () => unknown) => void h.sled.push(f) }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.baza.klient }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: async (p: { text: string }) => (h.pisma.push(p.text), { id: "e", error: null }) }));
vi.mock("@/lib/crm/repository", () => ({ recordActivity: async () => ({ error: null }), recordAutomationEvent: async () => ({ id: "ev", created: true }), upsertDocument: async () => ({ id: "x", error: null }) }));
vi.mock("@/lib/crm/storage", () => ({ CRM_DOCS_BUCKET: "crm", uploadDocumentBlob: async () => ({ error: null }) }));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: async () => {} }));
vi.mock("@/lib/team/notify", () => ({ notifyMessage: async () => {}, ownerEmail: () => "nie@example.com" }));
vi.mock("@/lib/team/messages", () => ({ postMessage: async () => ({ id: "m", error: null }), partnerContactScope: async () => null }));
vi.mock("@/lib/team/repository", () => ({ listActiveMembers: async () => h.chlenove, listMembers: async () => h.chlenove }));
vi.mock("@/lib/team/za-ekipa", () => ({ izklyucheniyaNaEkipa: async () => new Set() }));
vi.mock("@/lib/team/session", () => ({ getTeamActor: async () => h.actor }));

const a = await import("./actions");
const harti = await import("./[id]/harti/route");
const klient = await import("@/app/dogovor/[token]/actions");
const { sastoyanieOdobrenie } = await import("@/lib/dogovori/odobrenie");

const chlen = (id: string, role = "sales", oshte: object = {}) => ({ id, full_name: "Петър Примеров", role, slug: id, email: `${id}@example.com`, permissions: {}, active: true, org: null, ...oshte });
const SHEF = { kind: "owner", name: "Ивайло", slug: null, member: null } as unknown as TeamActor;
const kato = (id: string, role = "sales", oshte: object = {}) => ({ kind: "member", name: "Петър Примеров", slug: id, member: chlen(id, role, oshte) });
const PROVERKA = { registar: { data: denSofia(), nachin: "podelno" as const }, adres: { data: denSofia(), kanal: "Viber" as const } };
const SITE = "https://promarketing.pw";
const pratiHarti = (id: string, o: { origin?: string; skan?: string | null; data?: string } = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ data: o.data ?? denSofia(), podpisal_klient: "Иван Петров Примеров", podpisal_nie: "Петър Примеров" })) f.set(k, v);
  if (o.skan !== null) f.set("skan", new File([o.skan ?? "%PDF-1.4 x"], "s.pdf", { type: "application/pdf" }));
  return harti.POST(new Request(`${SITE}/ekip/dogovori/${id}/harti`, { method: "POST", body: f, headers: { origin: o.origin ?? SITE } }), { params: Promise.resolve({ id }) });
};
const vhod = () => ({ vid: "ai_instalacia" as const, ...primerDanni(obrazec("ai_instalacia"), "targovec") });
const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
};
const red = (id: string) => h.baza.t.dogovori.find((x) => x.id === id)!;

beforeEach(() => {
  h.baza = falshivaBaza();
  h.chlenove = [chlen("p1")];
  h.actor = kato("p1");
  h.osvezheno = 0;
  h.sled.length = 0;
  vi.stubEnv("DOGOVOR_KOD_SECRET", "proba-".repeat(8));
  vi.spyOn(console, "error").mockImplementation(() => {});
});
const versia = (id: string) => String(red(id).updated_at);
const chernova = async () => ok(await a.zapaziChernovaAction(vhod())).id;
async function izpraten() {
  const id = await chernova();
  const predi = h.actor;
  h.actor = SHEF;
  ok(await a.odobriAction((await sastoyanieOdobrenie()).tekst));
  h.actor = predi;
  ok(await a.izpratiAction(id, undefined, PROVERKA, versia(id)));
  return id;
}

describe("действията на екипа", () => {
  it("изтекла сесия: ясен текст, нищо не се записва", async () => {
    const id = await chernova();
    const predi = JSON.stringify(h.baza.t);
    h.actor = null;
    for (const r of [
      await a.zapaziChernovaAction(vhod()),
      await a.izpratiAction(id, undefined, undefined, "x"),
      await a.udalzhiAction(id),
      await a.anuliraiAction(id),
      await a.zameniAction(id),
      await a.potvardiHartiAction(id, "2026-12-24"),
      await (await pratiHarti(id)).json(),
      await a.odobriAction("x"),
      await a.tarsiKartoniAction("Иван"),
    ])
      expect(r).toMatchObject({ ok: false, greshka: expect.stringContaining("Влез отново") });
    expect(JSON.stringify(h.baza.t)).toBe(predi);
  });

  it("чужд договор не може да се пипне с нито едно действие", async () => {
    const id = await izpraten();
    h.actor = kato("p2");
    const predi = JSON.stringify(red(id));
    for (const r of [await a.zapaziChernovaAction(vhod(), id), await a.izpratiAction(id, undefined, undefined, "x"), await a.udalzhiAction(id), await a.anuliraiAction(id), await a.zameniAction(id), await (await pratiHarti(id)).json()])
      expect(r).toMatchObject({ ok: false, greshka: "Няма такъв договор." });
    expect(JSON.stringify(red(id))).toBe(predi);
  });

  it("мениджърът на фирмата вижда, но не пипа", async () => {
    const id = await izpraten();
    h.chlenove = [chlen("p1"), chlen("m1", "manager")];
    h.actor = kato("m1", "manager", { permissions: { modules: ["dogovori"] } });
    expect((await a.anuliraiAction(id)).ok).toBe(false);
    expect(red(id).status).toBe("izpraten");
  });

  it("одобрява само собственикът; без одобрение не се изпраща", async () => {
    const id = await chernova();
    expect(await a.izpratiAction(id, undefined, PROVERKA, versia(id))).toMatchObject({ ok: false, greshka: expect.stringContaining("одобрение") });
    expect(await a.odobriAction((await sastoyanieOdobrenie()).tekst)).toMatchObject({ ok: false, greshka: expect.stringContaining("само Ивайло") });
    expect(red(id).status).toBe("chernova");
  });

  it("невалиден вход не стига до базата, а паднала база дава текст, не грешка", async () => {
    expect((await a.anuliraiAction("1 or 1=1")).ok).toBe(false);
    expect((await a.zapaziChernovaAction({ ...vhod(), vid: "drug" as never })).ok).toBe(false);
    expect((await a.zapaziChernovaAction({ ...vhod(), contact_id: "x" })).ok).toBe(false);
    h.baza.padat.add("insert:dogovori");
    expect((await a.zapaziChernovaAction(vhod())).ok).toBe(false);
    expect(h.baza.t.dogovori).toHaveLength(0);
    expect(h.osvezheno).toBe(0);
  });

  it("сгрешеното поле се връща с ключа си", async () => {
    const v = vhod();
    v.poleta = { ...v.poleta, klient_eik: "123456789" };
    expect(await a.zapaziChernovaAction(v)).toMatchObject({ ok: false, poleta: { klient_eik: expect.any(String) } });
  });

  it("изпраща и записва откъде", async () => {
    const id = await izpraten();
    expect(red(id).status).toBe("izpraten");
    expect(h.baza.t.dogovor_sabitia.find((s) => s.vid === "izpraten")).toMatchObject({ ip: "203.0.113.7" });
  });
});

describe("сканът на хартията", () => {
  it("чужд сайт, липсващ скан и файл, който не е PDF или снимка, не минават", async () => {
    const id = await izpraten();
    expect((await pratiHarti(id, { origin: "https://evil.example" })).status).toBe(403);
    expect((await pratiHarti(id, { skan: null })).status).toBe(400);
    expect((await pratiHarti(id, { skan: "<html></html>" })).status).toBe(400);
    expect(red(id).status).toBe("izpraten");
  });
  it("с PDF се отбелязва и се вижда само от свой човек", async () => {
    const id = await izpraten();
    expect((await pratiHarti(id)).status).toBe(200);
    expect(red(id)).toMatchObject({ status: "podpisan_harti", harti_podpisal_klient: "Иван Петров Примеров" });
    h.actor = kato("p2");
    expect((await harti.GET(new Request(SITE), { params: Promise.resolve({ id }) })).status).toBe(404);
  });
});

describe("действията на клиента", () => {
  it("подписът не връща вътрешния номер и оставя PDF-а за след отговора; грешен код не подписва", async () => {
    const id = await izpraten();
    const d = red(id) as { token: string; tekst_sha256: string; tekst_gotov: { saglasia: { klyuch: string }[] } };
    const v = { token: d.token, tekst_sha256: d.tekst_sha256, ime: "Иван Петров Примеров", dlazhnost: "управител", saglasia: Object.fromEntries(d.tekst_gotov.saglasia.map((s) => [s.klyuch, true])) };
    ok(await klient.poiskaiKodAction(v));
    const kod = h.pisma.at(-1)!.match(/^\d{6}$/m)![0];
    expect((await klient.podpishiAction({ ...v, kod: kod === "000000" ? "000001" : "000000" })).ok).toBe(false);
    expect(red(id).status).not.toBe("podpisan");
    expect(h.sled).toHaveLength(0);
    expect(await klient.podpishiAction({ ...v, kod })).toEqual({ ok: true });
    expect(red(id).status).toBe("podpisan");
    expect(h.sled).toHaveLength(1);
  });
  it("„Има грешка в данните“ връща договора с причината", async () => {
    const id = await izpraten();
    ok(await klient.nePodpisvamAction({ token: String(red(id).token), prichina: "Адресът е стар" }));
    expect(red(id)).toMatchObject({ status: "otkazan", otkaz_prichina: "Адресът е стар" });
    expect((await klient.nePodpisvamAction({ token: "x", prichina: "" })).ok).toBe(false);
  });
});
