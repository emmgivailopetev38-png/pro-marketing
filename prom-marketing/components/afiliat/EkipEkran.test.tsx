// @vitest-environment node
import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/app/afiliat/actions", () => ({ dobaviChovek: vi.fn(), novLink: vi.fn() }));
// Rama.tsx носи шрифтовете и помощника; тук трябват само Karta и Podzaglavie.
vi.mock("@/app/v2/pm", () => ({ PM_KLAS: "" }));
vi.mock("./pomoshtnik/Pomoshtnik", () => ({ Pomoshtnik: () => null }));
vi.mock("@/components/landing/v2/NavbarV2", () => ({ NavbarV2: () => null }));
vi.mock("@/components/landing/v2/FooterV2", () => ({ FooterV2: () => null }));
const { EkipEkran } = await import("./EkipEkran");

const PRAZEN = { kod: "abc2345", procent: null, otEkipa: 0, hora: [], chakat: [] };
const PALEN = {
  ...PRAZEN,
  hora: [{ id: "1", ime: "Мария Иванова", grad: "Русе", ot: "2026-12-20T10:00:00Z", posledno: null, klienti: 7, sreshti: 3, sdelki: 1 }],
  chakat: [
    { id: "4", ime: "Петър Димитров", telefon: "+359888000111", ot: "2026-12-29T10:00:00Z", pregled: false },
    { id: "5", ime: "Иван Петров", telefon: "+359888000222", ot: "2026-12-30T07:00:00Z", pregled: true },
  ],
};
const html = (d: Parameters<typeof EkipEkran>[0]["d"]) => renderToStaticMarkup(<EkipEkran d={d} />);

it("празният екип показва стъпките и линка за покана", () => {
  const h = html(PRAZEN);
  expect(h).toContain("1. Прати поканата");
  expect(h).toContain("https://promarketing.pw/r/abc2345");
  expect(h).not.toContain("Хората ми");
});
it("без зададен процент: само изречението, без сума", () => {
  const h = html(PALEN);
  expect(h).toContain("уточнява Ивайло лично с теб");
  expect(h).not.toContain("От екипа ти");
  expect(h).toContain("Хората ми · 1");
  expect(h).toContain("Чакат регистрация · 2");
  expect(h.match(/Прати пак/g)).toHaveLength(1);
});
it("със зададен процент: процентът и сумата", () => {
  const h = html({ ...PALEN, procent: 0.05, otEkipa: 125 });
  expect(h).toContain("Получаваш 5 % от сумата без ДДС");
  expect(h).toContain("125 €");
});
