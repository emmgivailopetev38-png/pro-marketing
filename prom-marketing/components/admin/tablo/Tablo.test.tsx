// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { narediModel, type TabloModel } from "@/lib/admin/tablo/model";
import { primerniDanni, SCENI } from "@/lib/admin/tablo/primer.fixture";
import { Tablo } from "./Tablo";

afterEach(() => void vi.restoreAllMocks());

/** Всеки адрес от старото табло. */
const STARI = [
  "/admin/accounting", "/admin/ads", "/admin/bookings", "/admin/chatbots", "/admin/clients", "/admin/deck", "/admin/demo", "/admin/documents", "/admin/email",
  "/admin/expenses", "/admin/follow-up", "/admin/gps", "/admin/invoices", "/admin/konversii", "/admin/leads", "/admin/manual-review", "/admin/meta-ads",
  "/admin/moi-novi", "/admin/new-leads", "/admin/offers", "/admin/pari", "/admin/payments", "/admin/projects", "/admin/recurring", "/admin/social",
  "/admin/whatsapp", "/admin/zvanene", "/ekip/dashboard",
];
const html = (m: TabloModel) => renderToStaticMarkup(<Tablo m={m} partnyori={<p>ПАРТНЬОРИ</p>} afiliati={<p>АФИЛИЕЙТИ</p>} />);
const proveri = (h: string) => {
  for (const a of STARI) expect(h).toContain(`href="${a}"`);
  expect(h).toContain("ПАРТНЬОРИ");
  expect(h).toContain("АФИЛИЕЙТИ");
  expect(h).not.toMatch(/NaN|Infinity|undefined|\[object/);
};

describe("таблото", () => {
  it.each(SCENI)("сцена „%s“: всички стари линкове са тук и няма счупено число", (s) => proveri(html(narediModel(primerniDanni(s)))));

  it("всички заявки паднали: страницата стои, линковете също, никъде не пише измислена нула", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const v = primerniDanni("prazno");
    const h = html(narediModel({ ...v, greshki: ["contacts", "activities", "bookings", "invoices", "payments", "expenses", "gps", "recurring", "offers", "projects", "meta_reports", "manual_review"] }));
    proveri(h);
    expect(h).toContain("Не можах да сметна това");
    expect(h).toContain("Няма нищо спешно в това, което се зареди");
    expect(h).toContain("Не се заредиха: обажданията, фактурите");
  });

  it("парите не твърдят повече от записаното, а падналата реклама не е „няма разход“", () => {
    const h = html(narediModel(primerniDanni("obichaen")));
    expect(h).not.toMatch(/останаха при теб|нищо не е останало/);
    expect(h).toContain("записани плащания минус записани разходи за");
    const bez = html(narediModel({ ...primerniDanni("obichaen"), meta: [], greshki: ["meta_reports"], moiNovi: null }));
    expect(bez).toMatch(/Лийдове от Meta<\/span>.{0,120}—.{0,60}не се зареди/);
    expect(bez).not.toContain("няма разход");
    expect(bez).not.toContain("null за 7 дни");
  });

  it("секциите за телефона носят извода си и сгънати", () => {
    const h = html(narediModel(primerniDanni("obichaen")));
    expect(h.match(/tbl-sguv-buton" aria-expanded="false"/g)).toHaveLength(2);
    expect(h.replaceAll("\u00a0", " ")).toContain("7 проекта, 2 закъсняват");
  });

  it("срещата носи линка за влизане, а човекът от екипа води към своето табло", () => {
    const h = html(narediModel(primerniDanni("obichaen")));
    expect(h).toContain('href="https://meet.example.com/primer"');
    expect(h).toMatch(/href="\/ekip\/dashboard\?[^"]*kto=/);
  });
});

describe("думата на реката", () => {
  it("вътре са всички нови контакти, затова пише „контакта“, а не „лийда“", () => {
    const h = html(narediModel(primerniDanni("obichaen"))).replaceAll("\u00a0", " ");
    expect(h).toContain("220 нови контакта за последните 30 дни");
    expect(h).toContain("<b>220</b><span>контакта</span>");
    expect(h).toContain("<td>Контакти</td>");
    expect(h).toContain("47 % от контактите");
    expect(h).not.toContain("220 лийда");
  });
  it("„Ръчно“ е върху реката, а цялото име е в „Числата“ и в подсказката", () => {
    const h = html(narediModel(primerniDanni("obichaen")));
    expect(h).toContain("<td>Откъде: Ръчно и от асистента</td>");
    expect(h).toMatch(/title="Ръчно и от асистента"/);
    expect(h).not.toContain("<td>Откъде: Ръчно</td>");
  });
  it("„Лийдове по дни“ е без личните и ръчните и си остава „лийдове“", () => {
    const h = html(narediModel(primerniDanni("obichaen"))).replaceAll("\u00a0", " ");
    expect(h).toContain("211 лийда за 30 дни");
    expect(h).toContain("Без 9 лични и ръчно вписани контакта");
  });
});

it("фирма без нито един кредит: нулата е истинска, а не „не се заредиха“", () => {
  const v = primerniDanni("obichaen");
  const nula = Object.fromEntries(Object.keys(v.pari!.totals).map((k) => [k, 0]));
  const h = html(narediModel({ ...v, pari: { ...v.pari, debts: [], upcoming: [], signals: [], totals: nula } as unknown as typeof v.pari }));
  expect(h).toContain("Дължим общо");
  expect(h).not.toContain("Кредитите и падежите не се заредиха");
  expect(html(narediModel({ ...v, pari: null }))).toContain("Кредитите и падежите не се заредиха");
});

describe("бележката за невписаните разходи", () => {
  const BELEZHKA = "Не всички разходи по банката са вписани";
  it("излиза само когато записаното е под половината от излязлото по банката", () => {
    expect(html(narediModel(primerniDanni("obichaen")))).not.toContain(BELEZHKA); // 4 400 от 5 200
    expect(html(narediModel(primerniDanni("tih")))).toContain(BELEZHKA); // 340 от 5 200
  });
  it("без банкови движения не може да се провери и остава", () => {
    expect(html(narediModel({ ...primerniDanni("obichaen"), pari: null }))).toContain(BELEZHKA);
  });
});

/** Счупено нещо във всяка от частите: пада само тя, другите и „Бързо към“ стоят. */
