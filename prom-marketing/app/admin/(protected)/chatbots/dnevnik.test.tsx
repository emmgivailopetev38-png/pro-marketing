/* Пътят на отговора в списъка и в нишката. Старите редове нямат път и изглеждат както досега. */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { imeNaKluch } from "@/lib/admin/chat-dumi";

const m = vi.hoisted(() => ({ redove: [] as unknown[] }));
const RAZGOVOR = {
  id: "r1", scope: "site", channel: "website", status: "open", qualification_score: 0, contact_id: null, visitor_name: "Проба",
  started_at: "2026-12-27T10:00:00Z", last_message_at: "2026-12-27T10:05:00Z",
};
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: string) => {
      const z = { select: () => z, eq: () => z, maybeSingle: async () => ({ data: RAZGOVOR }), order: async () => ({ data: t === "chatbot_messages" ? m.redove : [] }) };
      return z;
    },
  }),
}));

import ConversationDetail from "./[id]/page";
import { NerazbraniVaprosi } from "./NerazbraniVaprosi";

const vapros = { id: "1", content: "правите ли климатици", created_at: "2026-12-27T10:00:00Z", conversation_id: "r1" };

describe("списъкът с въпросите", () => {
  it("етикет за пътя само когато е записан", () => {
    render(
      <NerazbraniVaprosi
        greshka={false}
        vaprosi={[
          { ...vapros, pat: null },
          { ...vapros, id: "2", content: "сайт с търсене", pat: "tarsene" },
          { ...vapros, id: "3", content: "искам сайт", pat: "popravka", popravka: "не това питах" },
        ]}
      />,
    );
    const [star, tarsene, popravka] = screen.getAllByRole("link");
    expect(star.textContent).toMatch(/^правите ли климатици\d/);
    expect(tarsene).toHaveTextContent("търсене в страниците");
    expect(popravka).toHaveTextContent("искам сайт");
    expect(popravka).toHaveTextContent("поправка от човека, после написа: „не това питах“");
  });
});

describe("нишката", () => {
  const red = (id: string, role: string, metadata: unknown) => ({
    id, role, content: `текст ${id}`, model: null, tokens_in: null, tokens_out: null, latency_ms: 0, metadata, created_at: "2026-12-27T10:00:00Z",
  });
  const narisuvai = async (...redove: unknown[]) => {
    m.redove = redove;
    render(await ConversationDetail({ params: Promise.resolve({ id: "r1" }) }));
  };

  it("показва пътя и кандидатите с думи", async () => {
    await narisuvai(red("a", "user", { namerenie: "ceni", pat: "plah", kand: ["ceni:0.8", "srok:0.7"] }), red("b", "assistant", { namerenie: "ceni" }));
    expect(screen.getByText(`Път: несигурен отговор. Кандидати: ${imeNaKluch("ceni")} 0,8 · ${imeNaKluch("srok")} 0,7`)).toBeInTheDocument();
  });

  it("стар ред и ред без metadata: нищо ново", async () => {
    await narisuvai(red("a", "user", { namerenie: "nerazbran" }), red("b", "user", null));
    expect(screen.getByText("без готов отговор")).toBeInTheDocument();
    expect(screen.queryByText(/Път:|Кандидати:/)).toBeNull();
  });

  it("неразбраният не пише едно и също два пъти", async () => {
    await narisuvai(red("a", "user", { namerenie: "nerazbran", pat: "nerazbran" }));
    expect(screen.getAllByText(/без готов отговор/)).toHaveLength(1);
  });
});
