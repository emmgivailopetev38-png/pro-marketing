import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ prati: vi.fn(), nov: vi.fn() }));
vi.mock("@/app/afiliat/sreshta-deistvia", () => ({ zapishiSreshtaNaKlient: h.prati, zapishiSreshtaNaNov: h.nov }));
vi.mock("@/app/afiliat/actions", () => ({ novLink: vi.fn() }));
import { ZapishiSreshta } from "./ZapishiSreshta";

afterEach(cleanup);
const P = { klientId: "kl1", ime: "Петър Димитров" };
const CH = ["2027-01-05T12:00", "2027-01-05T14:00", "2027-01-06T13:00"];

it("избор, после записаният час с готовото съобщение", async () => {
  h.prati.mockResolvedValue({ chas: { slot: CH[2], meet: "https://meet.google.com/x" }, pokana: true });
  const { container } = render(<ZapishiSreshta {...P} chasove={CH} />);
  fireEvent.click(screen.getByRole("button", { name: "сряда, 6 януари" }));
  fireEvent.click(screen.getByRole("button", { name: "13:00" }));
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.submit(container.querySelector("form")!);
  expect(await screen.findByText(/Записана е: сряда, 6 януари, 13:00/)).toBeInTheDocument();
  const fd = h.prati.mock.calls[0][1] as FormData;
  expect([fd.get("klient"), fd.get("slot"), fd.get("znae")]).toEqual(["kl1", CH[2], "on"]);
  expect(screen.getByText(/Поканата с линка тръгна/)).toBeInTheDocument();
  expect(container.textContent).toContain("https://meet.google.com/x");
});

it("избраният час изчезне ли, изборът пада", () => {
  const { container, rerender } = render(<ZapishiSreshta {...P} chasove={CH} />);
  fireEvent.click(screen.getByRole("button", { name: "14:00" }));
  expect(container.querySelector<HTMLInputElement>('input[name="slot"]')!.value).toBe(CH[1]);
  rerender(<ZapishiSreshta {...P} chasove={[CH[0], CH[2]]} />);
  expect(container.querySelector<HTMLInputElement>('input[name="slot"]')!.value).toBe("");
});

it("без часове и при паднал календар дава телефона", () => {
  const { rerender } = render(<ZapishiSreshta {...P} chasove={[]} />);
  expect(screen.getByText(/няма свободни часове/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /0877 399 963/ })).toBeInTheDocument();
  rerender(<ZapishiSreshta {...P} chasove={[]} neSeZaredi />);
  expect(screen.getByText(/Календарът не се зареди/)).toBeInTheDocument();
});

it("нов човек: пита за името и телефона; записан ли е, но часът не мине, остава само часът", async () => {
  h.nov.mockResolvedValue({ greshka: "Клиентът е записан, остава часът.", klient: { id: "kl7", ime: "Иван Колев" } });
  const { container } = render(<ZapishiSreshta klientId={null} chasove={CH} />);
  expect(screen.getByLabelText(/Име на човека/)).toBeRequired();
  expect(screen.getByLabelText(/Телефонът му/)).toBeRequired();
  fireEvent.submit(container.querySelector("form")!);
  expect(await screen.findByRole("alert")).toHaveTextContent("остава часът");
  expect(screen.queryByLabelText(/Телефонът му/)).toBeNull();
  expect(container.querySelector<HTMLInputElement>('input[name="klient"]')!.value).toBe("kl7");
});

it("„Предложи часове“ сменя обръщението", () => {
  const { container } = render(<ZapishiSreshta {...P} chasove={CH} />);
  expect(container.textContent).toContain("Кой Ви е удобен?");
  fireEvent.click(screen.getByRole("button", { name: "на ти" }));
  expect(container.textContent).toContain("Кой ти е удобен?");
});
