"use client";
import { useMemo, useState } from "react";
import { LEAD_STATUSES, STATUS_LABEL, podredi, type LeadStatus } from "@/lib/partnyor/rules";
import type { PartnerActivity, PartnerDemo, PartnerLead } from "@/lib/partnyor/types";
import { FirmaKarta } from "./FirmaKarta";
import { Status, type useApi } from "./ui";

const PRAZNA = { company: "", person: "", phone: "", industry: "", need: "", note: "" };

export function Firmi({ leads, acts, demo, api, token }: { leads: PartnerLead[]; acts: PartnerActivity[]; demo: PartnerDemo[]; api: ReturnType<typeof useApi>; token: string }) {
  const [f, setF] = useState(PRAZNA);
  const [add, setAdd] = useState(leads.length === 0);
  const [filtar, setFiltar] = useState<LeadStatus | "all">("all");
  const [tarsi, setTarsi] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  const byLead = useMemo(() => {
    const m = new Map<string, PartnerActivity[]>();
    for (const a of acts) if (a.lead_id) m.set(a.lead_id, [...(m.get(a.lead_id) ?? []), a]);
    return m;
  }, [acts]);

  const shown = podredi(leads).filter((l) => (filtar === "all" || l.status === filtar) && (!tarsi || `${l.company} ${l.person ?? ""} ${l.phone ?? ""}`.toLowerCase().includes(tarsi.toLowerCase())));
  const count = (s: LeadStatus) => leads.filter((l) => l.status === s).length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await api.send("add", { action: "add_lead", ...f });
    if (r) {
      setF(PRAZNA);
      setAdd(false);
    }
  }

  return (
    <>
      <section className="pt-card">
        {!add ? (
          <button type="button" className="pt-b go full" onClick={() => setAdd(true)}>
            ➕ Добави фирма
          </button>
        ) : (
          <form onSubmit={submit}>
            <h2>➕ Нова фирма</h2>
            <input className="pt-in" placeholder="Фирма *" required maxLength={120} value={f.company} onChange={set("company")} />
            <div className="pt-grid2" style={{ marginTop: 8 }}>
              <input className="pt-in" placeholder="Човек" maxLength={120} value={f.person} onChange={set("person")} />
              <input className="pt-in" placeholder="Телефон" type="tel" maxLength={40} value={f.phone} onChange={set("phone")} />
            </div>
            <input className="pt-in" style={{ marginTop: 8 }} placeholder="Бранш (напр. аптека, автосервиз)" maxLength={120} value={f.industry} onChange={set("industry")} />
            <textarea className="pt-ta" style={{ marginTop: 8 }} placeholder="Какво им трябва" maxLength={2000} value={f.need} onChange={set("need")} />
            <textarea className="pt-ta" style={{ marginTop: 8, minHeight: 60 }} placeholder="Бележка" maxLength={2000} value={f.note} onChange={set("note")} />
            <div className="pt-grid2" style={{ marginTop: 8 }}>
              <button type="button" className="pt-b" onClick={() => setAdd(false)}>
                Откажи
              </button>
              <button className="pt-b go" disabled={!!api.busy}>
                Запиши
              </button>
            </div>
          </form>
        )}
        <Status s={api.status} k="add" />
      </section>

      {leads.length > 0 && (
        <section className="pt-card">
          <h2>Моите фирми · {leads.length}</h2>
          <input className="pt-in" placeholder="🔎 Търси фирма, човек, телефон" value={tarsi} onChange={(e) => setTarsi(e.target.value)} />
          <div className="pt-tabs" style={{ position: "static", background: "transparent" }}>
            <button type="button" className={`pt-tab ${filtar === "all" ? "on" : ""}`} onClick={() => setFiltar("all")}>
              Всички
            </button>
            {LEAD_STATUSES.filter((s) => count(s) > 0).map((s) => (
              <button key={s} type="button" className={`pt-tab ${filtar === s ? "on" : ""}`} onClick={() => setFiltar(s)}>
                {STATUS_LABEL[s]} · {count(s)}
              </button>
            ))}
          </div>
          {shown.map((l) => (
            <FirmaKarta key={l.id} lead={l} acts={byLead.get(l.id) ?? []} demo={demo.filter((d) => d.lead_id === l.id)} api={api} token={token} />
          ))}
          {shown.length === 0 && <p className="pt-muted">Няма фирми с този филтър.</p>}
        </section>
      )}
    </>
  );
}
