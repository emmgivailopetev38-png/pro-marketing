// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falshivaBaza } from "@/lib/dogovori/falshiva-baza";

/** Преградите в действията на /ekip (26.12.2026): оферти, картони, съобщения, проекти, задачи. */
const h = vi.hoisted(() => ({
  baza: null as unknown as ReturnType<typeof import("@/lib/dogovori/falshiva-baza").falshivaBaza>,
  actor: null as unknown,
  oferta: null as unknown,
  stroeni: 0,
  prateni: 0,
  uebinar: 0,
  aktivnosti: 0,
  obhvat: null as Set<string> | null,
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));
vi.mock("next/server", async (o) => ({ ...(await o<object>()), after: () => {} }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.baza.klient }));
vi.mock("@/lib/team/session", () => ({ getTeamActor: async () => h.actor, requireTeamActor: async () => h.actor }));
vi.mock("@/lib/team/za-ekipa", () => ({ kartonZaEkipa: async (_id: string, source: string | null) => source === "meta_lead" }));
vi.mock("@/lib/team/prati-na-uebinara", () => ({ pratiNaUebinaraSega: async () => (h.uebinar++, { ok: false, error: "проба" }) }));
vi.mock("@/lib/team/notify", async (o) => ({ ...(await o<object>()), notifyTaskAssigned: async () => {}, notifyMessage: async () => {} }));
vi.mock("@/lib/crm/repository", async (o) => ({ ...(await o<object>()), recordActivity: async () => (h.aktivnosti++, { error: null }) }));
vi.mock("@/lib/team/messages", async (o) => ({
  ...(await o<object>()),
  threadAllowed: async (_a: unknown, key: string) => h.obhvat === null || h.obhvat.has(key),
}));
vi.mock("@/lib/oferti/repository", () => ({
  getOffer: async (id: string) => (id === (h.oferta as { id: string } | null)?.id ? h.oferta : null),
  buildOffer: async () => (h.stroeni++, { ok: false, error: "проба" }),
  sendOffer: async () => (h.prateni++, { ok: false, error: "проба" }),
}));

const oferti = await import("./oferti/actions");
const karton = await import("./actions");
const saob = await import("./saobshtenia/actions");
const proekti = await import("./proekti/actions");
const zadachi = await import("./zadachi/actions");

const AZ = "11111111-1111-4111-8111-111111111111";
const DRUG = "22222222-2222-4222-8222-222222222222";
const X = "33333333-3333-4333-8333-333333333333";
const SHEF = { kind: "owner", name: "Шеф", slug: null, member: null };
const kato = (role: string, modules: Record<string, boolean> = {}) => ({
  kind: "member",
  name: "Петър Примеров",
  slug: "p",
  member: { id: AZ, full_name: "Петър Примеров", role, slug: "p", email: "p@example.com", permissions: { modules }, active: true, org: null },
});
const forma = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.append(k, v);
  return f;
};

beforeEach(() => {
  h.baza = falshivaBaza();
  Object.assign(h, { actor: kato("sales"), oferta: null, stroeni: 0, prateni: 0, uebinar: 0, aktivnosti: 0, obhvat: null });
});

describe("Оферти", () => {
  const prati = () => oferti.ekipSendOfferAction(null as never, forma({ id: X }));
  const stroi = (id?: string) =>
    oferti.ekipBuildOfferAction(null as never, forma({ payload: JSON.stringify({ id, client_name: "Примерна фирма", client: { name: "Примерна фирма" }, items: [] }) }));

  it("чужда и несъществуваща оферта: един и същ отказ, без пращане", async () => {
    h.oferta = { id: X, owner_id: DRUG };
    const chuzhda = await prati();
    h.oferta = null;
    expect(chuzhda).toMatchObject({ ok: false, error: "няма такава оферта" });
    expect(await prati()).toEqual(chuzhda);
    expect(h.prateni).toBe(0);
  });
  it("своята стига до пращане; Ивайло праща всяка", async () => {
    h.oferta = { id: X, owner_id: AZ };
    await prati();
    h.actor = SHEF;
    h.oferta = { id: X, owner_id: DRUG };
    await prati();
    expect(h.prateni).toBe(2);
  });
  it("без модул „Оферти“: отказ и в двете действия", async () => {
    h.actor = kato("setter");
    h.oferta = { id: X, owner_id: AZ };
    expect(await prati()).toMatchObject({ ok: false, error: "Нямаш достъп до офертите." });
    expect(await stroi(X)).toMatchObject({ ok: false, error: "Нямаш достъп до офертите." });
    expect(h.prateni + h.stroeni).toBe(0);
  });
});

describe("Картон", () => {
  const obadi = () => karton.ekipAction(null, forma({ contact_id: X, action: "note", note: "проба", body: "проба", text: "проба" }));
  const link = () => karton.pratiNaUebinaraAction(null, forma({ contact_id: X }));

  it("картон извън екипа е като несъществуващ и в двете действия", async () => {
    const nyama = await obadi();
    h.baza.t.contacts.push({ id: X, source: "bni", stage: "lead", full_name: "Примеров" });
    expect(nyama).toEqual({ ok: false, error: "Картонът не е намерен" });
    expect(await obadi()).toEqual(nyama);
    expect(await link()).toEqual(nyama);
    expect([h.uebinar, h.aktivnosti]).toEqual([0, 0]);
  });
  it("картон на екипа минава проверката; Ивайло работи по всеки", async () => {
    h.baza.t.contacts.push({ id: X, source: "meta_lead", stage: "lead", full_name: "Примеров" });
    expect((await obadi()).error ?? "").not.toBe("Картонът не е намерен");
    await link();
    h.actor = SHEF;
    h.baza.t.contacts[0].source = "bni";
    expect((await obadi()).error ?? "").not.toBe("Картонът не е намерен");
    await link();
    expect(h.uebinar).toBe(2);
  });
});

describe("Съобщение към клиента", () => {
  const nishka = `contact:${X}`;
  const smeni = async (thread_key = nishka) => {
    h.baza.t.team_messages = [{ id: "m1", thread_key, client_visible: false }];
    await saob.toggleClientVisibleAction(forma({ message_id: "m1", visible: "1" }));
    return h.baza.t.team_messages[0].client_visible;
  };
  it("само Ивайло, изпълнението и маркетингът", async () => {
    for (const r of ["sales", "setter", "manager"]) {
      h.actor = kato(r);
      expect(await smeni()).toBe(false);
    }
    for (const a of [kato("delivery"), kato("marketing"), SHEF]) {
      h.actor = a;
      expect(await smeni()).toBe(true);
    }
  });
  it("само по картон и само в нишка, която човекът вижда", async () => {
    h.actor = kato("delivery");
    expect(await smeni(`task:${X}`)).toBe(false);
    h.obhvat = new Set();
    expect(await smeni()).toBe(false);
  });
});

describe("Проекти", () => {
  it("без модула и трите действия отказват", async () => {
    h.actor = kato("sales");
    const f = forma({ project_id: X, task_id: X, title: "проба", action: "note", note: "проба" });
    const deistvia = Object.values(proekti);
    expect(deistvia).toHaveLength(3);
    for (const d of deistvia) expect(await d(null, f)).toEqual({ ok: false, error: "Нямаш достъп до проектите." });
    h.actor = kato("sales", { proekti: true });
    for (const d of deistvia) expect((await d(null, f)).error).not.toBe("Нямаш достъп до проектите.");
  });
});

describe("Задачи", () => {
  const zad = (assignee_id: string | null, owner: string | null = null) => {
    h.baza.t.projects = [{ id: "pr", owner_id: owner }];
    h.baza.t.project_tasks = [{ id: X, title: "Проба", status: "todo", priority: "normal", assignee_id, project_id: "pr", client_visible: false, due_date: null }];
  };
  const promeni = (o: Record<string, string> = {}) => zadachi.taskAction(null, forma({ action: "update", kind: "update", task_id: X, priority: "high", ...o }));
  const red = () => h.baza.t.project_tasks[0];

  it("чужда задача: не се сменя и не се затваря", async () => {
    zad(DRUG, DRUG);
    expect(await promeni()).toEqual({ ok: false, error: "Задачата не е намерена" });
    expect(await zadachi.taskAction(null, forma({ action: "done", kind: "done", task_id: X }))).toEqual({ ok: false, error: "Задачата не е намерена" });
    expect(red()).toMatchObject({ status: "todo", priority: "normal" });
  });
  it("изпълнителят, човекът на проекта, изпълнението и Ивайло я сменят", async () => {
    for (const [a, z] of [[kato("sales"), [AZ, null]], [kato("sales"), [null, AZ]], [kato("delivery"), [DRUG, DRUG]], [SHEF, [DRUG, DRUG]]] as const) {
      zad(z[0], z[1]);
      h.actor = a;
      expect(await promeni()).toMatchObject({ ok: true });
      expect(red().priority).toBe("high");
    }
  });
  it("„клиентът я вижда“ минава само от Ивайло и изпълнението", async () => {
    zad(AZ);
    expect(await promeni({ client_visible: "1" })).toMatchObject({ ok: true });
    expect(red().client_visible).toBe(false);
    h.actor = kato("delivery");
    await promeni({ client_visible: "1" });
    expect(red().client_visible).toBe(true);
    // Чужда за тях отметка не се пипа и надолу: формата без полето не я сваля.
    h.actor = kato("sales");
    await promeni({ client_visible: "0" });
    expect(red().client_visible).toBe(true);
  });
});
