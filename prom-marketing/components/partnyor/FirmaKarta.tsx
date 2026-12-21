"use client";
import { useState } from "react";
import { ISHODI, STATUS_LABEL, isLeadStatus, telE164, viberChat, type Ishod } from "@/lib/partnyor/rules";
import type { PartnerActivity, PartnerDemo, PartnerLead } from "@/lib/partnyor/types";
import { telBelezhka } from "@/lib/partnyor/ai-firmi";
import { AiProuchvane } from "./AiProuchvane";
import { DemoFirma } from "./DemoFirma";
import { Plashtane } from "./Plashtane";
import { Status, fmtDen, fmtDenKratko, type useApi } from "./ui";

const KIND_LABEL: Record<string, string> = {
  call: "📞 Обаждане",
  no_answer: "📵 Не вдигна",
  message: "💬 Съобщение",
  meeting: "🤝 Среща",
  note: "📝 Бележка",
  showcase_sent: "🎬 Линк с видеа",
  demo_request: "🎬 Поиска демо",
  meeting_request: "📅 Поиска среща",
  payment_request: "💳 Поиска плащане",
};

export function FirmaKarta({
  lead,
  acts,
  api,
  token,
  hot,
  demo = [],
  slug,
}: {
  lead: PartnerLead;
  acts: PartnerActivity[];
  demo?: PartnerDemo[];
  api: ReturnType<typeof useApi>;
  token: string;
  hot?: boolean;
  /** slug-ът на партньора — за „🎬 Демо за бранша“ (/t/<slug>/demo/<бранш>) */
  slug: string;
}) {
  const r = lead.research;
  const telInfo = telBelezhka(r);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [next, setNext] = useState("");
  const [pay, setPay] = useState(false);
  const [demoForma, setDemoForma] = useState(false);
  const k = `lead:${lead.id}`;
  const tel = telE164(lead.phone);
  const vb = viberChat(lead.phone);
  const status = isLeadStatus(lead.status) ? STATUS_LABEL[lead.status] : lead.status;

  async function ishod(i: Ishod) {
    const r = await api.send(k, { action: "ishod", lead_id: lead.id, ishod: i, note, ...(next ? { next } : {}) });
    if (r) {
      setNote("");
      setNext("");
    }
  }

  return (
    <div className={`pt-item ${hot ? "hot" : ""}`}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <h3>{lead.company}</h3>
          <p className="pt-muted" style={{ margin: 0 }}>
            {[lead.person, lead.industry, lead.city].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end", flex: "0 0 auto" }}>
          <span className="pt-pill">{status}</span>
          {lead.score != null && (
            <span className="pt-pill" style={{ borderColor: "rgba(251,146,60,.5)", color: "#fb923c", fontSize: 14 }} title="Шанс за продажба">
              🔥 {lead.score}
            </span>
          )}
        </div>
      </div>
      {lead.phone && (
        <p style={{ margin: "8px 0 0" }}>
          {tel ? (
            <a className="pt-tel" href={`tel:${tel}`}>
              📞 {lead.phone}
            </a>
          ) : (
            lead.phone
          )}
          {vb && (
            <>
              {" · "}
              <a className="pt-tel" href={vb}>
                Viber
              </a>
            </>
          )}
          {telInfo && <span className="pt-muted"> · {telInfo}</span>}
        </p>
      )}
      {r && <AiProuchvane r={r} slug={slug} />}
      {lead.need &&<p style={{ margin: "6px 0 0" }}>🎯 {lead.need}</p>}
      {lead.next_step_at && <p className="pt-muted" style={{ margin: "6px 0 0" }}>⏰ Следващ контакт: {fmtDenKratko(lead.next_step_at)}</p>}

      {!open ? (
        <button type="button" className="pt-b sm full" style={{ marginTop: 10 }} onClick={() => setOpen(true)}>
          Какво стана? ▾
        </button>
      ) : (
        <div style={{ marginTop: 10 }}>
          <textarea className="pt-ta" placeholder="Бележка (по желание): какво каза, какво му трябва" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
          <label className="pt-lbl">Следващ контакт на</label>
          <input className="pt-in" type="date" value={next} onChange={(e) => setNext(e.target.value)} />
          <div className="pt-grid2" style={{ marginTop: 10 }}>
            {(Object.keys(ISHODI) as Ishod[]).map((i) => (
              <button key={i} type="button" className={`pt-b ${i === "meeting" ? "go" : ""}`} disabled={!!api.busy} onClick={() => ishod(i)} style={i === "meeting" ? { gridColumn: "1 / -1" } : undefined}>
                {ISHODI[i].label}
              </button>
            ))}
          </div>
          <div className="pt-grid2" style={{ marginTop: 8 }}>
            <button type="button" className="pt-b" onClick={() => setDemoForma(true)}>
              🎬 Искам демо
            </button>
            <button type="button" className="pt-b" onClick={() => setPay((x) => !x)}>
              💳 Проформа / линк
            </button>
          </div>
          <a className="pt-b sm full" style={{ marginTop: 8 }} href={`/partnyor/${token}/dogovor?lead=${lead.id}`} target="_blank" rel="noopener">
            📄 Примерен договор за тази фирма
          </a>
          {pay && <Plashtane lead={lead} api={api} onDone={() => setPay(false)} />}
          {acts.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
              {acts.slice(0, 6).map((a) => (
                <li key={a.id} className="pt-muted" style={{ marginTop: 4 }}>
                  {fmtDen(a.created_at)} · {a.outcome && a.outcome in ISHODI ? ISHODI[a.outcome as Ishod].label : KIND_LABEL[a.kind] ?? a.kind}
                  {a.body ? ` · ${a.body}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <DemoFirma lead={lead} demo={demo} api={api} open={demoForma} onClose={() => setDemoForma(false)} />
      <Status s={api.status} k={k} />
    </div>
  );
}
