// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  chistZapisUrl,
  demoPathEkipOk,
  demoPathPartnyorOk,
  dobaviKamZadanie,
  prehodOk,
  slozhiLink,
  validirajZadanie,
  zaseednala,
  ZADANIE_MAX,
} from "./zayavki-rules";

describe("заданието за демото", () => {
  it("приема 20 до 6000 знака и чисти празното около него", () => {
    const r = validirajZadanie("   Иска онлайн записване и напомняния.  ");
    expect(r).toEqual({ ok: true, text: "Иска онлайн записване и напомняния." });
  });
  it("отказва под 20 знака с ясна грешка", () => {
    const r = validirajZadanie("искам демо");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.greshka).toMatch(/20 знака/);
  });
  it("отказва над 6000 знака", () => {
    const r = validirajZadanie("а".repeat(ZADANIE_MAX + 1));
    expect(r.ok).toBe(false);
  });
  it("не е текст → отказ", () => {
    expect(validirajZadanie(null).ok).toBe(false);
  });
});

describe("линкът към записа", () => {
  it("празно е позволено (няма запис)", () => {
    expect(chistZapisUrl("  ")).toEqual({ ok: true, url: null });
    expect(chistZapisUrl(undefined)).toEqual({ ok: true, url: null });
  });
  it("приема познатите услуги, и поддомейни", () => {
    for (const u of [
      "https://fathom.video/calls/123",
      "https://drive.google.com/file/d/x/view",
      "https://www.loom.com/share/abc",
      "https://app.tldv.io/meetings/1",
      "https://app.fireflies.ai/view/x",
      "https://us02web.zoom.us/rec/share/x",
      "https://app.read.ai/analytics/meetings/x",
      "https://otter.ai/u/x",
    ]) {
      expect(chistZapisUrl(u)).toEqual({ ok: true, url: u });
    }
  });
  it("отказва чужд домейн, http без s към чуждо и не-http схеми", () => {
    const a = chistZapisUrl("https://example.com/video");
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.greshka).toMatch(/Fathom/);
    expect(chistZapisUrl("javascript:alert(1)").ok).toBe(false);
    expect(chistZapisUrl("ftp://fathom.video/x").ok).toBe(false);
    expect(chistZapisUrl("https://fathom.video.evil.com/x").ok).toBe(false);
    expect(chistZapisUrl("https://evilfathom.video/x").ok).toBe(false);
  });
  it("приема и http към позната услуга", () => {
    expect(chistZapisUrl("http://fathom.video/x").ok).toBe(true);
  });
});

describe("пътят на готовото демо", () => {
  it("екип: само /demo/…, малки букви, цифри и тирета", () => {
    expect(demoPathEkipOk("/demo/patronazh/milen")).toBe(true);
    expect(demoPathEkipOk("/demo/imoti")).toBe(true);
    expect(demoPathEkipOk("/demo/Imoti")).toBe(false);
    expect(demoPathEkipOk("/demo/")).toBe(false);
    expect(demoPathEkipOk("/demo/a/../b")).toBe(false);
    expect(demoPathEkipOk("/t/kamelia/demo/nish")).toBe(false);
    expect(demoPathEkipOk("https://promarketing.pw/demo/x")).toBe(false);
    expect(demoPathEkipOk("/demo/x?k=1")).toBe(false);
  });
  it("партньор: само /t/<неговия slug>/demo/<едно име>", () => {
    expect(demoPathPartnyorOk("/t/kamelia/demo/nish", "kamelia")).toBe(true);
    expect(demoPathPartnyorOk("/t/drug/demo/nish", "kamelia")).toBe(false);
    expect(demoPathPartnyorOk("/t/kamelia/demo/nish/oshte", "kamelia")).toBe(false);
    expect(demoPathPartnyorOk("/demo/nish", "kamelia")).toBe(false);
    expect(demoPathPartnyorOk("/t/kamelia/demo/nish", "ka.*")).toBe(false);
  });
});

describe("преходите на статуса", () => {
  it("строителят: nova → v_rabota → gotovo | problem", () => {
    expect(prehodOk("nova", "v_rabota", "stroitel")).toBe(true);
    expect(prehodOk("v_rabota", "gotovo", "stroitel")).toBe(true);
    expect(prehodOk("v_rabota", "problem", "stroitel")).toBe(true);
    expect(prehodOk("nova", "gotovo", "stroitel")).toBe(false);
  });
  it("търговецът допълва problem → nova и отказва nova | problem", () => {
    expect(prehodOk("problem", "nova", "targovec")).toBe(true);
    expect(prehodOk("nova", "otkazana", "targovec")).toBe(true);
    expect(prehodOk("problem", "otkazana", "targovec")).toBe(true);
    expect(prehodOk("v_rabota", "otkazana", "targovec")).toBe(false);
    expect(prehodOk("nova", "v_rabota", "targovec")).toBe(false);
  });
  it("Ивайло може да отказва", () => {
    expect(prehodOk("nova", "otkazana", "ivailo")).toBe(true);
    expect(prehodOk("problem", "otkazana", "ivailo")).toBe(true);
  });
  it("готово е крайно — поправките са нова поръчка", () => {
    for (const kam of ["nova", "v_rabota", "problem", "otkazana"] as const) {
      for (const koi of ["stroitel", "targovec", "ivailo"] as const) expect(prehodOk("gotovo", kam, koi)).toBe(false);
    }
  });
  it("отказаната не се връща", () => {
    expect(prehodOk("otkazana", "nova", "targovec")).toBe(false);
  });
});

describe("заседнала поръчка", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  it("v_rabota, взета преди повече от 3 часа", () => {
    expect(zaseednala({ status: "v_rabota", vzeta_at: "2026-12-17T08:59:00Z" }, now)).toBe(true);
  });
  it("v_rabota от по-малко от 3 часа не е", () => {
    expect(zaseednala({ status: "v_rabota", vzeta_at: "2026-12-17T09:30:00Z" }, now)).toBe(false);
  });
  it("v_rabota без vzeta_at е заседнала; друг статус никога", () => {
    expect(zaseednala({ status: "v_rabota", vzeta_at: null }, now)).toBe(true);
    expect(zaseednala({ status: "nova", vzeta_at: "2026-12-01T00:00:00Z" }, now)).toBe(false);
  });
});

describe("допълване на заданието", () => {
  const now = new Date("2026-12-17T13:05:00Z");
  it("добавя ред с дата, час (София) и име", () => {
    const r = dobaviKamZadanie("Старото задание е тук и е достатъчно дълго.", "  и иска още Viber бот ", "Георги", now);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.text).toBe("Старото задание е тук и е достатъчно дълго.\n\n— Добавено 17.12.2026, 15:05 от Георги: и иска още Viber бот");
    }
  });
  it("празна добавка → отказ", () => {
    expect(dobaviKamZadanie("x".repeat(30), "   ", "Г", now).ok).toBe(false);
  });
  it("над 6000 знака общо → отказ", () => {
    expect(dobaviKamZadanie("x".repeat(5990), "още малко текст", "Г", now).ok).toBe(false);
  });
});

describe("{LINK} в съобщението за клиента", () => {
  it("заменя всяко {LINK} с личния линк", () => {
    expect(slozhiLink("Ето демото: {LINK}\nПак: {LINK}", "https://promarketing.pw/demo/x?k=ab12cd34")).toBe(
      "Ето демото: https://promarketing.pw/demo/x?k=ab12cd34\nПак: https://promarketing.pw/demo/x?k=ab12cd34"
    );
  });
  it("без {LINK} текстът остава същият; празно → празно", () => {
    expect(slozhiLink("Здравей!", "https://x")).toBe("Здравей!");
    expect(slozhiLink(null, "https://x")).toBe("");
  });
  it("линк със специални знаци за replace ($&) не чупи текста", () => {
    expect(slozhiLink("а {LINK}", "https://x/$&")).toBe("а https://x/$&");
  });
});
