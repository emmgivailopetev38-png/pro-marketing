import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/* Базата е подменена: двама души на различни етапи, без записи. */
const baza = vi.hoisted(() => {
  const red = (id: string, full_name: string, stage: string) => ({
    id, full_name, stage, source: "manual", email: null, phone: null, company: null, deal_value_eur: null,
    next_followup_at: null, last_heard_from_at: null, created_at: "2026-12-20T09:00:00Z", updated_at: "2026-12-20T09:00:00Z",
  });
  const hora = [red("1", "Човек Лийд", "lead"), red("2", "Човек Оферта", "offer_sent")];
  const zayavka = (data: unknown[]) => {
    const z: Record<string, unknown> = { then: (f: (r: unknown) => unknown) => Promise.resolve({ data, error: null }).then(f) };
    for (const m of ["select", "order", "limit", "eq", "in"]) z[m] = () => z;
    return z;
  };
  const kanal = { on: () => kanal, subscribe: () => kanal };
  return { from: (t: string) => zayavka(t === "contacts" ? hora : []), channel: () => kanal, removeChannel: async () => "ok" };
});
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => baza }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => baza }));

import ClientsPage from "@/app/admin/(protected)/clients/page";

afterEach(cleanup);
const vTablicata = async (searchParams: { view?: string; stage?: string | string[] }) => {
  render(await ClientsPage({ searchParams: Promise.resolve(searchParams) }));
  await screen.findAllByRole("table");
  return ["Човек Лийд", "Човек Оферта"].filter((ime) => screen.queryAllByRole("link", { name: new RegExp(ime) }).some((a) => a.closest("td")));
};

describe("/admin/clients?stage=", () => {
  it("етапът от адреса е началният филтър на списъка", async () => {
    expect(await vTablicata({ stage: "lead" })).toEqual(["Човек Лийд"]);
    cleanup();
    expect(await vTablicata({ stage: "offer_sent" })).toEqual(["Човек Оферта"]);
  });
  it.each([[undefined], ["nyama-takav"], [""], [["lead", "won"]]])("без етап или с непознат (%j) се виждат всички", async (stage) => {
    expect(await vTablicata({ stage })).toEqual(["Човек Лийд", "Човек Оферта"]);
  });
});
