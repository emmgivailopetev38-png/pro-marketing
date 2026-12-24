// Границата за грешки работи само в браузър, затова тук таблото се рисува в DOM (jsdom), а не като текст.
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { narediModel, type TabloModel } from "@/lib/admin/tablo/model";
import { primerniDanni } from "@/lib/admin/tablo/primer.fixture";
import { Tablo } from "./Tablo";

beforeAll(() => {
  // jsdom няма тези три неща от браузъра, а реката ги ползва (движение, размер, видима ли е).
  window.matchMedia ??= ((media: string) => ({
    matches: false, media, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  class Nabludatel {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  globalThis.ResizeObserver ??= Nabludatel as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver ??= Nabludatel as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Всеки адрес от старото табло. */
const STARI = [
  "/admin/accounting", "/admin/ads", "/admin/bookings", "/admin/chatbots", "/admin/clients", "/admin/deck", "/admin/demo", "/admin/documents", "/admin/email",
  "/admin/expenses", "/admin/follow-up", "/admin/gps", "/admin/invoices", "/admin/konversii", "/admin/leads", "/admin/manual-review", "/admin/meta-ads",
  "/admin/moi-novi", "/admin/new-leads", "/admin/offers", "/admin/pari", "/admin/payments", "/admin/projects", "/admin/recurring", "/admin/social",
  "/admin/whatsapp", "/admin/zvanene", "/ekip/dashboard",
];

/** Нарисуваното табло като HTML, с обикновени интервали. */
function html(m: TabloModel, partnyori: ReactNode = <p>ПАРТНЬОРИ</p>): string {
  const { container } = render(<Tablo m={m} partnyori={partnyori} afiliati={<p>АФИЛИЕЙТИ</p>} />);
  const h = container.innerHTML.replaceAll("&nbsp;", " ").replaceAll("\u00a0", " ");
  cleanup();
  return h;
}
const NE_SE_ZAREDI = /Частта „[^“]+“ не се зареди\./g;

describe("предпазителите на таблото", () => {
  it("здравото табло няма нито една паднала част", () => {
    const h = html(narediModel(primerniDanni("obichaen")));
    expect(h).not.toMatch(NE_SE_ZAREDI);
    for (const a of STARI) expect(h).toContain(`href="${a}"`);
  });

  // Стойност, която моделът не дава никога: рисуването на частта хвърля, както при неочаквани данни.
  const chasti: [string, Partial<Record<keyof TabloModel, unknown>>, string, string][] = [
    ["реката", { reka: {} }, "нови контакта за последните 30 дни", "38 от 52 срещи още нямат оферта"],
    ["пулта", { dnes: { dnes: 1 } }, "Първо направи", "нови контакта за последните 30 дни"],
    ["парите", { pari: { tozi: null } }, "записани плащания минус записани разходи", "Първо направи"],
    ["лийдовете по дни", { poDni: {} }, "211 лийда за 30 дни", "Най-близо до сделка"],
    ["рекламата", { reklama: {} }, "Един лийд от реклама", "Най-близо до сделка"],
    ["екипа", { ekip: {} }, "Последните 7 дни, 18", "7 проекта, 2 закъсняват"],
    ["доставката", { dostavka: { oferti: 1, aktivni: 1 } }, "Чакат отговор", "Последните 7 дни, 18"],
  ];
  it.each(chasti)("счупим ли %s, пада само тя: останалото и всички линкове се виждат", (_, schupeno, pada, ostava) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const zdrav = narediModel(primerniDanni("obichaen"));
    expect(html(zdrav)).toContain(pada);

    const h = html({ ...zdrav, ...schupeno } as TabloModel);

    expect(h).not.toContain(pada);
    expect(h.match(NE_SE_ZAREDI)).toHaveLength(1);
    expect(h).toContain("Опитай пак");
    expect(h).toContain(ostava);
    expect(h).toContain('aria-label="Бързо към"');
    for (const a of STARI) expect(h).toContain(`href="${a}"`);
    expect(h).toContain("ПАРТНЬОРИ");
    expect(h).toContain("АФИЛИЕЙТИ");
  });

  it("падне ли секция със свои заявки, таблото стои и казва коя е", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Pada = (): never => {
      throw new Error("няма база");
    };

    const h = html(narediModel(primerniDanni("obichaen")), <Pada />);

    expect(h).toContain("Частта „Партньорите“ не се зареди.");
    expect(h.match(NE_SE_ZAREDI)).toHaveLength(1);
    expect(h).toContain("АФИЛИЕЙТИ");
    expect(h).toContain('aria-label="Бързо към"');
    for (const a of STARI) expect(h).toContain(`href="${a}"`);
  });
});
