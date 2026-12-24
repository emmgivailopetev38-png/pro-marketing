// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TeamActor } from "@/lib/team/session";
import { denSofia } from "./dati-rules";
import { falshivaBaza } from "./falshiva-baza";
import type { DogovorVid, KlientVid } from "./tipove";

type Pismo = { to: string; subject: string; text: string; html: string; attachments?: { content: string }[]; idempotencyKey?: string };
const h = vi.hoisted(() => ({
  baza: null as unknown as ReturnType<typeof import("./falshiva-baza").falshivaBaza>,
  pisma: [] as Pismo[],
  pada: null as null | ((p: Pismo) => boolean),
  chlenove: [] as unknown[],
  aktivnosti: [] as { activity_type: string; contact_id: string }[],
  dokumenti: [] as { dedupe_key: string }[],
  puls: [] as { zaglavie: string; tekst: string }[],
  izvestia: [] as { recipientKeys: string[] }[],
  nishka: [] as string[],
}));

vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => h.baza.klient }));
vi.mock("@/lib/email/resend", () => ({
  sendEmail: async (p: Pismo) => {
    if (h.pada?.(p)) return { id: null, error: "resend_500: klient@example.com" };
    h.pisma.push(p);
    return { id: "e", error: null };
  },
}));
vi.mock("@/lib/crm/repository", () => ({
  recordActivity: async (a: { activity_type: string; contact_id: string }) => (h.aktivnosti.push(a), { error: null }),
  recordAutomationEvent: async (a: { idempotency_key: string }) => {
    const ima = h.baza.t.automation_events.some((x) => x.klyuch === a.idempotency_key);
    if (!ima) h.baza.t.automation_events.push({ id: "ev", klyuch: a.idempotency_key });
    return { id: "ev", created: !ima };
  },
  upsertDocument: async (a: { dedupe_key: string }) => (h.dokumenti.push(a), { id: "x", error: null }),
}));
vi.mock("@/lib/crm/storage", () => ({
  CRM_DOCS_BUCKET: "crm",
  uploadDocumentBlob: async (a: { key: string; buf: Buffer }) => {
    if (h.baza.failove.has(a.key)) return { error: "има го" };
    h.baza.failove.set(a.key, a.buf);
    return { error: null };
  },
}));
vi.mock("@/lib/puls/zapis", () => ({ zapishiPuls: async (a: { zaglavie: string; tekst: string }) => void h.puls.push(a) }));
vi.mock("@/lib/team/notify", () => ({ notifyMessage: async (a: { recipientKeys: string[] }) => void h.izvestia.push(a), ownerEmail: () => "nie@example.com" }));
vi.mock("@/lib/team/messages", () => ({ postMessage: async (a: { body: string }) => (h.nishka.push(a.body), { id: "m", error: null }), partnerContactScope: async () => null }));
vi.mock("@/lib/team/repository", () => ({ listActiveMembers: async () => h.chlenove, listMembers: async () => h.chlenove }));
// лимитът по IP е в паметта и се трупа между тестовете; истинският е в базата
vi.mock("@/lib/afiliat/limiti", () => ({ nadLimit: () => false }));
vi.mock("@/lib/team/za-ekipa", () => ({ izklyucheniyaNaEkipa: async () => new Set() }));

const baza = await import("./baza");
const podpis = await import("./podpis");
const otkaz = await import("./otkaz");
const odob = await import("./odobrenie");
const { obrazec } = await import("./obrazci");
const { primerDanni } = await import("./obrazci/primer");
const { KOD_OPITI, KOD_VALIDEN_MIN } = await import("./kod-rules");

const chlen = (id: string, role = "sales") => ({ id, full_name: "Петър Примеров", role, slug: id, email: `${id}@example.com`, permissions: {}, active: true, org: null }) as never;
const SHEF = { kind: "owner", name: "Ивайло", slug: null, member: null } as unknown as TeamActor;
const tArgovec = (id = "p1") => ({ kind: "member", name: "Петър Примеров", slug: id, member: chlen(id) }) as unknown as TeamActor;
const OT = { ip: "203.0.113.7", ua: "Mozilla/5.0 (iPhone)" };
const PROVERKA = { registar: { data: denSofia(), nachin: "podelno" }, adres: { data: denSofia(), kanal: "Viber" } } as const;
const IZP = { ...OT, ip: "198.51.100.9", proverka: PROVERKA };
const red = (id: string) => h.baza.t.dogovori.find((x) => x.id === id)! as Record<string, unknown> & { token: string; tekst_sha256: string };
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
};

beforeEach(() => {
  h.baza = falshivaBaza();
  for (const k of ["pisma", "aktivnosti", "dokumenti", "puls", "izvestia", "nishka"] as const) h[k].length = 0;
  h.pada = null;
  h.chlenove = [chlen("p1")];
  vi.stubEnv("DOGOVOR_KOD_SECRET", "proba-".repeat(8));
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  h.baza.t.contacts.push({ id: "11111111-1111-4111-8111-111111111111", source: "meta" });
});

const odobriVsichko = async () => odob.odobri(SHEF, { tekst: (await odob.sastoyanieOdobrenie()).tekst, ...OT });

async function izpraten(vid: DogovorVid = "ai_instalacia", klient: KlientVid = "targovec", koi = tArgovec()) {
  ok(await odobriVsichko());
  h.pisma.length = 0;
  const d = primerDanni(obrazec(vid), klient);
  const { id } = ok(await baza.zapaziChernova(koi, { vid, poleta: d.poleta, spisaci: d.spisaci }));
  ok(await baza.izprati(koi, id, IZP));
  return id;
}
const tyalo = () => (h.izvestia.at(-1) as unknown as { body: string } | undefined)?.body;
const kodOtPismoto = () => h.pisma.at(-1)!.text.match(/^\d{6}$/m)![0];
const vhod = (id: string, kod: string, oshte: Record<string, unknown> = {}) => {
  const d = red(id) as unknown as { token: string; tekst_sha256: string; klient_ime: string; klient_vid: string; tekst_gotov: { saglasia: { klyuch: string }[] } };
  const fl = d.klient_vid === "fizichesko_lice";
  return { token: d.token, tekst_sha256: d.tekst_sha256, ime: fl ? d.klient_ime : "Иван Петров Примеров", dlazhnost: fl ? "" : "управител", saglasia: Object.fromEntries(d.tekst_gotov.saglasia.map((s) => [s.klyuch, true])), kod, ...oshte };
};
const iskamKod = (id: string, oshte: Record<string, unknown> = {}) => {
  const v: Partial<ReturnType<typeof vhod>> = vhod(id, "", oshte);
  delete v.kod;
  return podpis.poiskaiKod(v, OT);
};
const sabitia = (id: string, vid: string) => h.baza.t.dogovor_sabitia.filter((s) => s.dogovor_id === id && s.vid === vid);
async function podpisan(vid?: DogovorVid, klient?: KlientVid) {
  const id = await izpraten(vid, klient);
  ok(await iskamKod(id));
  ok(await podpis.podpishi(vhod(id, kodOtPismoto()), OT));
  return id;
}

describe("одобрението", () => {
  it("само собственикът, само за текста, който е видял; съобщението до екипа тръгва веднъж", async () => {
    const { tekst } = await odob.sastoyanieOdobrenie();
    expect((await odob.odobri(tArgovec(), { tekst, ...OT })).ok).toBe(false);
    expect((await odob.odobri(SHEF, { tekst: `${tekst}.`, ...OT })).ok).toBe(false);
    expect(ok(await odob.odobri(SHEF, { tekst, ...OT })).saobshtenie.status).toBe("prateno");
    expect(ok(await odobriVsichko()).saobshtenie.status).toBe("veche");
    expect(h.nishka).toHaveLength(1);
    expect(h.nishka[0]).not.toMatch(/€|евро(?!п)/);
    expect((await odob.sastoyanieOdobrenie()).nuzhno).toBe(false);
  });
  it("без одобрение и без човека в упълномощаването не се изпраща", async () => {
    const d = primerDanni(obrazec("ai_instalacia"), "targovec");
    const { id } = ok(await baza.zapaziChernova(tArgovec(), { vid: "ai_instalacia", ...d }));
    expect(await baza.izprati(tArgovec(), id, IZP)).toMatchObject({ ok: false, greshka: expect.stringContaining("одобрение") });
    h.chlenove = [];
    ok(await odobriVsichko());
    expect(await baza.izprati(tArgovec(), id, IZP)).toMatchObject({ ok: false, greshka: expect.stringContaining("упълномощаването") });
    expect(red(id).status).toBe("chernova");
  });
});

describe("чий е договорът", () => {
  it("чужд човек не вижда и не пипа", async () => {
    const id = await izpraten();
    const drug = tArgovec("p2");
    expect(await baza.dogovorZaEkipa(drug, id)).toMatchObject({ ok: false, greshka: "Няма такъв договор." });
    expect((await baza.anulirai(drug, id)).ok).toBe(false);
    expect(await baza.spisak(drug)).toEqual([]);
    expect(await baza.spisak(tArgovec())).toHaveLength(1);
    expect(ok(await baza.dogovorZaEkipa(SHEF, id)).mozhe_da_pishe).toBe(true);
  });
  it("изпратеният не се редактира; замяната анулира стария", async () => {
    const id = await izpraten();
    const d = primerDanni(obrazec("ai_instalacia"), "targovec");
    expect((await baza.zapaziChernova(tArgovec(), { vid: "ai_instalacia", ...d }, id)).ok).toBe(false);
    const nov = ok(await baza.zameni(tArgovec(), id)).id;
    expect(red(id).status).toBe("anuliran");
    expect(red(nov)).toMatchObject({ status: "chernova", zamestva_id: id });
    expect(await baza.dogovorZaKlienta(red(id).token)).toMatchObject({ status: "anuliran", zamenen: true, tekst: null });
    expect(await baza.dogovorZaKlienta(red(nov).token)).toBe(null);
  });
});

describe("кодът", () => {
  it("отива само на имейла от договора, в тялото, без линк", async () => {
    const id = await izpraten();
    const r = ok(await iskamKod(id));
    expect(r.imeil).not.toContain("klient@");
    const p = h.pisma.at(-1)!;
    expect(p.to).toBe("klient@example.com");
    expect(p.subject).not.toContain(kodOtPismoto());
    expect(p.html + p.text).not.toMatch(/https?:|href|www\./);
    expect(JSON.stringify(h.baza.t.dogovor_kodove)).not.toContain(kodOtPismoto());
    expect((await iskamKod(id)).ok).toBe(false);
  });
  it("без ключ не се праща нищо", async () => {
    const id = await izpraten();
    vi.stubEnv("DOGOVOR_KOD_SECRET", "");
    vi.stubEnv("ADMIN_SESSION_SECRET", "");
    expect((await iskamKod(id)).ok).toBe(false);
    expect(h.pisma).toHaveLength(0);
  });
  it("паднало писмо се казва и остава в следата, без имейла в лога", async () => {
    const id = await izpraten();
    h.pada = () => true;
    expect((await iskamKod(id)).ok).toBe(false);
    expect(h.baza.t.dogovor_sabitia.some((s) => s.vid === "kod_ne_trugna")).toBe(true);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("klient@");
  });
  it("числата в SQL-а са същите като в кода", () => {
    const sql = readFileSync(new URL("../../supabase/migrations/20261224180000_dogovori.sql", import.meta.url), "utf8");
    expect(sql).toContain(`interval '${KOD_VALIDEN_MIN} minutes'`);
    expect(sql).toContain(`k.opiti >= ${KOD_OPITI}`);
  });
});

describe("подписът", () => {
  it("грешен код пет пъти блокира, верният след това не минава", async () => {
    const id = await izpraten();
    ok(await iskamKod(id));
    const kod = kodOtPismoto();
    const greshen = kod === "111111" ? "222222" : "111111";
    for (let i = 0; i < 5; i++) expect((await podpis.podpishi(vhod(id, greshen), OT)).ok).toBe(false);
    expect(await podpis.podpishi(vhod(id, kod), OT)).toMatchObject({ ok: false, greshka: expect.stringContaining("твърде много") });
    expect(red(id).status).toBe("izpraten");
  });
  it("без задължителна отметка, без длъжност и със стар текст не минава", async () => {
    const id = await izpraten();
    ok(await iskamKod(id));
    const kod = kodOtPismoto();
    expect((await podpis.podpishi(vhod(id, kod, { saglasia: {} }), OT)).ok).toBe(false);
    expect(await podpis.podpishi(vhod(id, kod, { dlazhnost: "" }), OT)).toMatchObject({ poleta: { dlazhnost: expect.any(String) } });
    expect((await podpis.podpishi(vhod(id, kod, { tekst_sha256: "a".repeat(64) }), OT)).ok).toBe(false);
    ok(await podpis.podpishi(vhod(id, kod), OT));
  });
  it("пипнат в базата текст не се подписва", async () => {
    const id = await izpraten();
    ok(await iskamKod(id));
    const kod = kodOtPismoto();
    red(id).tekst_kanonichen = `${red(id).tekst_kanonichen} `;
    expect((await podpis.podpishi(vhod(id, kod), OT)).ok).toBe(false);
  });
  it("дословният текст на отметките идва от договора, а не от браузъра", async () => {
    const id = await podpisan();
    const g = red(id).tekst_gotov as { saglasia: { klyuch: string; tekst: string }[] };
    expect(red(id).saglasia).toEqual(g.saglasia.map((s) => ({ klyuch: s.klyuch, tekst: s.tekst, prieto: true })));
  });
  it("изтеклият линк не дава код", async () => {
    const id = await izpraten();
    red(id).valid_until = "2020-01-01";
    expect(await iskamKod(id)).toMatchObject({ ok: false, greshka: expect.stringContaining("изтекъл") });
  });
  it("„не подписвам“ затваря договора и казва на търговеца", async () => {
    const id = await izpraten();
    ok(await podpis.nePodpisvam({ token: red(id).token, prichina: "Грешен адрес" }, OT));
    expect(red(id)).toMatchObject({ status: "otkazan", otkaz_prichina: "Грешен адрес" });
    expect(h.izvestia).toHaveLength(1);
  });
});

describe("съгласието преди кода и кой подписва", () => {
  it("без задължителна отметка код не тръгва и нищо не се записва", async () => {
    const id = await izpraten();
    expect((await iskamKod(id, { saglasia: {} })).ok).toBe(false);
    expect(h.pisma).toHaveLength(0);
    expect(h.baza.t.dogovor_kodove).toHaveLength(0);
    expect(sabitia(id, "saglasie_dadeno")).toHaveLength(0);
  });
  it("съгласието е записано преди кода и подписът сочи към него", async () => {
    const id = await podpisan();
    const vidove = h.baza.t.dogovor_sabitia.filter((s) => s.dogovor_id === id).map((s) => s.vid);
    expect(vidove.indexOf("saglasie_dadeno")).toBeGreaterThan(-1);
    expect(vidove.indexOf("saglasie_dadeno")).toBeLessThan(vidove.indexOf("kod_iskan"));
    const [s] = sabitia(id, "saglasie_dadeno");
    expect(s.danni).toMatchObject({ ime: "Иван Петров Примеров", tekst_sha256: red(id).tekst_sha256 });
    expect(sabitia(id, "podpisan")[0].danni).toMatchObject({ saglasie_id: s.id, kod_id: expect.anything() });
  });
  it("сменено име или отметка след кода иска нов код", async () => {
    const id = await izpraten();
    ok(await iskamKod(id));
    const kod = kodOtPismoto();
    expect((await podpis.podpishi(vhod(id, kod, { ime: "Петър Петров Другов" }), OT)).ok).toBe(false);
    expect((await podpis.podpishi(vhod(id, kod, { dlazhnost: "счетоводител" }), OT)).ok).toBe(false);
    expect(red(id).status).not.toBe("podpisan");
    ok(await podpis.podpishi(vhod(id, kod), OT));
  });
  it("друг човек: само с качество, а то стига до листа и до Ивайло", async () => {
    const id = await izpraten();
    const drug = { ime: "Петър Петров Другов", dlazhnost: "адвокат" };
    expect(await iskamKod(id, drug)).toMatchObject({ ok: false, poleta: { kachestvo: expect.any(String) } });
    expect((await iskamKod(id, { ...drug, kachestvo: { vid: "palnomoshtnik", data: "2999-01-01" } })).ok).toBe(false);
    ok(await iskamKod(id, { ...drug, kachestvo: { vid: "palnomoshtnik", data: "2026-12-01" } }));
    ok(await podpis.podpishi(vhod(id, kodOtPismoto(), drug), OT));
    h.pisma.length = 0;
    expect(await podpis.dovarshi(id)).toEqual({ gotovo: true });
    expect(h.pisma[1].text).toContain("Петър Петров Другов");
  });
  it("ЕТ подписва лично", async () => {
    const id = await izpraten("ai_instalacia", "et");
    expect(await iskamKod(id, { ime: "Петър Петров Другов", dlazhnost: "" })).toMatchObject({ ok: false, poleta: { ime: expect.stringContaining("лично") } });
    ok(await iskamKod(id, { ime: "Иван Примеров", dlazhnost: "" }));
  });
});

describe("проверките на търговеца преди изпращане", () => {
  const chernova = async (imena?: string) => {
    ok(await odobriVsichko());
    return ok(await baza.zapaziChernova(tArgovec(), { vid: "ai_instalacia", ...primerDanni(obrazec("ai_instalacia"), "targovec", imena ? { klient_predstavlyavasht: imena } : {}) })).id;
  };
  it("без регистър, при „само заедно“ и без произход на имейла не тръгва", async () => {
    const id = await chernova();
    const { registar, adres } = PROVERKA;
    for (const proverka of [undefined, { adres }, { registar }, { registar: { ...registar, nachin: "zaedno" as const }, adres }, { registar: { ...registar, data: "2999-01-01" }, adres }])
      expect((await baza.izprati(tArgovec(), id, { ...OT, proverka })).ok, JSON.stringify(proverka)).toBe(false);
    expect(red(id).status).toBe("chernova");
    ok(await baza.izprati(tArgovec(), id, IZP));
    expect(sabitia(id, "izpraten")[0].danni).toMatchObject({ registar: { nachin: "podelno" } });
  });
  it("„само заедно“ иска имената на всички още от търговеца, а „може и сам“ не минава с две имена", async () => {
    const id = await chernova();
    const zaedno = { ...PROVERKA, registar: { data: denSofia(), nachin: "zaedno" as const } };
    for (const r of [await baza.predai(tArgovec(), id, "zaedno"), await baza.izprati(SHEF, id, { ...OT, proverka: zaedno })]) expect(r).toMatchObject({ ok: false, greshka: expect.stringContaining("имена на всички") });
    const dvama = await chernova("Иван Петров Примеров, Мария Иванова Примерова");
    expect(await baza.izprati(tArgovec(), dvama, IZP)).toMatchObject({ ok: false, greshka: expect.stringContaining("повече от един представляващ") });
    expect(red(dvama).status).toBe("chernova");
  });
  it("„само заедно“: предава се с причината, изпраща го Ивайло и онлайн подпис няма", async () => {
    const id = await chernova("Иван Петров Примеров, Мария Иванова Примерова");
    h.pisma.length = 0;
    ok(await baza.predai(tArgovec(), id, "zaedno"));
    expect(h.pisma[0].text).toContain("само заедно");
    ok(await baza.izprati(SHEF, id, { ...OT, proverka: { ...PROVERKA, registar: { data: denSofia(), nachin: "zaedno" } } }));
    expect(sabitia(id, "izpraten")[0].danni).toMatchObject({ registar: { nachin: "zaedno" } });
    expect(JSON.stringify(red(id).tekst_gotov)).toContain("представлявано заедно от Иван Петров Примеров и Мария Иванова Примерова в качеството им на управители");
    expect(tyalo()).toContain("на хартия");
    expect(tyalo()).not.toContain("копирай линка");
    expect(await iskamKod(id)).toMatchObject({ ok: false, greshka: expect.stringContaining("на хартия от всички управители") });
    expect((await podpis.podpishi(vhod(id, "123456"), OT)).ok).toBe(false);
    expect(h.baza.t.dogovor_kodove).toHaveLength(0);
    // не се ли прочете следата, код пак няма
    h.baza.padat.add("select:dogovor_sabitia");
    expect((await iskamKod(id)).ok).toBe(false);
  });
});

describe("на хартия", () => {
  const PDF = Buffer.from("%PDF-1.4 проба");
  const H = { data: denSofia(), podpisal_klient: "Мария Иванова Примерова", podpisal_nie: "Петър Примеров", zapochni_vednaga: true };
  it("само със скан; датата за потребител я потвърждава собственикът", async () => {
    const id = await izpraten("akademia_fl", "fizichesko_lice");
    expect((await baza.otbelezhiHarti(tArgovec(), id, H, null)).ok).toBe(false);
    expect((await baza.otbelezhiHarti(tArgovec(), id, H, Buffer.from("<html>"))).ok).toBe(false);
    expect((await baza.otbelezhiHarti(tArgovec(), id, { ...H, zapochni_vednaga: undefined }, PDF)).ok).toBe(false);
    ok(await baza.otbelezhiHarti(tArgovec(), id, H, PDF));
    expect(red(id)).toMatchObject({ status: "podpisan_harti", harti_podpisal_klient: H.podpisal_klient, harti_potvardena_at: null });
    expect((await baza.potvardiHarti(tArgovec(), id, H.data)).ok).toBe(false);
    ok(await baza.potvardiHarti(SHEF, id, H.data));
    expect(red(id).harti_potvardena_at).toBeTruthy();
  });
  it("потребител, подписал на хартия, се отказва, преди екипът да я е отбелязал", async () => {
    const id = await izpraten("akademia_fl", "fizichesko_lice");
    expect(await baza.dogovorZaKlienta(red(id).token)).toMatchObject({ otkaz: { harti: true } });
    ok(await otkaz.otkazhiPotrebitel({ token: red(id).token, ime: "Мария Иванова Примерова", imeil: "klient@example.com" }, OT));
    // кой е подписал хартията го решава човек: статусът не се сменя сам
    expect(red(id)).toMatchObject({ status: "izpraten", otkaz_zayaven_at: expect.any(String) });
    ok(await otkaz.reshiOtkaz(SHEF, id, true));
    expect(red(id)).toMatchObject({ status: "otkaz_potrebitel", otkaz_potrebitel_at: red(id).otkaz_zayaven_at });
    expect(await baza.dogovorZaKlienta(red(await izpraten()).token)).toMatchObject({ otkaz: { harti: false } });
  });
});

it("текстът за сваляне дава точно отпечатъка от договора", async () => {
  const id = await izpraten();
  const r = (await baza.kanonichenZaKlienta(red(id).token))!;
  expect(createHash("sha256").update(r.tekst, "utf8").digest("hex")).toBe(red(id).tekst_sha256);
});

describe("довършването", () => {
  it("един PDF, по едно копие до клиента и до нас, едно известие; второто минаване не прави нищо", async () => {
    const id = await podpisan();
    h.pisma.length = 0;
    expect(await podpis.dovarshi(id)).toEqual({ gotovo: true });
    expect(h.pisma.filter((p) => p.attachments?.length)).toHaveLength(2);
    const [k, n] = h.pisma;
    expect(k.to).toBe("klient@example.com");
    expect(k.html + k.text).not.toMatch(/https?:|href|www\./);
    expect(k.attachments![0].content).toBe(n.attachments![0].content);
    expect(Buffer.from(k.attachments![0].content, "base64").subarray(0, 5).toString()).toBe("%PDF-");
    expect(h.puls).toHaveLength(1);
    expect(h.puls[0].zaglavie + h.puls[0].tekst).not.toContain("Примерна фирма");
    expect(h.izvestia[0].recipientKeys).toEqual(["p1"]);
    expect(await podpis.dovarshi(id)).toEqual({ gotovo: true });
    expect(await podpis.dovarshiNezavarsheni()).toBe(0);
    expect(h.pisma).toHaveLength(2);
    expect(h.puls).toHaveLength(1);
  });
  it("падне ли копието до клиента, останалото минава и после се праща само то, със същия файл", async () => {
    const id = await podpisan();
    h.pisma.length = 0;
    h.pada = (p) => p.to === "klient@example.com";
    expect(await podpis.dovarshi(id)).toEqual({ gotovo: false });
    expect(h.pisma).toHaveLength(1);
    expect(red(id).status).toBe("podpisan");
    h.pada = null;
    expect(await podpis.dovarshiNezavarsheni()).toBe(1);
    expect(h.pisma).toHaveLength(2);
    expect(h.pisma[1].attachments![0].content).toBe(h.pisma[0].attachments![0].content);
  });
  it("подменен файл в хранилището не се праща", async () => {
    const id = await podpisan();
    await podpis.dovarshi(id);
    h.baza.failove.set(`dogovori/${id}/podpisan.pdf`, Buffer.from("друго"));
    red(id).kopie_klient_at = null;
    h.pisma.length = 0;
    expect(await podpis.dovarshi(id)).toEqual({ gotovo: false });
    expect(h.pisma).toHaveLength(0);
  });
});

describe("отказът на потребителя (чл. 52а ЗЗП)", () => {
  const VH = (id: string, imeil = "klient@example.com") => ({ token: red(id).token, ime: "Мария Иванова Примерова", imeil });
  it("записва се, потвърждава се веднага с дата и час, без линк", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    expect(await baza.dogovorZaKlienta(red(id).token)).toMatchObject({ otkaz: { mozhe: true } });
    h.pisma.length = 0;
    const r = ok(await otkaz.otkazhiPotrebitel(VH(id), OT));
    expect(r.potvarden).toBe(true);
    const p = h.pisma.find((x) => x.to === "klient@example.com")!;
    expect(p.text).toMatch(/\d{2}\.\d{2}\.\d{4} г\., \d{2}:\d{2} ч\./);
    expect(p.html + p.text).not.toMatch(/https?:|href|www\./);
    expect(red(id).status).toBe("otkaz_potrebitel");
    const broi = h.pisma.length;
    expect(ok(await otkaz.otkazhiPotrebitel(VH(id), OT)).potvarden).toBe(true);
    expect(h.pisma).toHaveLength(broi);
    expect(await baza.dogovorZaKlienta(red(id).token)).toMatchObject({ otkaz: { mozhe: false, napraven_at: r.otkaz_at } });
  });
  it("друг имейл: потвърждението отива и на адреса от договора", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    h.pisma.length = 0;
    ok(await otkaz.otkazhiPotrebitel(VH(id, "drug@example.com"), OT));
    expect(h.pisma.map((p) => p.to)).toEqual(expect.arrayContaining(["drug@example.com", "klient@example.com"]));
  });
  it("паднало потвърждение не губи отказа и се праща по-късно", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    await podpis.dovarshi(id);
    h.pada = (p) => p.subject.startsWith("Получихме");
    expect(ok(await otkaz.otkazhiPotrebitel(VH(id, "drug@example.com"), OT)).potvarden).toBe(false);
    h.pada = null;
    h.pisma.length = 0;
    expect(await podpis.dovarshiNezavarsheni()).toBe(1);
    expect(h.pisma.map((p) => p.to)).toEqual(["klient@example.com", "drug@example.com"]);
    expect(red(id).otkaz_potvarden_at).toBeTruthy();
  });
  it("след срока и за фирма не минава", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    red(id).podpisan_at = "2026-01-05T10:00:00Z";
    expect(await otkaz.otkazhiPotrebitel(VH(id), OT)).toMatchObject({ ok: false, greshka: expect.stringContaining("изтекъл") });
    expect((await otkaz.otkazhiPotrebitel(VH(await podpisan()), OT)).ok).toBe(false);
  });
});

describe("заявен отказ: линкът може да е у друг човек", () => {
  const chuzhd = (id: string) => ({ token: red(id).token, ime: "Петър Петров Другов", imeil: "drug@example.com" });
  it("друго име не прекратява договора: чака Ивайло, а потвърждение отива само до имейла от договора", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    await podpis.dovarshi(id);
    h.pisma.length = 0;
    h.puls.length = 0;
    expect(ok(await otkaz.otkazhiPotrebitel(chuzhd(id), OT))).toMatchObject({ chaka: true, potvarden: true });
    expect(red(id)).toMatchObject({ status: "podpisan", otkaz_zayaven_ime: "Петър Петров Другов" });
    expect(sabitia(id, "zayaven_otkaz")[0].danni).toMatchObject({ ime_savpada: false });
    expect(h.pisma.map((p) => p.to)).not.toContain("drug@example.com");
    expect(h.pisma.find((p) => p.to === "klient@example.com")!.text).not.toContain("прекратен");
    expect(h.puls[0].zaglavie).toContain("Заявен отказ");
    // второ натискане не трупа писма
    const broi = h.pisma.length;
    ok(await otkaz.otkazhiPotrebitel(chuzhd(id), OT));
    expect(h.pisma).toHaveLength(broi);
  });
  it("истинският клиент се отказва и след чуждо изявление", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    ok(await otkaz.otkazhiPotrebitel(chuzhd(id), OT));
    expect(ok(await otkaz.otkazhiPotrebitel({ ...chuzhd(id), ime: "Мария Примерова" }, OT)).chaka).toBe(false);
    expect(red(id).status).toBe("otkaz_potrebitel");
  });
  it("решава само собственикът; погрешно записаният отказ се връща и договорът пак важи", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    ok(await otkaz.otkazhiPotrebitel(chuzhd(id), OT));
    expect(tyalo()).toContain("Не започвай нова работа");
    expect((await otkaz.reshiOtkaz(tArgovec(), id, true)).ok).toBe(false);
    ok(await otkaz.reshiOtkaz(SHEF, id, false));
    expect(red(id)).toMatchObject({ status: "podpisan", otkaz_zayaven_at: null });
    expect(tyalo()).toContain("отказът е върнат, договорът важи");
    expect((await otkaz.reshiOtkaz(SHEF, id, true)).ok).toBe(false);
    ok(await otkaz.otkazhiPotrebitel({ ...chuzhd(id), ime: "Мария Иванова Примерова" }, OT));
    ok(await otkaz.reshiOtkaz(SHEF, id, false));
    expect(red(id)).toMatchObject({ status: "podpisan", otkaz_potrebitel_at: null, otkaz_potrebitel_ime: null });
    expect(sabitia(id, "otkaz_varnat")).toHaveLength(2);
  });
  it("„подписал съм на хартия“ не важи за линк, изтекъл преди повече от 30 дни", async () => {
    const id = await izpraten("akademia_fl", "fizichesko_lice");
    red(id).valid_until = "2026-01-05";
    expect((await otkaz.otkazhiPotrebitel({ ...chuzhd(id), ime: "Мария Иванова Примерова" }, OT)).ok).toBe(false);
    expect(red(id).otkaz_zayaven_at ?? null).toBeNull();
  });
  it("паднал имейл от договора не спира писмото до посочения и обратно", async () => {
    const id = await podpisan("akademia_fl", "fizichesko_lice");
    await podpis.dovarshi(id);
    h.pisma.length = 0;
    h.pada = (p) => p.to === "drug@example.com";
    expect(ok(await otkaz.otkazhiPotrebitel({ ...chuzhd(id), ime: "Мария Примерова" }, OT)).potvarden).toBe(true);
    expect(red(id).otkaz_potvarden_at).toBeTruthy();
    const id2 = await podpisan("akademia_fl", "fizichesko_lice");
    h.pisma.length = 0;
    h.pada = (p) => p.to === "klient@example.com";
    expect(ok(await otkaz.otkazhiPotrebitel({ ...chuzhd(id2), ime: "Мария Примерова" }, OT)).potvarden).toBe(false);
    expect(h.pisma.map((p) => p.to)).toContain("drug@example.com");
  });
  it("непотвърдена дата от хартия: „срокът е изтекъл“ не се казва, решава човек", async () => {
    const id = await izpraten("akademia_fl", "fizichesko_lice");
    red(id).izpraten_at = "2026-01-04T10:00:00Z";
    ok(await baza.otbelezhiHarti(tArgovec(), id, { data: "2026-01-05", podpisal_klient: "Мария Иванова Примерова", podpisal_nie: "Петър Примеров", zapochni_vednaga: false }, Buffer.from("%PDF-1.4 проба")));
    const v = { token: red(id).token, ime: "Мария Иванова Примерова", imeil: "klient@example.com" };
    expect(await baza.dogovorZaKlienta(v.token)).toMatchObject({ otkaz: { mozhe: true } });
    expect(ok(await otkaz.otkazhiPotrebitel(v, OT)).chaka).toBe(true);
    ok(await otkaz.reshiOtkaz(SHEF, id, false));
    ok(await baza.potvardiHarti(SHEF, id, "2026-01-05"));
    expect(await otkaz.otkazhiPotrebitel(v, OT)).toMatchObject({ ok: false, greshka: expect.stringContaining("изтекъл") });
  });
});

describe("одобрението важи до самия подпис", () => {
  const smeniTeksta = () => h.baza.t.dogovor_odobrenia.forEach((o) => (o.spryan_at ? null : (o.obrazec_sha256 = "f".repeat(64))));
  const novaPartida = () => {
    const stari = h.baza.t.dogovor_odobrenia.filter((o) => !o.spryan_at);
    stari.forEach((o) => (o.spryan_at = new Date().toISOString()));
    h.baza.t.dogovor_odobrenia.push(...stari.map((o) => ({ ...o, id: `nov-${o.id}`, spryan_at: null })));
  };
  it("ново натискане със същия текст не спира изпратения договор", async () => {
    const id = await izpraten();
    novaPartida();
    ok(await baza.udalzhi(tArgovec(), id));
    ok(await iskamKod(id));
    ok(await podpis.podpishi(vhod(id, kodOtPismoto()), OT));
  });
  it("сменен и одобрен текст: старият договор не се удължава, няма код и няма подпис", async () => {
    const id = await izpraten();
    ok(await iskamKod(id));
    const kod = kodOtPismoto();
    novaPartida();
    smeniTeksta();
    expect((await podpis.podpishi(vhod(id, kod), OT)).ok).toBe(false);
    h.baza.t.dogovor_kodove.length = 0;
    expect(await iskamKod(id)).toMatchObject({ ok: false, greshka: expect.stringContaining("0877 399 963") });
    expect((await baza.udalzhi(tArgovec(), id)).ok).toBe(false);
    expect(red(id).status).not.toBe("podpisan");
    // и собственикът: действащото одобрение е за друг хеш
    expect((await baza.udalzhi(SHEF, id)).ok).toBe(false);
  });
  it("човек извън упълномощаването не удължава", async () => {
    const id = await izpraten();
    h.baza.t.dogovor_odobrenia.forEach((o) => (o.hora = []));
    expect((await baza.udalzhi(tArgovec(), id)).ok).toBe(false);
  });
  it("договор, изпратен по друг хеш, се заменя, а не се удължава", async () => {
    const id = await izpraten();
    h.baza.t.dogovor_odobrenia.push({ ...h.baza.t.dogovor_odobrenia[0], id: "staro", obrazec_sha256: "a".repeat(64), spryan_at: "2026-01-01" });
    red(id).odobrenie_id = "staro";
    expect(await baza.udalzhi(tArgovec(), id)).toMatchObject({ ok: false, greshka: expect.stringContaining("направи нов") });
  });
});

it("след 15 грешни кода подписът спира, хората научават веднъж, а „Удължи“ го отваря", async () => {
  const id = await izpraten();
  const greshen = (kod: string) => (kod === "000000" ? "000001" : "000000");
  for (let i = 0; i < 3; i++) {
    h.baza.t.dogovor_kodove.forEach((k) => (k.kogato = 0));
    ok(await iskamKod(id));
    const kod = kodOtPismoto();
    h.puls.length = 0;
    for (let j = 0; j < 5; j++) expect((await podpis.podpishi(vhod(id, greshen(kod)), OT)).ok).toBe(false);
  }
  expect(h.puls.filter((p) => p.zaglavie.includes("грешни кодове"))).toHaveLength(1);
  expect(h.izvestia.at(-1)!.recipientKeys).toEqual(["p1"]);
  h.baza.t.dogovor_kodove.forEach((k) => (k.kogato = 0));
  expect(await iskamKod(id)).toMatchObject({ ok: false, greshka: expect.stringContaining("спряно") });
  ok(await baza.udalzhi(tArgovec(), id));
  ok(await iskamKod(id));
  ok(await podpis.podpishi(vhod(id, kodOtPismoto()), OT));
});

describe("известието за подписа не зависи от PDF-а", () => {
  it("паднал PDF: Пулс, търговецът и писмо без файл; после копията тръгват без второ известие", async () => {
    const id = await podpisan();
    h.pisma.length = 0;
    const pdf = await import("./pdf");
    const s = vi.spyOn(pdf, "podpisanPdf").mockRejectedValue(new Error("шрифт"));
    expect(await podpis.dovarshi(id)).toEqual({ gotovo: false });
    s.mockRestore();
    expect(h.puls).toHaveLength(1);
    expect(h.izvestia).toHaveLength(1);
    expect((h.izvestia[0] as unknown as { body: string }).body).toContain("още не е тръгнало");
    expect(h.pisma).toHaveLength(1);
    expect(h.pisma[0].text).toContain("копието се подготвя");
    expect(await podpis.dovarshiNezavarsheni()).toBe(1);
    expect(h.puls).toHaveLength(1);
    expect(red(id).kopie_klient_at).toBeTruthy();
  });
});

describe("изпращането", () => {
  const chernova = async (vid: DogovorVid, klient: KlientVid, promeni = {}) => {
    ok(await odobriVsichko());
    return ok(await baza.zapaziChernova(tArgovec(), { vid, ...primerDanni(obrazec(vid), klient, promeni) })).id;
  };
  it.each([["akademia_fl", "fizichesko_lice"], ["mesechni", "targovec"], ["obuchenie_firma", "targovec"]] as const)("%s: минало начало не тръгва", async (vid, klient) => {
    const id = await chernova(vid, klient, { nachalo: "2026-01-05" });
    expect(await baza.izprati(tArgovec(), id, IZP)).toMatchObject({ ok: false, greshka: "Началото е минало. Избери нова дата.", poleta: { nachalo: expect.any(String) } });
  });
  it("без следа за проверките линк не се показва", async () => {
    const id = await chernova("ai_instalacia", "targovec");
    h.baza.padat.add("insert:dogovor_sabitia");
    const r = await baza.izprati(tArgovec(), id, IZP);
    h.baza.padat.clear();
    expect(r.ok).toBe(false);
    expect(red(id).status).toBe("anuliran");
    ok(await baza.zameni(tArgovec(), id));
  });
  it("сверката на имейла стига до сигналите", async () => {
    const { signali } = await import("./signali");
    const id = await podpisan();
    const s = await signali(red(id) as never, await baza.sabitia(id));
    expect(s.join(" ")).toContain("вписан от търговеца");
    const s2 = await signali(red(id) as never, [{ vid: "izpraten", ip: null, user_agent: null, danni: { imeil: { sverka: "razlichen" } } } as never]);
    expect(s2.join(" ")).toContain("различен от този в картона");
  });
  it("махната уговорка остава в следата", async () => {
    const id = await chernova("ai_instalacia", "targovec", { dop_ugovorki: "Втори месец безплатно" });
    ok(await baza.zapaziChernova(tArgovec(), { vid: "ai_instalacia", ...primerDanni(obrazec("ai_instalacia"), "targovec") }, id));
    expect(sabitia(id, "redaktiran")[0].danni).toEqual({ mahnata_ugovorka: "Втори месец безплатно" });
  });
  it("„Предай на Ивайло“: известие с причината, а изпращането го маха от чакащите", async () => {
    const id = await chernova("ai_instalacia", "targovec", { dop_ugovorki: "Уговорка" });
    h.pisma.length = 0;
    ok(await baza.predai(tArgovec(), id));
    expect(red(id)).toMatchObject({ status: "chernova", chaka_sobstvenik_at: expect.any(String) });
    expect(h.pisma[0].text).toContain("уговорки");
    ok(await baza.izprati(SHEF, id, IZP));
    expect(red(id).chaka_sobstvenik_at).toBeNull();
    expect(tyalo()).toContain("копирай линка и го прати на клиента");
  });
  it("променена черновата, след като е прочетена, не тръгва", async () => {
    const id = await chernova("ai_instalacia", "targovec", { cena_neto: 100 });
    ok(await baza.predai(tArgovec(), id));
    red(id).updated_at = "2026-12-24T10:00:00.000Z";
    const versia = String(red(id).updated_at);
    ok(await baza.zapaziChernova(tArgovec(), { vid: "ai_instalacia", ...primerDanni(obrazec("ai_instalacia"), "targovec", { cena_neto: 50 }) }, id));
    expect(red(id).updated_at).not.toBe(versia);
    expect(await baza.izprati(SHEF, id, { ...IZP, versia })).toMatchObject({ ok: false, greshka: expect.stringContaining("променена") });
    expect(red(id).status).toBe("chernova");
    ok(await baza.izprati(SHEF, id, { ...IZP, versia: String(red(id).updated_at) }));
  });
  it("под минимума: търговецът нито изпраща, нито удължава; Ивайло може и двете", async () => {
    const id = await chernova("ai_instalacia", "targovec", { cena_neto: 100 });
    expect(await baza.izprati(tArgovec(), id, IZP)).toMatchObject({ ok: false, greshka: expect.stringContaining("само Ивайло") });
    expect(red(id).status).toBe("chernova");
    ok(await baza.izprati(SHEF, id, IZP));
    expect(red(id).status).toBe("izpraten");
    expect(await baza.udalzhi(tArgovec(), id)).toMatchObject({ ok: false, greshka: expect.stringContaining("само Ивайло") });
    ok(await baza.udalzhi(SHEF, id));
  });
  it("обещание в обхвата спира и изпращането, а не само формата", async () => {
    const id = await chernova("ai_instalacia", "targovec");
    (red(id).danni as { spisaci: Record<string, unknown[]> }).spisaci.obhvat = [{ kakvo: "Бонус", opisanie: "Безплатна поддръжка" }];
    expect(await baza.izprati(tArgovec(), id, IZP)).toMatchObject({ ok: false, greshka: expect.stringContaining("Обещанието „Бонус: Безплатна поддръжка“") });
  });
  it("за сутрешното писмо: брои само неподписаните с изтичащ линк", async () => {
    const id = await izpraten();
    const den = (n: number) => new Date(Date.parse(denSofia()) + n * 86_400_000).toISOString().slice(0, 10);
    for (const [n, broi] of [[-2, 0], [-1, 1], [0, 1], [2, 1], [3, 0]] as const) {
      red(id).valid_until = den(n);
      expect(await baza.broiIztichashti("p1"), String(n)).toBe(broi);
    }
    red(id).valid_until = den(1);
    expect(await baza.broiIztichashti("p2")).toBe(0);
    red(id).status = "podpisan";
    expect(await baza.broiIztichashti("p1")).toBe(0);
  });
});

it("линкът показва текста ограничено време след подписа", async () => {
  const { vizhdaTekst, posledenDenZaOtkaz } = await import("./status-rules");
  const d = { obrazec_vid: "sistema", status: "podpisan", valid_until: "2026-02-01", podpisan_at: "2026-01-05T10:00:00Z" } as const;
  expect(vizhdaTekst(d, "2026-02-04")).toBe(true);
  expect(vizhdaTekst(d, "2026-02-05")).toBe(false);
  expect(vizhdaTekst({ ...d, obrazec_vid: "akademia_fl" }, posledenDenZaOtkaz(d.podpisan_at))).toBe(true);
  const id = await podpisan();
  expect((await baza.dogovorZaKlienta(red(id).token))!.tekst).toBeTruthy();
  red(id).podpisan_at = "2026-01-05T10:00:00Z";
  expect(await baza.dogovorZaKlienta(red(id).token)).toMatchObject({ status: "podpisan", tekst: null, tekst_sha256: null });
  expect(await baza.kanonichenZaKlienta(red(id).token)).toBeNull();
});
