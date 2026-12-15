"use client";
import { useState } from "react";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { showcaseUrl } from "@/lib/partnyor/rules";
import { showcaseText } from "@/lib/partnyor/tekstove";
import type { PartnerLead, PartnerShowcase } from "@/lib/partnyor/types";
import { KopiraiViber, Status, fmtDen, type useApi } from "./ui";

export function Videa({ slug, leads, showcases, api }: { slug: string; leads: PartnerLead[]; showcases: PartnerShowcase[]; api: ReturnType<typeof useApi> }) {
  const [izbor, setIzbor] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [leadId, setLeadId] = useState("");
  const [gotov, setGotov] = useState<{ url: string; text: string } | null>(null);

  const toggle = (k: string) => setIzbor((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));

  function pickLead(id: string) {
    setLeadId(id);
    const l = leads.find((x) => x.id === id);
    if (l && !title) setTitle(l.company);
  }

  async function make() {
    const r = await api.send<{ url: string; text: string }>("show", { action: "showcase", title, videos: izbor, ...(leadId ? { lead_id: leadId } : {}) });
    if (r) {
      setGotov({ url: r.url, text: r.text });
      setIzbor([]);
      setTitle("");
      setLeadId("");
    }
  }

  return (
    <>
      <section className="pt-card">
        <h2>🎬 Направи линк с видеа за фирма</h2>
        <p className="pt-muted" style={{ marginTop: 0 }}>
          Отметни кои видеа да види, напиши за коя фирма е и натисни „Направи линк“. Ще видиш колко пъти е гледан.
        </p>
        {OTZIVI_VIDEA.map(({ key, karta }) => (
          <label key={key} className={`pt-vid ${izbor.includes(key) ? "on" : ""}`}>
            <input type="checkbox" checked={izbor.includes(key)} onChange={() => toggle(key)} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={karta.poster} alt="" loading="lazy" />
            <span style={{ minWidth: 0 }}>
              <b>{karta.who}</b> <span className="pt-muted">· {karta.len}</span>
              <br />
              <span className="pt-muted">{karta.role}</span>
              <br />
              <span>„{karta.quote}“</span>
            </span>
          </label>
        ))}
        {leads.length > 0 && (
          <>
            <label className="pt-lbl">От моите фирми (по желание)</label>
            <select className="pt-sel" value={leadId} onChange={(e) => pickLead(e.target.value)}>
              <option value="">— избери —</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.company}
                </option>
              ))}
            </select>
          </>
        )}
        <label className="pt-lbl">За коя фирма е</label>
        <input className="pt-in" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="напр. Аптека Здраве" />
        <button type="button" className="pt-b go full" style={{ marginTop: 10 }} disabled={!!api.busy || izbor.length === 0 || !title.trim()} onClick={make}>
          🔗 Направи линк {izbor.length > 0 ? `(${izbor.length} видео)` : ""}
        </button>
        <Status s={api.status} k="show" />
        {gotov && (
          <div className="pt-item" style={{ borderColor: "#34d399" }}>
            <p style={{ margin: 0, wordBreak: "break-all" }}>
              <a className="pt-tel" href={gotov.url} target="_blank" rel="noopener">
                {gotov.url}
              </a>
            </p>
            <KopiraiViber text={gotov.text} />
          </div>
        )}
      </section>

      {showcases.length > 0 && (
        <section className="pt-card">
          <h2>Моите линкове · {showcases.length}</h2>
          {showcases.map((s) => (
            <div key={s.id} className="pt-item">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <b>{s.title}</b>
                <span className="pt-pill">👀 {s.views}</span>
              </div>
              <p className="pt-muted" style={{ margin: "4px 0 0" }}>
                {s.video_ids.length} видео · направен {fmtDen(s.created_at)}
                {s.last_viewed_at ? ` · гледан последно ${fmtDen(s.last_viewed_at)}` : " · още не е гледан"}
              </p>
              <KopiraiViber text={showcaseText(slug, s.code)} small />
              <p className="pt-muted" style={{ margin: "6px 0 0", wordBreak: "break-all", fontSize: 12 }}>
                {showcaseUrl(slug, s.code)}
              </p>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
