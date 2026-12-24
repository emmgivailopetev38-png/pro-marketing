import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Счупената графика над списъка не бива да събаря списъка с клиенти. */
vi.mock("@/lib/admin/viz-rabota/klienti", async (istinski) => ({
  ...(await istinski<typeof import("@/lib/admin/viz-rabota/klienti")>()),
  lentaPoEtapi: () => {
    throw new Error("счупена сметка");
  },
}));
vi.mock("@/lib/supabase/client", () => {
  const zayavka = () => {
    const z: Record<string, unknown> = { then: (f: (r: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(f) };
    for (const m of ["select", "order", "limit", "eq", "in"]) z[m] = () => z;
    return z;
  };
  const kanal = { on: () => kanal, subscribe: () => kanal };
  return { createClient: () => ({ from: zayavka, channel: () => kanal, removeChannel: async () => "ok" }) };
});

import { TishinaKletka } from "@/components/admin/viz-rabota/KlientiSektsia";
import type { ContactRow } from "@/lib/contacts/types";
import { ClientsTable } from "./ClientsTable";

const NOW = "2026-12-24T10:00:00Z";
const red = (id: string, full_name: string) =>
  ({
    id, full_name, stage: "offer_sent", source: "manual", email: null, phone: null, company: null, deal_value_eur: 100,
    next_followup_at: null, last_heard_from_at: null, created_at: "2026-12-20T09:00:00Z", updated_at: "2026-12-20T09:00:00Z",
  }) as unknown as ContactRow;

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("списъкът с клиенти и предпазителят", () => {
  it("счупят ли се етапите, на мястото им има надпис, а таблицата е цяла", async () => {
    render(<ClientsTable initialRows={[red("1", "Човек Едно"), red("2", "Човек Две")]} nowIso={NOW} />);
    expect(await screen.findByText("Частта „Клиентите по етапи“ не се зареди.")).toBeInTheDocument();
    expect(screen.getAllByText("Човек Едно").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Човек Две").length).toBeGreaterThan(0);
    expect(await screen.findAllByText("4 дни")).toHaveLength(2);
  });

  it("клетката „Тишина“: „…“ докато се чете, празна при счупен ред", () => {
    const schupen = {} as ContactRow;
    Object.defineProperty(schupen, "last_heard_from_at", { get: () => { throw new Error("счупен ред"); } });
    const a = { posledni: new Map<string, string>(), naiStara: null };
    const { container, rerender } = render(<TishinaKletka red={schupen} aktivnosti={{ ...a, zaredeni: false }} dnes={20811} />);
    expect(container).toHaveTextContent("…");
    rerender(<TishinaKletka red={schupen} aktivnosti={{ ...a, zaredeni: true }} dnes={20811} />);
    expect(container).toBeEmptyDOMElement();
  });
});
