"use client";
import { useState } from "react";
import { TARGOVCI_TEL, TARGOVCI_TEL_DISPLAY, TARGOVCI_VIBER } from "@/lib/site/targovci";
import type { PartnerMessage } from "@/lib/partnyor/types";
import { Status, fmtDen, type useApi } from "./ui";

/** „Пиши на Ивайло“ — нишката партньор ↔ Ивайло. */
export function Chat({ messages, api }: { messages: PartnerMessage[]; api: ReturnType<typeof useApi> }) {
  const [text, setText] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (await api.send("msg", { action: "message", text })) setText("");
  }
  return (
    <section className="pt-card">
      <h2>✉️ Пиши на Ивайло</h2>
      <div className="pt-msgs">
        {messages.length === 0 && <p className="pt-muted">Тук си пишете с Ивайло. Питай каквото и да е.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`pt-msg ${m.from_owner ? "" : "me"}`}>
            <small>
              {m.from_owner ? "Ивайло" : "Ти"} · {fmtDen(m.created_at)}
            </small>
            {m.body}
          </div>
        ))}
      </div>
      <form onSubmit={send} style={{ marginTop: 12 }}>
        <textarea className="pt-ta" placeholder="Напиши на Ивайло…" maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="pt-b go full" style={{ marginTop: 8 }} disabled={!!api.busy || !text.trim()}>
          Изпрати
        </button>
      </form>
      <Status s={api.status} k="msg" />
      <p className="pt-muted" style={{ marginTop: 14, textAlign: "center" }}>или звънни / Viber:</p>
      <div className="pt-grid2">
        <a className="pt-b" href={`tel:${TARGOVCI_TEL}`}>
          📞 {TARGOVCI_TEL_DISPLAY}
        </a>
        <a className="pt-b vb" href={TARGOVCI_VIBER}>
          💬 Viber
        </a>
      </div>
    </section>
  );
}
