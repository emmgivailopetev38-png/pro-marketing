import { describe, expect, it } from "vitest";
import {
  fmtDen,
  fmtDenChas,
  fmtPalno,
  fmtProdalzhitelnost,
  mesecIme,
  mesecKluch,
  mozheDaRedaktira,
  otReda,
  poMeseci,
  proveriOperativka,
  proveriZapisLink,
  razberiResheniya,
  razberiUchastnici,
  razberiZadachi,
  resheniyaKamTekst,
  tarsi,
  zadachiKamTekst,
  zaglavieZa,
  type Operativka,
} from "./operativki-rules";
import type { TeamRole } from "./types";

const chlen = (role: TeamRole, org: string | null = null, modules?: Record<string, boolean>) =>
  ({ kind: "member", member: { role, org, permissions: modules ? { modules } : null } }) as const;

describe("proveriZapisLink", () => {
  it("приема Fathom и казва откъде е", () => {
    const r = proveriZapisLink("https://fathom.video/share/abc123");
    expect(r).toEqual({ ok: true, value: { url: "https://fathom.video/share/abc123", izvor: "Fathom", preduprezhdenie: null } });
  });
  it("приема Meet, Drive, Zoom, Loom, YouTube без предупреждение", () => {
    for (const u of [
      "https://meet.google.com/abc-defg-hij",
      "https://drive.google.com/file/d/1/view",
      "https://us02web.zoom.us/rec/share/x",
      "https://www.loom.com/share/x",
      "https://www.youtube.com/watch?v=x",
      "https://youtu.be/x",
    ]) {
      const r = proveriZapisLink(u);
      expect(r.ok && r.value.preduprezhdenie).toBe(null);
    }
  });
  it("непознат домейн: приема, но предупреждава", () => {
    const r = proveriZapisLink("https://example.com/zapis");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.izvor).toBe(null);
      expect(r.value.preduprezhdenie).toMatch(/Провери дали се отваря/);
    }
  });
  it("само https", () => {
    expect(proveriZapisLink("http://fathom.video/share/x")).toEqual({ ok: false, error: "Само линкове с https://" });
    expect(proveriZapisLink("fathom.video/share/x").ok).toBe(false);
    expect(proveriZapisLink("").ok).toBe(false);
  });
  it("отказва обвити линкове през Google", () => {
    const r = proveriZapisLink("https://www.google.com/url?q=https://fathom.video/share/x&sa=D");
    expect(r).toEqual({ ok: false, error: "Това е обвит линк. Постави линка направо от Fathom." });
    expect(proveriZapisLink("https://google.bg/url?q=x").ok).toBe(false);
  });
  it("линкът се пази точно както е", () => {
    const u = "https://fathom.video/calls/123?tab=summary#t=10";
    const r = proveriZapisLink(`  ${u}  `);
    expect(r.ok && r.value.url).toBe(u);
  });
  it("интервал в линка — отказ", () => {
    expect(proveriZapisLink("https://fathom.video/share/a b").ok).toBe(false);
  });
});

describe("редовете от формата", () => {
  it("решенията — по едно на ред, без точките и празните", () => {
    expect(razberiResheniya("- Звъним до 15 мин\n\n• Бележка в картона\n2. Петък без срещи\n   ")).toEqual([
      "Звъним до 15 мин",
      "Бележка в картона",
      "Петък без срещи",
    ]);
  });
  it("задачите „Кой: какво“", () => {
    expect(razberiZadachi("Георги: звъни на новите до 12:00\nСезер - пише бележките\nОбщо за всички")).toEqual([
      { who: "Георги", what: "звъни на новите до 12:00" },
      { who: "Сезер", what: "пише бележките" },
      { who: "", what: "Общо за всички" },
    ]);
  });
  it("часът в задачата не става име", () => {
    expect(razberiZadachi("Пращаме офертата до 10:00")).toEqual([{ who: "", what: "Пращаме офертата до 10:00" }]);
  });
  it("дълго „име“ преди двоеточието е част от задачата", () => {
    expect(razberiZadachi("Всеки ден след обяда проверяваме: опашката")[0].who).toBe("");
  });
  it("обратно в текст за „Поправи“", () => {
    const t = [
      { who: "Тео", what: "оферта" },
      { who: "", what: "общо" },
    ];
    expect(zadachiKamTekst(t)).toBe("Тео: оферта\nобщо");
    expect(razberiZadachi(zadachiKamTekst(t))).toEqual(t);
    expect(resheniyaKamTekst(["а", "б"])).toBe("а\nб");
  });
  it("участниците — със запетая, без повторения", () => {
    expect(razberiUchastnici("Рей, Георги,  георги\nТео;")).toEqual(["Рей", "Георги", "Тео"]);
  });
});

describe("датите (София)", () => {
  // 11.12.2026 е петък; зимата е +2
  const iso = "2026-12-11T08:30:00.000Z";
  it("кратко и пълно", () => {
    expect(fmtDen(iso)).toBe("пт, 11.12");
    expect(fmtDenChas(iso)).toBe("пт, 11.12 · 10:30");
    expect(fmtPalno(iso)).toBe("петък, 11 декември 2026 · 10:30");
    expect(zaglavieZa(iso)).toBe("Оперативка · пт, 11.12");
  });
  it("полунощ в София е вече следващият ден", () => {
    expect(fmtDen("2026-11-30T22:30:00.000Z")).toBe("вт, 01.12");
    expect(mesecKluch("2026-11-30T22:30:00.000Z")).toBe("2026-12");
  });
  it("продължителността", () => {
    expect(fmtProdalzhitelnost(45)).toBe("45 мин");
    expect(fmtProdalzhitelnost(80)).toBe("1 ч 20 мин");
    expect(fmtProdalzhitelnost(120)).toBe("2 ч");
    expect(fmtProdalzhitelnost(null)).toBe("");
  });
  it("месецът", () => {
    expect(mesecIme("2026-12")).toBe("декември 2026");
  });
});

const op = (id: string, heldAt: string, extra: Partial<Operativka> = {}): Operativka => ({
  id,
  heldAt,
  title: `Оперативка ${id}`,
  recordingUrl: "https://fathom.video/share/x",
  durationMin: 30,
  summary: null,
  decisions: [],
  tasks: [],
  participants: [],
  source: "manual",
  hidden: false,
  createdBy: null,
  ...extra,
});

describe("групиране и търсене", () => {
  const list = [
    op("a", "2026-11-28T08:00:00.000Z"),
    op("b", "2026-12-11T08:00:00.000Z", { decisions: ["Звъним до 15 минути"] }),
    op("c", "2026-12-09T08:00:00.000Z", { tasks: [{ who: "Тео", what: "офертата за хотела" }], participants: ["Рей"] }),
  ];
  it("по месеци, най-новото отгоре", () => {
    const g = poMeseci(list);
    expect(g.map((x) => x.kluch)).toEqual(["2026-12", "2026-11"]);
    expect(g[0].items.map((x) => x.id)).toEqual(["b", "c"]);
    expect(g[0].ime).toBe("декември 2026");
  });
  it("търси в решения, задачи и участници, без значение главни/малки", () => {
    expect(tarsi(list, "звъним").map((x) => x.id)).toEqual(["b"]);
    expect(tarsi(list, "ТЕО хотела").map((x) => x.id)).toEqual(["c"]);
    expect(tarsi(list, "рей").map((x) => x.id)).toEqual(["c"]);
    expect(tarsi(list, "  ")).toHaveLength(3);
    expect(tarsi(list, "няма-такова")).toEqual([]);
  });
});

describe("кой пише", () => {
  it("собственикът и мениджърът", () => {
    expect(mozheDaRedaktira({ kind: "owner" })).toBe(true);
    expect(mozheDaRedaktira(chlen("manager", "revstream"))).toBe(true);
  });
  it("сетърът и клоузърът само гледат", () => {
    expect(mozheDaRedaktira(chlen("setter"))).toBe(false);
    expect(mozheDaRedaktira(chlen("sales"))).toBe(false);
  });
  it("консултантът, напомнянията, изпълнението — не", () => {
    expect(mozheDaRedaktira(chlen("manager", "konsultant"))).toBe(false);
    expect(mozheDaRedaktira(chlen("napomnyane"))).toBe(false);
    expect(mozheDaRedaktira(chlen("delivery", null, { operativki: true }))).toBe(false);
  });
  it("мениджър с изключен модул — не", () => {
    expect(mozheDaRedaktira(chlen("manager", null, { operativki: false }))).toBe(false);
  });
  it("без човек — не", () => {
    expect(mozheDaRedaktira(null)).toBe(false);
  });
});

describe("proveriOperativka", () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  it("само линкът: датата е сега, заглавието се слага само", () => {
    const r = proveriOperativka({ url: "https://fathom.video/share/x" }, now);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.heldAt).toBe(now.toISOString());
      expect(r.value.title).toBe("Оперативка · пт, 11.12");
      expect(r.value.durationMin).toBe(null);
      expect(r.value.decisions).toEqual([]);
    }
  });
  it("софийският час става UTC", () => {
    const r = proveriOperativka({ url: "https://fathom.video/share/x", koga: "2026-12-10T10:30", duration: "35", tasks: "Тео: оферта" }, now);
    expect(r.ok && r.value.heldAt).toBe("2026-12-10T08:30:00.000Z");
    expect(r.ok && r.value.durationMin).toBe(35);
    expect(r.ok && r.value.tasks).toEqual([{ who: "Тео", what: "оферта" }]);
  });
  it("грешки: линк, бъдеще, продължителност", () => {
    expect(proveriOperativka({ url: "" }, now).ok).toBe(false);
    expect(proveriOperativka({ url: "https://fathom.video/x", koga: "2027-01-10T10:00" }, now)).toEqual({
      ok: false,
      error: "Датата е в бъдещето. Оперативката трябва вече да е минала.",
    });
    expect(proveriOperativka({ url: "https://fathom.video/x", duration: "0" }, now).ok).toBe(false);
    expect(proveriOperativka({ url: "https://fathom.video/x", koga: "вчера" }, now).ok).toBe(false);
  });
  it("непознат домейн минава с предупреждение", () => {
    const r = proveriOperativka({ url: "https://example.com/z" }, now);
    expect(r.ok && r.value.preduprezhdenie).toMatch(/Провери/);
  });
});

describe("otReda", () => {
  it("чете реда, а развален jsonb не чупи екрана", () => {
    const o = otReda({
      id: "1",
      held_at: "2026-12-11T08:00:00+00:00",
      title: "",
      recording_url: "https://fathom.video/share/x",
      duration_min: 30,
      summary: " ",
      decisions: ["а", 5, ""],
      tasks: [{ who: "Тео", what: "оферта" }, "общо", { who: "x" }, null],
      participants: null,
      source: "fathom",
      hidden: false,
      created_by: "Рей",
    });
    expect(o).toMatchObject({
      title: "Оперативка · пт, 11.12",
      summary: null,
      decisions: ["а"],
      tasks: [
        { who: "Тео", what: "оферта" },
        { who: "", what: "общо" },
      ],
      participants: [],
      source: "fathom",
    });
  });
  it("без линк с https — пропуска се", () => {
    expect(otReda({ id: "1", held_at: "2026-12-11T08:00:00Z", recording_url: "javascript:alert(1)" })).toBe(null);
  });
});

describe("оперативка без видео запис (само записките)", () => {
  const sega = new Date("2026-12-11T12:00:00Z");
  it("без линк и без записки — иска линка", () => {
    const r = proveriOperativka({ url: "", koga: "2026-12-07T11:14" }, sega);
    expect(r.ok).toBe(false);
  });
  it("без линк, но с резюме — приема се, линкът е null", () => {
    const r = proveriOperativka({ url: " ", koga: "2026-12-07T11:14", summary: "Говорихме за CRM-а." }, sega);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.recordingUrl).toBe(null);
  });
  it("без линк, само с решения — приема се", () => {
    const r = proveriOperativka({ url: "", koga: "2026-12-07T11:14", decisions: "CRM-ът остава наш" }, sega);
    expect(r.ok).toBe(true);
  });
  it("счупен линк си остава грешка, и да има резюме", () => {
    const r = proveriOperativka({ url: "http://fathom.video/share/x", koga: "2026-12-07T11:14", summary: "x" }, sega);
    expect(r.ok).toBe(false);
  });
  it("ред от базата без линк се показва (recordingUrl = null)", () => {
    const o = otReda({ id: "1", held_at: "2026-12-07T09:14:00Z", recording_url: null, title: "Оперативка" });
    expect(o?.recordingUrl).toBe(null);
  });
});
