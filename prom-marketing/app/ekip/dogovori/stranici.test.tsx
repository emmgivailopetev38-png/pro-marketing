// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { denSofia } from "@/lib/dogovori/dati-rules";
import { falshivaBaza } from "@/lib/dogovori/falshiva-baza";
import { obrazec } from "@/lib/dogovori/obrazci";
import { primerDanni } from "@/lib/dogovori/obrazci/primer";
import type { TeamActor } from "@/lib/team/session";

const h = vi.hoisted(() => ({ baza: null as unknown as ReturnType<typeof import("@/lib/dogovori/falshiva-baza").falshivaBaza>, actor: null as unknown, chlenove: [] as unknown[] }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/server", async (o) => ({ ...(await o<object>()), after: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (x: string) => {
    throw new Error(`redirect:${x}`);
  },
  notFound: () => {
    throw new Error("404");
  },
  useRouter: () => ({ push: () => {}, refresh: () => {} }),
}));
vi.mock("@/components/ekip/EkipHeader", () => ({ EkipHeader: () => null }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.baza.klient }));
vi.mock("@/lib/email/resend", () => ({ sendEmail: async () => ({ id: "e", error: null }) }));
vi.mock("@/lib/crm/repository", () => ({ recordActivity: async () => ({ error: null }), recordAutomationEvent: async () => ({ id: "ev", created: true }), upsertDocument: async () => ({ id: "x", error: null }) }));
vi.mock("@/lib/crm/storage", () => ({ CRM_DOCS_BUCKET: "crm", uploadDocumentBlob: async () => ({ error: null }) }));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: async () => {} }));
vi.mock("@/lib/team/notify", () => ({ notifyMessage: async () => {}, ownerEmail: () => "nie@example.com" }));
vi.mock("@/lib/team/messages", () => ({ postMessage: async () => ({ id: "m", error: null }), partnerContactScope: async () => null }));
vi.mock("@/lib/team/repository", () => ({ listActiveMembers: async () => h.chlenove, listMembers: async () => h.chlenove }));
vi.mock("@/lib/team/za-ekipa", () => ({ izklyucheniyaNaEkipa: async () => new Set() }));
vi.mock("@/lib/team/nav", async () => {
  const { canSee } = await import("@/lib/team/roles");
  return { ekipNav: async () => ({ items: [], unread: 0 }), allowed: (a: TeamActor, m: never) => a.kind === "owner" || canSee(a.member, m) };
});
vi.mock("@/lib/team/session", () => ({ getTeamActor: async () => h.actor }));

const Spisak = (await import("./page")).default;
const Nov = (await import("./nov/page")).default;
const Edin = (await import("./[id]/page")).default;
const Klient = (await import("@/app/dogovor/[token]/page")).default;
const b = await import("@/lib/dogovori/za-stranicite");

const chlen = (id: string, role = "sales") => ({ id, full_name: "Петър Примеров", role, slug: id, email: `${id}@example.com`, permissions: {}, active: true, org: null });
const SHEF = { kind: "owner", name: "Ивайло", slug: null, member: null } as unknown as TeamActor;
const kato = (id: string, role = "sales") => ({ kind: "member", name: "Петър Примеров", slug: id, member: chlen(id, role) }) as unknown as TeamActor;
const OT = { ip: null, ua: null };
const IZP = { ...OT, proverka: { registar: { data: denSofia(), nachin: "podelno" as const }, adres: { data: denSofia(), kanal: "Viber" as const } } };
const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
};
const html = async (x: Promise<React.ReactElement>) => renderToStaticMarkup(await x);
const spisak = (contact?: string) => html(Spisak({ searchParams: Promise.resolve({ contact }) }));
const edin = (id: string) => html(Edin({ params: Promise.resolve({ id }) }));
const klient = (token: unknown) => html(Klient({ params: Promise.resolve({ token: String(token) }) }));
const red = (id: string) => h.baza.t.dogovori.find((x) => x.id === id)!;
const odobri = async () => ok(await b.odobri(SHEF, { tekst: (await b.sastoyanieOdobrenie()).tekst, ...OT }));
async function chernova(vid: "ai_instalacia" | "akademia_fl" = "ai_instalacia", oshte: Record<string, string> = {}) {
  const d = primerDanni(obrazec(vid), vid === "akademia_fl" ? "fizichesko_lice" : "targovec", oshte);
  return ok(await b.zapaziChernova(kato("p1"), { vid, poleta: d.poleta, spisaci: d.spisaci })).id;
}
async function izpraten(vid?: "ai_instalacia" | "akademia_fl") {
  await odobri();
  const id = await chernova(vid);
  ok(await b.izprati(kato("p1"), id, IZP));
  return id;
}

beforeEach(() => {
  h.baza = falshivaBaza();
  h.chlenove = [chlen("p1")];
  h.actor = kato("p1");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("„Договори“ в екипа", () => {
  it("без вход и без модула не се отваря", async () => {
    h.actor = null;
    await expect(spisak()).rejects.toThrow("redirect:/ekip/login");
    h.actor = kato("d1", "designer");
    await expect(spisak()).rejects.toThrow(/^redirect:/);
    await expect(Nov({ searchParams: Promise.resolve({ vid: "sistema" }) })).rejects.toThrow(/^redirect:/);
    await expect(edin("x")).rejects.toThrow(/^redirect:/);
  });
  it("търговецът вижда, че изпращането чака Ивайло, и няма бутона за одобрение; после съобщението изчезва", async () => {
    const chaka = "Изпращането за подпис се включва, щом Ивайло одобри образците";
    const predi = await spisak();
    expect(predi).toContain(chaka);
    expect(predi).not.toContain("Одобрявам образците");
    expect(predi.match(/Празна бланка PDF<\/a>/g)).toHaveLength(5);
    await odobri();
    expect(await spisak()).not.toContain(chaka);
  });
  it("собственикът вижда бутона, хората, версиите и текста; след одобрение бутонът го няма", async () => {
    h.actor = SHEF;
    const predi = await spisak();
    for (const x of ["Одобрявам образците и упълномощавам екипа", "Петър Примеров", obrazec("sistema").versia, "Решения по подразбиране", "УПЪЛНОМОЩАВАМ"]) expect(predi).toContain(x);
    await odobri();
    expect(await spisak()).not.toContain("Одобрявам образците и упълномощавам екипа");
  });
  it("от картона на лийда: новият договор тръгва с неговите данни", async () => {
    const k = "11111111-1111-4111-8111-111111111111";
    expect(await spisak(k)).toContain(`/ekip/dogovori/nov?vid=sistema&amp;contact=${k}`);
    expect(await spisak('"><b>')).not.toContain("contact=");
  });
  it("сменен образец: преди одобрението Ивайло вижда колко договора ще спрат, после линкът се маха", async () => {
    const id = await izpraten();
    expect(await edin(id)).toContain("Копирай линка");
    // изпратен по предишна версия на текста
    const staro = h.baza.t.dogovor_odobrenia.find((o) => o.id === red(id).odobrenie_id)!;
    const sha = staro.obrazec_sha256;
    staro.obrazec_sha256 = "a".repeat(64);
    h.actor = SHEF;
    expect(await spisak()).toContain("Изпратени и неподписани договори по стария текст: 1.");
    staro.spryan_at = new Date().toISOString();
    h.baza.t.dogovor_odobrenia.push({ ...staro, id: "novo", obrazec_sha256: sha, spryan_at: null });
    h.actor = kato("p1");
    for (const x of [await edin(id), await spisak()]) {
      expect(x).toContain("Образецът е сменен. Този линк вече не работи");
      expect(x).not.toContain(`/dogovor/${red(id).token}`);
    }
  });
  it("„само заедно“: екипът вижда „на хартия“ вместо линка, а клиентът няма форма за код", async () => {
    await odobri();
    const id = await chernova("ai_instalacia", { klient_predstavlyavasht: "Иван Петров Примеров, Мария Иванова Примерова" });
    ok(await b.predai(kato("p1"), id, "zaedno"));
    h.actor = SHEF;
    expect(await edin(id)).toMatch(/Предаден от Петър Примеров на [^<]*Управителите представляват само заедно/);
    ok(await b.izprati(SHEF, id, { ...IZP, proverka: { ...IZP.proverka, registar: { data: denSofia(), nachin: "zaedno" } } }));
    h.actor = kato("p1");
    const x = await edin(id);
    expect(x).toContain("Само за подпис на хартия");
    expect(x).not.toContain("Копирай линка");
    const k = await klient(red(id).token);
    expect(k).toContain("подписва на хартия от всички управители");
    expect(k).toContain("Чл. 1.");
    expect(k).not.toContain("Код за подпис");
  });
  it("чужд договор: няма го в списъка и дава 404", async () => {
    const id = await izpraten();
    h.actor = kato("p2");
    expect(await spisak()).toContain("Още няма договори");
    await expect(edin(id)).rejects.toThrow("404");
  });
  it("паднала база не чупи страницата", async () => {
    h.baza.padat.add("select:dogovori").add("select:dogovor_odobrenia");
    const x = await spisak();
    expect(x).toContain("Списъкът не се зареди");
    expect(x).toContain("Не успях да проверя одобрението");
  });
  it("черновата чака одобрение, после излиза „Готов за подпис“, после линкът", async () => {
    const id = await chernova();
    expect(await edin(id)).toContain("чака одобрение от Ивайло");
    await odobri();
    const gotov = await edin(id);
    for (const x of ["Готов за подпис", "Търговския регистър", "В картона няма имейл", "Ще пратя линка по"]) expect(gotov).toContain(x);
    ok(await b.izprati(kato("p1"), id, IZP));
    expect(await edin(id)).toContain(`/dogovor/${red(id).token}`);
    await expect(Nov({ searchParams: Promise.resolve({ id }) })).rejects.toThrow(`redirect:/ekip/dogovori/${id}`);
  });
  it("извън границите: „Предай на Ивайло“, после „чака Ивайло“ в списъка", async () => {
    await odobri();
    const id = await chernova();
    (red(id).danni as { poleta: Record<string, unknown> }).poleta.dop_ugovorki = "Втори месец безплатно";
    const x = await edin(id);
    expect(x).toContain("Предай на Ивайло</button>");
    expect(x).not.toContain("Готов за подпис</button>");
    ok(await b.predai(kato("p1"), id));
    expect(await edin(id)).toContain("Предаден е на Ивайло на");
    expect(await spisak()).toContain("чака Ивайло");
    h.actor = SHEF;
    expect(await edin(id)).toContain("Готов за подпис</button>");
  });
  it("линкът на клиента не излиза при мениджъра: с него може да се върне или откаже договорът", async () => {
    const id = await izpraten("akademia_fl");
    const token = String(red(id).token);
    expect(await spisak()).toMatch(/>\s*Копирай линка\s*</);
    expect(await edin(id)).toContain(token);
    h.chlenove = [chlen("p1"), chlen("m1", "manager")];
    h.actor = kato("m1", "manager");
    expect(await spisak()).not.toMatch(/>\s*Копирай линка\s*</);
    for (const x of [await spisak(), await edin(id)]) {
      expect(x).toContain("Мария Иванова Примерова");
      expect(x).not.toContain(token);
    }
  });
  it("заявен отказ: Ивайло решава, търговецът само вижда", async () => {
    const id = await izpraten("akademia_fl");
    Object.assign(red(id), { status: "podpisan", podpisal_ime: "Мария Иванова Примерова", podpisan_at: new Date().toISOString() });
    ok(await b.otkazhiPotrebitel({ token: red(id).token, ime: "Петър Другов", imeil: "drug@example.com" }, OT));
    expect(await spisak()).toContain("заявен отказ");
    expect(await edin(id)).toContain("Решава Ивайло");
    expect(await edin(id)).not.toContain("Приемам отказа");
    expect(await klient(red(id).token)).toContain("получихме изявление за отказ");
    h.actor = SHEF;
    for (const x of ["Приемам отказа", "Не е от клиента, договорът важи"]) expect(await edin(id)).toContain(x);
    ok(await b.reshiOtkaz(SHEF, id, true));
    expect(await edin(id)).toContain("Не е от клиента, договорът важи");
    expect(await edin(id)).not.toContain("Приемам отказа</button>");
  });
  it("готовата чернова води към изпращане, недовършената към формата", async () => {
    const gotova = await chernova();
    const nedo = ok(await b.zapaziChernova(kato("p1"), { vid: "sistema", poleta: { klient_vid: "targovec" } })).id;
    const x = await spisak();
    expect(x).toMatch(new RegExp(`href="/ekip/dogovori/${gotova}"[^>]*>Изпрати</a>`));
    expect(x).toMatch(new RegExp(`href="/ekip/dogovori/nov\\?id=${nedo}"[^>]*>Довърши</a>`));
  });
  it("картон без достъп: формата се отваря с обяснение", async () => {
    const x = await html(Nov({ searchParams: Promise.resolve({ vid: "sistema", contact: "00000000-0000-4000-8000-000000000001" }) }));
    expect(x).toContain("Нямаш достъп до този картон или го няма");
  });
  it("недовършената казва какво липсва", async () => {
    const id = ok(await b.zapaziChernova(kato("p1"), { vid: "sistema", poleta: { klient_vid: "targovec" } })).id;
    const x = await edin(id);
    expect(x).toContain("Остава да попълниш");
    expect(x).not.toContain("Готов за подпис</button>");
  });
});

describe("страницата на клиента", () => {
  it("вижда търговеца с телефона му, а след подписа какво следва", async () => {
    h.chlenove = [{ ...chlen("p1"), phone: "0888 000 001" }];
    const id = await izpraten();
    expect(await klient(red(id).token)).toContain('href="tel:0888000001"');
    Object.assign(red(id), { status: "podpisan", podpisal_ime: "Иван Петров Примеров", podpisan_at: new Date().toISOString() });
    const x = await klient(red(id).token);
    for (const y of ["Какво следва", "фактура или проформа за първото плащане", "Започваме работа"]) expect(x).toContain(y);
  });
  it("непознат линк и чернова: 404", async () => {
    await expect(klient("abcdefghjkmnpqrstuvwxyz2")).rejects.toThrow("404");
    const id = await chernova();
    await expect(klient(red(id).token)).rejects.toThrow("404");
  });
  it("потребителят вижда точния бутон и „Важното накратко“ до него; фирмата своя", async () => {
    const fl = await klient(red(await izpraten("akademia_fl")).token);
    expect(fl).toContain("Подписвам – поръчка със задължение за плащане");
    expect(fl.lastIndexOf("Важното накратко")).toBeGreaterThan(fl.indexOf("Код за подпис"));
    expect(fl).not.toMatch(/type="checkbox"[^>]*checked/);
    expect(fl.indexOf("Отпечатък на текста")).toBeGreaterThan(fl.indexOf("Подписвам – поръчка"));
    expect(fl).toMatch(/href="\/privacy" target="_blank"/);
    for (const x of ["Отпечатък на текста", "Това не е Вашият имейл?", "Обадете ни се на", "promarketing.pw · petevai.com", "записва името и длъжността", "Подписали сте на хартия?"]) expect(fl).toContain(x);
    expect(await klient(red(await izpraten()).token)).toContain("Подписвам договора");
  });
  it("изтекъл, върнат, заменен и анулиран: без текста и без формата", async () => {
    const id = await izpraten();
    const r = red(id);
    const bez = (x: string) => {
      expect(x).not.toContain("Чл. 1.");
      expect(x).not.toContain("<form");
      return x;
    };
    r.valid_until = "2020-01-01";
    expect(bez(await klient(r.token))).toContain("Срокът за подписване изтече");
    h.chlenove = [{ ...chlen("p1"), phone: "0888 000 001" }];
    r.status = "otkazan";
    expect(bez(await klient(r.token))).toContain("върнат без подпис");
    expect(await klient(r.token)).toContain('href="tel:0888000001"');
    r.status = "anuliran";
    expect(bez(await klient(r.token))).toContain("вече не е активен");
    expect(await klient(r.token)).toContain('href="tel:0888000001"');
    h.baza.t.dogovori.push({ ...r, id: "nov", token: "drug", zamestva_id: id });
    expect(bez(await klient(r.token))).toContain("заменен с нов");
  });
  it("подписан потребителски: отказът се вижда в срока и изчезва след него", async () => {
    const r = red(await izpraten("akademia_fl"));
    Object.assign(r, { status: "podpisan", podpisal_ime: "Иван Примеров", podpisan_at: new Date().toISOString() });
    const x = await klient(r.token);
    expect(x).toContain("Откажете се от договора тук");
    expect(x).toContain("Договорът е подписан");
    expect(x).not.toContain("Код за подпис");
    r.podpisan_at = new Date(Date.now() - 40 * 86_400_000).toISOString();
    expect(await klient(r.token)).not.toContain("Откажете се от договора тук");
  });
});
