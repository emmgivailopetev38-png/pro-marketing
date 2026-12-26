// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TeamActor } from "./session";

const h = vi.hoisted(() => ({ redove: [] as Array<Record<string, unknown>>, staryFiltar: 0 }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: string) => {
      let red = t === "contacts" ? [...h.redove] : [];
      let kray = Infinity;
      const q: Record<string, unknown> = {
        not: (_k: string, _o: string, v: string) => (h.staryFiltar++, (red = red.filter((r) => !v.includes(String(r.source)))), q),
        limit: (n: number) => ((kray = n), q),
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: red.slice(0, kray), error: null }).then(ok),
      };
      for (const k of ["select", "in", "ilike", "order", "eq", "gte", "lte", "is", "or"]) q[k] ??= () => q;
      return q;
    },
  }),
}));
vi.mock("./za-ekipa", async () => ({ ...(await import("./za-ekipa-rules")), izklyucheniyaNaEkipa: async () => new Set(["dadena"]) }));
const { asistentPrompt } = await import("./asistent");

const chlen = { kind: "member", name: "Петър", slug: "p", member: { id: "p", full_name: "Петър", role: "setter", org: null, permissions: null } } as unknown as TeamActor;
const shef = { kind: "owner", name: "Шеф", slug: null, member: null } as unknown as TeamActor;
const k = (id: string, source: string) => ({ id, full_name: `Човек-${id}`, phone: "0", company: null, business: null, stage: "lead", next_followup_at: null, source });
const pitai = async (a: TeamActor) => {
  const { system } = await asistentPrompt(a, [{ role: "user", text: "какво стана с лийд Човек" }]);
  return [...system.matchAll(/Лийд: Човек-(\S+)/g)].map((m) => m[1]);
};

beforeEach(() => {
  h.staryFiltar = 0;
  h.redove = [k("bni", "bni"), k("sait", "contact_form"), k("ruchen", "manual"), k("dadena", "hermes"), k("meta", "meta_lead")];
});

describe("Лийдовете в асистента", () => {
  it("член намира само картоните на екипа, и когато скритите са първи", async () => {
    expect(await pitai(chlen)).toEqual(["dadena", "meta"]);
    expect(h.staryFiltar).toBe(0);
  });
  it("за Ивайло остава както досега", async () => {
    expect(await pitai(shef)).toEqual(["bni", "sait", "meta"]);
  });
});
