// @vitest-environment node
import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";

vi.mock("@/app/afiliat/actions", () => ({ novLink: vi.fn() }));
// Rama.tsx носи шрифтовете и помощника; тук трябват само Karta и Podzaglavie.
vi.mock("@/app/v2/pm", () => ({ PM_KLAS: "" }));
vi.mock("./pomoshtnik/Pomoshtnik", () => ({ Pomoshtnik: () => null }));
vi.mock("@/components/landing/v2/NavbarV2", () => ({ NavbarV2: () => null }));
vi.mock("@/components/landing/v2/FooterV2", () => ({ FooterV2: () => null }));
const { BiznesiEkran } = await import("./BiznesiEkran");

const PREZ = "https://promarketing.pw/r/abc2345";
const CHAS = "https://promarketing.pw/r/xyz6789";
const broi = (h: string, x: string) => h.split(x).length - 1;

it("всеки бранш има карта, първо съобщение и „след да“ с линка за среща", () => {
  const h = renderToStaticMarkup(<BiznesiEkran d={{ prezentacia: PREZ, sreshta: CHAS, kodove: { "/demo/imoti": "dem2345" } }} />);
  for (const b of KLIENTI_BRANSHOVE) expect(h, b.id).toContain(`id="bransh-${b.id}"`);
  expect(broi(h, "1. Първо съобщение, без линк")).toBe(KLIENTI_BRANSHOVE.length);
  expect(broi(h, "2. След „да“, с линка ти за среща")).toBe(KLIENTI_BRANSHOVE.length);
  expect(h).toContain("https://promarketing.pw/r/dem2345");
  expect(h).toContain('id="kameri"');
  // видимият текст: по един линк за среща на бранш и един за камерите, презентацията само в поста
  const vidimo = h.replace(/<[^>]+>/g, " ");
  expect(broi(vidimo, CHAS)).toBe(KLIENTI_BRANSHOVE.length + 1);
  expect(broi(vidimo, PREZ)).toBe(1);
  expect(h).not.toContain("{LINK}");
});
it("без линк за среща пада на презентацията, без нито един линк няма бутони за пращане", () => {
  const h = renderToStaticMarkup(<BiznesiEkran d={{ prezentacia: PREZ, sreshta: null, kodove: {} }} />);
  expect(broi(h.replace(/<[^>]+>/g, " "), PREZ)).toBe(KLIENTI_BRANSHOVE.length + 2);
  const bez = renderToStaticMarkup(<BiznesiEkran d={{ prezentacia: null, sreshta: null, kodove: {} }} />);
  expect(broi(bez, "(тук идва твоят линк)")).toBe(KLIENTI_BRANSHOVE.length + 2);
  expect(broi(bez, "WhatsApp")).toBe(KLIENTI_BRANSHOVE.length + 2);
});
it("браншовете са сгънати, котвата е вътре в сгънатото, а камерите са преди тях и в чиповете", () => {
  const h = renderToStaticMarkup(<BiznesiEkran d={{ prezentacia: PREZ, sreshta: CHAS, kodove: {} }} />);
  expect(h).not.toMatch(/<details[^>]*\sopen/);
  for (const b of KLIENTI_BRANSHOVE) {
    const otvarya = h.lastIndexOf("<details", h.indexOf(`id="bransh-${b.id}"`));
    const glava = h.slice(otvarya, h.indexOf("</summary>", otvarya));
    expect(glava, b.id).toContain(b.ime);
    expect(glava, b.id).toContain(b.primeri);
    expect(glava, b.id).not.toContain(b.boli);
  }
  const red = ["priznaci", "kameri", "grupa-klient", "grupa-demo", "grupa-podhodyasht"];
  for (const atribut of ["id", "href"]) {
    const mesta = red.map((x) => h.indexOf(atribut === "id" ? `id="${x}"` : `href="#${x}"`));
    expect(mesta.every((m) => m >= 0)).toBe(true);
    expect(mesta).toEqual([...mesta].sort((a, b) => a - b));
  }
});
