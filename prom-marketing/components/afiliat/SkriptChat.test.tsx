import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ nov: vi.fn() }));
vi.mock("@/app/afiliat/sreshta-deistvia", () => ({ zapishiSreshtaNaKlient: vi.fn(), zapishiSreshtaNaNov: h.nov }));
vi.mock("@/app/afiliat/actions", () => ({ novLink: vi.fn() }));
import { AKO_KAZHE, STAPKI } from "@/lib/afiliat/skript-chat";
import { SkriptChat } from "./SkriptChat";

const CH = ["2027-01-05T10:00", "2027-01-05T14:00", "2027-01-06T10:00", "2027-01-06T16:00"];
let n = 0;
let P = { profil: "", az: "Мария Иванова", prezentacia: "https://promarketing.pw/r/abc2345", chasove: CH };

beforeEach(() => {
  sessionStorage.clear();
  P = { ...P, profil: `p${++n}` };
  window.scrollTo = vi.fn();
});
afterEach(cleanup);

const vpishi = (etiket: RegExp, v: string) => fireEvent.change(screen.getByLabelText(etiket), { target: { value: v } });
const stapka = (i: number) => within(document.getElementById(`stapka-${i}`)!);
const skrito = (ime: string) => document.querySelector<HTMLInputElement>(`input[name="${ime}"]`);

it("осемте стъпки, „Ако каже…“ и съобщенията на „Вие“ още от сървъра", () => {
  const html = renderToString(<SkriptChat {...P} />);
  for (const s of STAPKI) expect(html).toContain(s.zaglavie);
  for (const s of AKO_KAZHE) expect(html).toContain(s.ime);
  expect(html).toContain("Какво бихте искали да подобрите във фирмата?");
  expect(html).toContain('href="/afiliat/materiali#obuchenie"');
});

it("отговорите влизат в обобщението, поканата, бележката и формата", () => {
  render(<SkriptChat {...P} />);
  expect(stapka(4).getByText(/Попълни липсващото/)).toBeInTheDocument();
  vpishi(/^Името на човека/, "Петър Димитров");
  vpishi(/Проблемът, с негови думи/, "Всичко минава през Вас");
  vpishi(/✍️ С какво се занимава/, "сервиз за климатици");
  vpishi(/Какво иска да постигне/, "офертите да тръгват същия ден");
  expect(stapka(4).getByText("Тоест в момента всичко минава през Вас, а искате офертите да тръгват същия ден. Правилно ли Ви разбрах?")).toBeInTheDocument();
  expect(stapka(6).getByText(/защо всичко минава през Вас/)).toBeInTheDocument();
  expect(stapka(1).getAllByText(/^Здравейте, Петър[,!]/)).toHaveLength(2);
  expect(skrito("ime")!.value).toBe("Петър Димитров");
  expect(skrito("firma")!.value).toBe("сервиз за климатици");
  expect(skrito("belezhka")!.value).toBe("Проблем: Всичко минава през Вас · Цел: офертите да тръгват същия ден");
});

it("„на ти“ пренаписва всичко, и формата за записване", () => {
  const { container } = render(<SkriptChat {...P} />);
  fireEvent.click(screen.getAllByRole("button", { name: "на ти" })[0]);
  expect(container.textContent).toContain("Какво ти се иска да подобриш във фирмата?");
  expect(container.textContent).toContain("Кой ти е удобен?");
  expect(container.textContent).not.toMatch(/бихте|Кой Ви/);
});

it("двата часа: от два дни, а „следобед“ ги сменя; няма ли сутрешни, въпросът отпада", () => {
  const { rerender } = render(<SkriptChat {...P} />);
  expect(stapka(6).getByText(/вторник, 5 януари, в 10:00 или в сряда, 6 януари, в 16:00/)).toBeInTheDocument();
  fireEvent.click(stapka(6).getByRole("button", { name: "следобед" }));
  expect(stapka(6).getByText(/вторник, 5 януари, в 14:00 или в сряда, 6 януари, в 16:00/)).toBeInTheDocument();
  rerender(<SkriptChat {...P} chasove={[CH[1], CH[3]]} />);
  expect(stapka(6).queryByText(/сутрин или следобед/)).toBeNull();
  rerender(<SkriptChat {...P} chasove={[]} neSeZaredi />);
  expect(stapka(6).getByText(/няма свободни часове/)).toBeInTheDocument();
  expect(stapka(7).getByText(/Календарът не се зареди/)).toBeInTheDocument();
});

it("презареждането пази отговорите; друг профил на същия компютър не ги вижда", () => {
  const { unmount } = render(<SkriptChat {...P} />);
  vpishi(/Кой решава/, "той");
  unmount();
  render(<SkriptChat {...P} />);
  expect(screen.getByLabelText(/Кой решава/)).toHaveValue("той");
  cleanup();
  render(<SkriptChat {...P} profil="drug" />);
  expect(screen.getByLabelText(/Кой решава/)).toHaveValue("");
});

it("записването носи бележката, часът влиза в напомнянията, „нов човек“ почва отначало", async () => {
  h.nov.mockResolvedValue({ chas: { slot: CH[1], meet: null }, klient: { id: "kl1", ime: "Петър Димитров" } });
  const { container } = render(<SkriptChat {...P} />);
  vpishi(/^Името на човека/, "Петър Димитров");
  vpishi(/Проблемът, с негови думи/, "няма време");
  fireEvent.click(stapka(7).getByRole("button", { name: "14:00" }));
  fireEvent.submit(container.querySelector("form")!);
  expect(await stapka(7).findByText(/Записана е: вторник, 5 януари, 14:00/)).toBeInTheDocument();
  const fd = h.nov.mock.calls[0][1] as FormData;
  expect([fd.get("ime"), fd.get("slot"), fd.get("belezhka")]).toEqual(["Петър Димитров", CH[1], "Проблем: няма време"]);
  expect(stapka(8).getByText(/консултация утре в 14:00/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Започни с нов човек/ }));
  expect(screen.getByLabelText(/^Името на човека/)).toHaveValue("");
  expect(stapka(7).queryByText(/Записана е/)).toBeNull();
  expect(stapka(8).getByText(/консултация утре, онлайн/)).toBeInTheDocument();
});
