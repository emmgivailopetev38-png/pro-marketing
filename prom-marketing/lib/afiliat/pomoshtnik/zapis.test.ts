// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Afiliat } from "../baza";

type Red = Record<string, unknown>;
const h = vi.hoisted(() => ({
  redove: [] as Record<string, unknown>[],
  greshka: null as { message: string } | null,
  /** Пада само броенето след запис. */
  greshkaSledZapis: false,
  nad: vi.fn(() => false),
  tg: vi.fn(async () => true),
  pregled: vi.fn(),
  linkove: vi.fn(),
}));

/** Малка база в паметта, която говори като supabase-js, само с нужното за afiliat_vaprosi. */
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (tablica: string) => {
      if (tablica !== "afiliat_vaprosi") throw new Error(`чужда таблица: ${tablica}`);
      const f: ((r: Red) => boolean)[] = [];
      let vid = "select";
      let polya: Red = {};
      let broi = false;
      let ot = 0;
      let kray = Infinity;
      let red: string | null = null;
      const uslovie = (s: string) => (r: Red) => {
        const [k, ...o] = s.split(".");
        const op = o.join(".");
        return op === "is.null" ? r[k] == null : op === "not.is.null" ? r[k] != null : String(r[k]) === op.slice(3);
      };
      const izpalni = () => {
        if (h.greshka) return { data: null, count: null, error: h.greshka };
        if (vid === "insert") {
          const n: Red = { id: uid(h.redove.length + 1), created_at: new Date().toISOString(), afiliat_id: null, otgovor: null, otgovoren_at: null, vidyan_at: null, oshte: null, prateno: false, za_vsichki: false, reshen: false, ...polya };
          h.redove.push(n);
          return { data: [n], count: null, error: null };
        }
        if (broi && h.greshkaSledZapis && h.redove.length > 0) return { data: null, count: null, error: { message: "броят" } };
        const hit = h.redove.filter((r) => f.every((x) => x(r)));
        if (vid === "update") hit.forEach((r) => Object.assign(r, polya));
        if (vid === "delete") h.redove = h.redove.filter((r) => !hit.includes(r));
        if (red) hit.sort((x, y) => String(y[red as string]).localeCompare(String(x[red as string])));
        return { data: broi ? null : hit.slice(ot, kray), count: broi ? hit.length : null, error: null };
      };
      const q = {
        select: (_: string, o?: { head?: boolean }) => ((broi = !!o?.head), q),
        insert: (p: Red) => ((vid = "insert"), (polya = p), q),
        update: (p: Red) => ((vid = "update"), (polya = p), q),
        delete: () => ((vid = "delete"), q),
        eq: (k: string, v: unknown) => (f.push((r) => r[k] === v), q),
        is: (k: string, v: unknown) => (f.push((r) => (r[k] ?? null) === v), q),
        not: (k: string) => (f.push((r) => r[k] != null), q),
        in: (k: string, v: unknown[]) => (f.push((r) => v.includes(r[k])), q),
        gte: (k: string, v: string) => (f.push((r) => String(r[k]) >= v), q),
        lt: (k: string, v: string) => (f.push((r) => String(r[k]) < v), q),
        or: (s: string) => (f.push((r) => s.split(",").some((x) => uslovie(x)(r))), q),
        order: (k: string) => ((red ??= k), q),
        limit: (n: number) => ((kray = n), q),
        range: (a: number, b: number) => ((ot = a), (kray = b + 1), q),
        single: async () => {
          const r = izpalni();
          return { data: r.data?.[0] ?? null, error: r.error };
        },
        maybeSingle: () => q.single(),
        then: (ok: (v: unknown) => unknown, ne?: (e: unknown) => unknown) => Promise.resolve(izpalni()).then(ok, ne),
      };
      return q;
    },
  }),
}));
vi.mock("../limiti", () => ({ nadLimit: h.nad }));
vi.mock("../moyat", () => ({ moyatPregled: h.pregled }));
vi.mock("../baza", () => ({ CEL_PREZENTACIA: "/booking", ETIKET_PREZENTACIA: "Линк за среща", CEL_SRESHTA: "/chas", ETIKET_SRESHTA: "Линк за среща", linkoveSPrezentacia: h.linkove }));
vi.mock("@/lib/notifications/telegram", () => ({ sendTelegram: h.tg }));
vi.mock("@/lib/notifications/sobstvenik-imeil", () => ({ imeilDoSobstvenika: vi.fn() }));

const z = await import("./zapis");

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const A = { id: uid(900), full_name: "Мария Примерова", city: "Пловдив", phone: "+359888000111", test: false } as Afiliat;
const v = (o = {}) => ({ tekst: "колко получавам", tema: "kolko-poluchavam", tochki: 4.256, razbran: true, ...o });
const predi = (dni: number) => new Date(Date.now() - dni * 86_400_000).toISOString();
const red = (n: number, o: Red = {}): Red => ({ id: uid(n), afiliat_id: A.id, tekst: `въпрос ${n}`, tema: "x", razbran: false, prateno: false, otgovor: null, otgovoren_at: null, vidyan_at: null, za_vsichki: false, oshte: null, reshen: false, created_at: predi(1), afiliati: null, ...o });

beforeEach(() => {
  h.redove = [];
  h.greshka = null;
  h.greshkaSledZapis = false;
  vi.clearAllMocks();
  h.nad.mockReturnValue(false);
  h.tg.mockResolvedValue(true);
  h.linkove.mockResolvedValue([]);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("дневникът", () => {
  it("телефоните и имейлите не влизат", async () => {
    await z.zapishiVapros(A, v({ tekst: "  Иван 0888 123 456 и ivan@firma.bg как да го запиша " }), "1.1.1.1");
    expect(h.redove[0]).toMatchObject({ afiliat_id: A.id, tekst: "Иван [номер] и [имейл] как да го запиша", tochki: 4.26, razbran: true });
    expect(h.nad).toHaveBeenCalledWith(`pomoshtnik:${A.id}`, 60, 600_000);
  });

  it.each(["0888–123–456", "0888 - 123 - 456", "0888 – 123 – 456"])("и номер с раздалечени тирета: %s", async (t) => {
    await z.zapishiVapros(A, v({ tekst: `Иван ${t}` }), null);
    expect(h.redove[0].tekst).toBe("Иван [номер]");
  });

  it("празният текст не се записва, дългият и кривите стойности се режат", async () => {
    await z.zapishiVapros(A, v({ tekst: "  \n " }), null);
    expect(h.redove).toHaveLength(0);
    await z.zapishiVapros(A, v({ tekst: "🙂".repeat(900), tema: "т".repeat(200), tochki: Infinity }), null);
    expect(Array.from(String(h.redove[0].tekst))).toHaveLength(600);
    expect(h.redove[0]).toMatchObject({ tema: "т".repeat(80), tochki: 0 });
  });

  it("над лимита не се записва", async () => {
    h.nad.mockReturnValue(true);
    await z.zapishiVapros(A, v(), null);
    await z.zapishiVapros(null, v(), "2.2.2.2");
    expect(h.redove).toHaveLength(0);
    expect(h.nad).toHaveBeenLastCalledWith("pomoshtnik-gost:2.2.2.2", 12, 3_600_000);
  });

  it("гост: освен на час, има и дневен таван на адрес", async () => {
    await z.zapishiVapros(null, v(), "2.2.2.2");
    expect(h.nad.mock.calls).toEqual([["pomoshtnik-gost:2.2.2.2", 12, 3_600_000], ["pomoshtnik-gost-den:2.2.2.2", 30, 86_400_000]]);
    h.nad.mockReturnValueOnce(false).mockReturnValueOnce(true);
    await z.zapishiVapros(null, v(), "2.2.2.2");
    expect(h.redove).toHaveLength(1);
  });

  it("гост: до 400 реда за денонощие, старите не се броят", async () => {
    h.redove = [...Array.from({ length: 399 }, (_, i) => red(i, { afiliat_id: null, created_at: predi(0.5) })), red(500, { afiliat_id: null, created_at: predi(2) })];
    await z.zapishiVapros(null, v(), "2.2.2.2");
    expect(h.redove).toHaveLength(401);
    await z.zapishiVapros(null, v(), "2.2.2.2");
    expect(h.redove).toHaveLength(401);
  });
});

it("влязъл: до 200 реда за денонощие, чуждите и старите не се броят", async () => {
  h.redove = [...Array.from({ length: 199 }, (_, i) => red(i, { created_at: predi(0.5) })), red(500, { created_at: predi(2) }), red(501, { afiliat_id: uid(901) })];
  await z.zapishiVapros(A, v(), null);
  expect(h.redove).toHaveLength(202);
  await z.zapishiVapros(A, v(), null);
  expect(h.redove).toHaveLength(202);
});

describe("„Прати на Ивайло“", () => {
  it("кратък текст → грешка без запис", async () => {
    expect(await z.pratiNaIvailo(A, " ок ")).toEqual({ ok: false, greshka: "Напиши въпроса с няколко думи." });
    expect(h.redove).toHaveLength(0);
  });

  it("най-много 5 за 24 часа", async () => {
    h.redove = Array.from({ length: 5 }, (_, i) => red(i, { prateno: true, created_at: predi(0.1) }));
    expect(await z.pratiNaIvailo(A, "мога ли в Гърция")).toMatchObject({ ok: false, greshka: expect.stringContaining("Днес вече прати 5 въпроса") });
    expect(h.tg).not.toHaveBeenCalled();
    h.redove[0].created_at = predi(1.1);
    expect(await z.pratiNaIvailo(A, "мога ли в Гърция")).toEqual({ ok: true });
  });

  it.each([0, 3, 4])("успоредни заявки не минават над 5, при вече пратени %i", async (veche) => {
    const chuzhd = red(800, { afiliat_id: uid(901), prateno: true, created_at: predi(0.1) });
    h.redove = [chuzhd, ...Array.from({ length: veche }, (_, i) => red(700 + i, { prateno: true, created_at: predi(0.1) }))];
    const r = await Promise.all(Array.from({ length: 10 }, (_, i) => z.pratiNaIvailo(A, `мога ли в Гърция ${i}`)));
    const minali = r.filter((x) => x.ok).length;
    const negovi = h.redove.filter((x) => x.afiliat_id === A.id && x.prateno);
    expect(negovi.length).toBeLessThanOrEqual(5);
    expect(negovi).toHaveLength(veche + minali);
    expect(h.tg).toHaveBeenCalledTimes(minali);
    expect(h.redove).toContain(chuzhd);
    // Отказаните не са изяли деня: следващият сам минава.
    expect(await z.pratiNaIvailo(A, "а в Румъния може ли")).toEqual({ ok: true });
  });

  it("падне ли броенето след записа, нищо не тръгва и редът не остава", async () => {
    h.greshkaSledZapis = true;
    expect(await z.pratiNaIvailo(A, "мога ли в Гърция")).toMatchObject({ ok: false, greshka: expect.stringContaining("не тръгна") });
    expect(h.redove).toHaveLength(0);
    expect(h.tg).not.toHaveBeenCalled();
  });

  it("записва скрития текст, а Telegram носи пълния", async () => {
    expect(await z.pratiNaIvailo(A, "Иван <шефът> 0888 123 456 вече ваш ли е")).toEqual({ ok: true });
    expect(h.redove[0]).toMatchObject({ prateno: true, razbran: false, tema: "prateno", tekst: "Иван <шефът> [номер] вече ваш ли е" });
    const [tekst, opts] = h.tg.mock.calls[0] as unknown as [string, { buttons: { url: string }[]; puls: { tekst: string } }];
    expect(tekst).toContain("Иван &lt;шефът&gt; 0888 123 456 вече ваш ли е");
    expect(tekst).toContain("Мария Примерова · Пловдив · +359888000111");
    expect(opts.buttons).toEqual([{ text: "Отговори", url: `https://promarketing.pw/admin/afiliati#vapros-${uid(1)}` }]);
    expect(opts.puls).toEqual({ tekst: "Нов въпрос от афилиейт. Виж „Афилиейти“." });
  });

  it("IBAN и ЕГН не стигат до Telegram, телефонът на клиента остава", async () => {
    await z.pratiNaIvailo(A, "Иван 0888 123 456, сметка BG 80 BNBG 9661 1020 3456 78, ЕГН 800101 4509");
    const [tekst] = h.tg.mock.calls[0] as unknown as [string];
    expect(tekst).toContain("Иван 0888 123 456, сметка [сметка], ЕГН [номер]");
    expect(tekst).not.toMatch(/BNBG|4509/);
    expect(h.redove[0].tekst).toBe("Иван [номер], сметка [сметка], ЕГН [номер]");
  });

  it("пробният профил е отбелязан; падне ли Telegram, въпросът пак чака в админа", async () => {
    h.tg.mockRejectedValue(new Error("няма мрежа"));
    expect(await z.pratiNaIvailo({ ...A, test: true }, "как да пиша на фирма")).toEqual({ ok: true });
    expect((h.tg.mock.calls[0] as unknown as [string])[0]).toMatch(/^🧪 /);
    expect(h.redove).toHaveLength(1);
  });
});

describe("зареждането", () => {
  const link = (cel: string, kod: string, clicks: number, etiket = "") => ({ cel, kod, clicks, etiket });
  const LINKOVE = [link("/", "nachalo", 3), link("/booking", "grupata", 1, "Група"), link("/booking", "sreshta", 2, "Линк за среща")];

  it("гост: без профил, но с допълненията", async () => {
    h.redove = [red(1, { za_vsichki: true, otgovor: "Да.", otgovoren_at: predi(1), oshte: "първо\n\n второ " }), red(2, { za_vsichki: true })];
    const r = await z.zaredi(null);
    expect(r.profil).toBe("gost");
    expect(r.kontekst).toMatchObject({ vlyazal: false, chisla: null });
    expect(r.dopalnenia).toEqual([{ id: uid(1), vapros: "въпрос 1", oshte: ["първо", "второ"], otgovor: "Да." }]);
    expect(r.novi).toEqual([]);
    expect(r.otgovoreni).toEqual([]);
    expect(h.pregled).not.toHaveBeenCalled();
  });

  it("влязъл: името, линковете, числата и новите отговори", async () => {
    const kl = (ime: string, status: string, suma: number | null = null) => ({ ime, status, statusTekst: `(${status})`, komisiona: suma == null ? null : { suma }, telefon: "0888123456" });
    h.pregled.mockResolvedValue({ klienti: [kl("Иван П.", "zatvoren", 250), ...Array.from({ length: 9 }, () => kl("Х", "chaka"))], vPregovori: 1, smetka: { nachisleno: 250, izplateno: 100, zaIzplashtane: 150, utochnyavat: 0 }, dvizhenia: [], linkove: LINKOVE });
    h.redove = [red(1, { prateno: true, otgovor: "Може." }), red(2, { prateno: true, otgovor: "Видян.", vidyan_at: predi(0) }), red(3, { prateno: true, otgovor: "Чужд.", afiliat_id: uid(901) })];
    const r = await z.zaredi(A);
    expect(r.kontekst).toMatchObject({ vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: "https://promarketing.pw/r/sreshta", linkNachalo: "https://promarketing.pw/r/nachalo" });
    expect(r.kontekst.linkSreshta).toBeNull();
    expect(r.kontekst.chisla).toMatchObject({ klienti: 10, vPregovori: 1, zatvoreni: 1, procent: 10, nachisleno: 250, izplateno: 100, zaIzplashtane: 150, linkove: 3, klikove: 6 });
    expect(r.kontekst.chisla?.posledni).toHaveLength(8);
    expect(r.kontekst.chisla?.posledni[0]).toEqual({ ime: "Иван П.", status: "(zatvoren)", vid: "zatvoren", komisiona: 250 });
    expect(r.profil).toBe(A.id);
    expect(r.novi).toEqual([{ id: uid(1), vapros: "въпрос 1", otgovor: "Може." }]);
    expect(await z.noviOtgovoriNa(A.id)).toEqual([uid(1)]);
  });

  it("вече видените отговори се четат пак: само неговите, до 14 дни, най-много 5, новите първи", async () => {
    h.pregled.mockResolvedValue(null);
    const otg = (n: number, dni: number, o: Red = {}) => red(n, { prateno: true, otgovor: `отговор ${n}`, otgovoren_at: predi(dni), vidyan_at: predi(0), ...o });
    h.redove = [otg(1, 2), otg(2, 1), otg(3, 13.9), otg(4, 14.1), otg(5, 0.5, { afiliat_id: uid(901) }), otg(6, 0.5, { afiliat_id: null }), red(7, { prateno: true })];
    const r = await z.zaredi(A);
    expect(r.novi).toEqual([]);
    expect(r.otgovoreni.map((x) => x.id)).toEqual([uid(2), uid(1), uid(3)]);
    expect(r.otgovoreni[0]).toEqual({ id: uid(2), vapros: "въпрос 2", otgovor: "отговор 2" });
    h.redove = Array.from({ length: 8 }, (_, i) => otg(i + 1, i + 1));
    expect((await z.zaredi(A)).otgovoreni.map((x) => x.id)).toEqual([1, 2, 3, 4, 5].map(uid));
    expect((await z.zaredi({ ...A, id: uid(901) })).otgovoreni).toEqual([]);
    expect((await z.zaredi(null)).otgovoreni).toEqual([]);
  });

  it("след 4 затворени следващата е на 12 %", async () => {
    h.pregled.mockResolvedValue({ klienti: Array.from({ length: 4 }, () => ({ status: "zatvoren" })), vPregovori: 0, smetka: {}, linkove: [] });
    expect((await z.zaredi(A)).kontekst.chisla?.procent).toBe(12);
  });

  it("линкът за среща: готовият печели пред друг към календара", async () => {
    h.pregled.mockResolvedValue({ klienti: [], vPregovori: 0, smetka: {}, linkove: [link("/chas", "grupa", 0, "Група"), link("/chas", "gotoviya", 0, "Линк за среща")] });
    expect((await z.zaredi(A)).kontekst.linkSreshta).toBe("https://promarketing.pw/r/gotoviya");
  });

  it("падне ли прегледът, линковете остават, а числата са null", async () => {
    h.pregled.mockRejectedValue(new Error("базата"));
    h.linkove.mockResolvedValue(LINKOVE);
    expect((await z.zaredi(A)).kontekst).toMatchObject({ chisla: null, linkPrezentacia: "https://promarketing.pw/r/sreshta" });
  });

  it("видените: само неговите", async () => {
    h.redove = [red(1, { prateno: true, otgovor: "а" }), red(2, { prateno: true, otgovor: "б", afiliat_id: uid(901) })];
    await z.otbelezhiVidyani(A, [uid(1), uid(2), "не-е-id"]);
    expect(h.redove.map((r) => !!r.vidyan_at)).toEqual([true, false]);
  });
});

it("липсваща таблица: нищо не хвърля", async () => {
  h.greshka = { message: 'relation "afiliat_vaprosi" does not exist' };
  h.pregled.mockRejectedValue(new Error("базата"));
  await z.zapishiVapros(A, v(), null);
  await z.zapishiVapros(null, v(), null);
  await z.otbelezhiVidyani(A, [uid(1)]);
  expect(await z.zaredi(null)).toMatchObject({ dopalnenia: [], novi: [] });
  expect(await z.zaredi(A)).toMatchObject({ dopalnenia: [], novi: [], kontekst: { ime: "Мария", chisla: null } });
  expect(await z.noviOtgovoriNa(A.id)).toEqual([]);
  expect(await z.pratiNaIvailo(A, "мога ли в Гърция")).toMatchObject({ ok: false });
  expect(await z.vaprosiZaAdmina()).toMatchObject({ zaredeni: false, chakashti: [] });
  expect(await z.otgovoriNaVapros(uid(1), { otgovor: "Да", zaVsichki: true, oshte: "", tekst: "въпрос" })).toMatchObject({ ok: false });
  await expect(z.pochistiVaprosi()).resolves.toBeUndefined();
  expect(await z.otmetniVapros(uid(1))).toBe(false);
});

describe("админът", () => {
  it("списъците и най-питаните теми", async () => {
    h.redove = [
      red(1, { prateno: true, afiliati: { full_name: "Мария", city: "Пловдив", test: false } }),
      red(2, { tema: "ceni" }),
      red(3, { tema: "ceni", razbran: true }),
      red(4, { tema: "taksi", razbran: true }),
      red(5, { reshen: true, za_vsichki: true, otgovor: "Да." }),
      red(6, { created_at: predi(70) }),
    ];
    const r = await z.vaprosiZaAdmina();
    expect(r.chakashti.map((x) => x.koi)).toEqual(["Мария · Пловдив"]);
    expect(r.nerazbrani).toMatchObject([{ id: uid(2), koi: "гост" }]);
    expect(r.temi[0]).toEqual({ tema: "ceni", broi: 2 });
    expect(r.dopalnenia).toEqual([expect.objectContaining({ id: uid(5), otgovor: "Да.", oshte: "" })]);
  });

  it("чистенето: старото си отива, допълнението остава без профил, невиденият отговор чака", async () => {
    const st = { created_at: predi(181) };
    h.redove = [red(1, st), red(2, { ...st, za_vsichki: true, otgovor: "Да." }), red(3, { ...st, prateno: true, otgovor: "Чака те." }), red(4, { ...st, prateno: true, otgovor: "Видян.", vidyan_at: predi(170) }), red(5), red(6, { ...st, prateno: true, otgovor: "Профилът е изтрит.", afiliat_id: null })];
    await z.pochistiVaprosi();
    expect(h.redove.map((r) => [r.id, r.afiliat_id])).toEqual([[uid(2), null], [uid(3), A.id], [uid(5), A.id]]);
  });

  it("отговорът: важи за всички, личен и без адресат", async () => {
    h.redove = [red(1), red(2, { prateno: true })];
    expect(await z.otgovoriNaVapros(uid(1), { otgovor: " Да. ", zaVsichki: true, oshte: " а \n\nб", tekst: "въпрос 1" })).toEqual({ ok: true });
    expect(h.redove[0]).toMatchObject({ otgovor: "Да.", za_vsichki: true, oshte: "а\nб", reshen: true });
    expect(await z.otgovoriNaVapros(uid(2), { otgovor: "Само за теб", zaVsichki: false, oshte: "", tekst: "друго" })).toEqual({ ok: true });
    expect(h.redove[1].tekst).toBe("въпрос 2");
    await z.mahniDopalnenie(uid(1));
    expect(h.redove[0].za_vsichki).toBe(false);
    expect(await z.otgovoriNaVapros(uid(1), { otgovor: "Да.", zaVsichki: false, oshte: "", tekst: "" })).toMatchObject({ ok: false });
    expect(await z.otgovoriNaVapros(uid(2), { otgovor: "  ", zaVsichki: true, oshte: "", tekst: "х" })).toMatchObject({ ok: false, greshka: "Напиши отговора." });
  });

  it("„за всички“: до другите стига само изчистеният въпрос, оригиналът не остава в базата", async () => {
    h.redove = [red(1, { tekst: "Иван Петров от Автосвят даде 3 000 €, колко взимам" })];
    expect(await z.otgovoriNaVapros(uid(1), { otgovor: "10 %.", zaVsichki: true, oshte: "", tekst: " \n " })).toMatchObject({ ok: false });
    expect(h.redove[0].otgovor).toBeNull();
    await z.otgovoriNaVapros(uid(1), { otgovor: "10 %.", zaVsichki: true, oshte: "", tekst: "Колко взимам от сделка, 0888 123 456" });
    expect((await z.zaredi(null)).dopalnenia).toEqual([{ id: uid(1), vapros: "Колко взимам от сделка, [номер]", oshte: [], otgovor: "10 %." }]);
    expect(JSON.stringify(h.redove)).not.toMatch(/Иван|Автосвят|3 000/);
  });
});
