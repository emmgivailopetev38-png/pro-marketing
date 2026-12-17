"use client";
import { useState } from "react";
import { STATUS_ZNACHKA, ZADANIE_MAX, ZADANIE_MIN } from "@/lib/demo/zayavki-rules";
import { TEKST_MAX, TEMA_MAX, imeilOk, tekstSLink } from "@/lib/demo/demo-imeil-rules";
import type { PartnerDemo, PartnerLead } from "@/lib/partnyor/types";
import { Status, type useApi } from "./ui";

function Kopirai({ text, label }: { text: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="pt-b sm"
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => null);
        setOk(true);
        setTimeout(() => setOk(false), 1800);
      }}
    >
      {ok ? "✅ Копирано" : label}
    </button>
  );
}

/** Готовото демо: линкът, редактируемото съобщение, „📧 Прати по имейл“ с потвърждение. */
function Gotovo({ d, lead, api }: { d: PartnerDemo; lead: PartnerLead; api: ReturnType<typeof useApi> }) {
  const url = d.url ?? "";
  const [tekst, setTekst] = useState(d.saobshtenie_klient ?? "");
  const [tema, setTema] = useState(`Демото за ${lead.company}`.slice(0, TEMA_MAX));
  const [potvardi, setPotvardi] = useState(false);
  const kS = `demo-s:${d.id}`;
  const kI = `demo-i:${d.id}`;
  const imeil = imeilOk(lead.email) ? lead.email : null;
  return (
    <div style={{ marginTop: 8 }}>
      <p style={{ margin: 0, fontWeight: 600 }}>🎁 {d.tema ?? "Демото"}</p>
      <a className="pt-tel" href={url} target="_blank" rel="noopener" style={{ wordBreak: "break-all", fontSize: 14 }}>
        {url}
      </a>
      <div className="pt-row" style={{ marginTop: 6 }}>
        <Kopirai text={url} label="📋 Копирай линка" />
      </div>
      <label className="pt-lbl">Съобщение за клиента</label>
      <textarea className="pt-ta" rows={5} maxLength={TEKST_MAX} value={tekst} onChange={(e) => setTekst(e.target.value)} />
      {!tekst.includes(url) && <p className="pt-muted" style={{ margin: "4px 0 0" }}>Линкът го няма в текста. При пращане ще го добавим на отделен ред.</p>}
      <div className="pt-row" style={{ marginTop: 6 }}>
        <button type="button" className="pt-b sm" disabled={!!api.busy} onClick={() => api.send(kS, { action: "demo_saobshtenie", zayavka_id: d.id, tekst })}>
          💾 Запази
        </button>
        <Kopirai text={tekstSLink(tekst, url)} label="📋 Копирай съобщението" />
      </div>
      <Status s={api.status} k={kS} />
      {!imeil ? (
        <button type="button" className="pt-b sm full" disabled style={{ marginTop: 8 }}>
          📧 Няма имейл. Добави го във фирмата
        </button>
      ) : (
        <>
          <label className="pt-lbl">Тема на писмото</label>
          <input className="pt-in" maxLength={TEMA_MAX} value={tema} onChange={(e) => setTema(e.target.value)} />
          {!potvardi ? (
            <button type="button" className="pt-b sm full" style={{ marginTop: 8 }} onClick={() => setPotvardi(true)}>
              📧 Прати по имейл на {imeil}
            </button>
          ) : (
            <div className="pt-row" style={{ marginTop: 8, alignItems: "center" }}>
              <span>Прати на {imeil}?</span>
              <button
                type="button"
                className="pt-b sm ok"
                disabled={!!api.busy}
                onClick={async () => {
                  const r = await api.send(kI, { action: "demo_imeil", zayavka_id: d.id, tema, tekst });
                  if (r) setPotvardi(false);
                }}
              >
                ✅ Да, прати
              </button>
              <button type="button" className="pt-b sm" onClick={() => setPotvardi(false)}>
                Не сега
              </button>
            </div>
          )}
          <Status s={api.status} k={kI} />
        </>
      )}
    </div>
  );
}

/** Поръчките за демо под фирмата + формата „🎁 Поръчай демо страница“ (17.12.2026). */
export function DemoFirma({ lead, demo, api, open, onClose }: { lead: PartnerLead; demo: PartnerDemo[]; api: ReturnType<typeof useApi>; open: boolean; onClose: () => void }) {
  const [zadanie, setZadanie] = useState("");
  const [zapis, setZapis] = useState("");
  const [dobavka, setDobavka] = useState("");
  const otvorena = demo.find((d) => d.vid === "novo" && (d.status === "nova" || d.status === "v_rabota" || d.status === "problem"));
  const vidimi = demo.filter((d) => d.status !== "otkazana");
  const k = `demo:${lead.id}`;
  const kD = `demo-d:${lead.id}`;
  const dalga = zadanie.trim().length;

  return (
    <div>
      {vidimi.map((d) => (
        <div key={d.id} style={{ marginTop: 10, padding: 10, borderRadius: 12, border: "1px solid rgba(255,255,255,.12)" }}>
          <span className="pt-pill">
            {d.status === "v_rabota" && d.vzeta_at
              ? `⚙️ Строи се от ${new Date(d.vzeta_at).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" })}`
              : STATUS_ZNACHKA[d.status]}
          </span>
          {d.status === "problem" && d.belezhka && <p style={{ margin: "6px 0 0" }}>⚠️ Трябва още от теб: {d.belezhka}</p>}
          {d.status === "gotovo" && d.url && <Gotovo d={d} lead={lead} api={api} />}
        </div>
      ))}

      {otvorena ? (
        <div style={{ marginTop: 10 }}>
          <label className="pt-lbl">➕ Добави към поръчката</label>
          <textarea className="pt-ta" maxLength={2000} placeholder="Какво още каза фирмата, какво липсва" value={dobavka} onChange={(e) => setDobavka(e.target.value)} />
          <button
            type="button"
            className="pt-b sm full"
            style={{ marginTop: 6 }}
            disabled={!!api.busy || !dobavka.trim()}
            onClick={async () => {
              const r = await api.send(kD, { action: "demo_dobavi", zayavka_id: otvorena.id, tekst: dobavka });
              if (r) setDobavka("");
            }}
          >
            ➕ Добави
          </button>
          <Status s={api.status} k={kD} />
        </div>
      ) : (
        open && (
          <div style={{ marginTop: 10 }}>
            <label className="pt-lbl">Какво иска фирмата?</label>
            <textarea
              className="pt-ta"
              rows={6}
              maxLength={ZADANIE_MAX}
              placeholder="С техните думи: какво ги боли, какво искат да получат, кой какво прави, числата."
              value={zadanie}
              onChange={(e) => setZadanie(e.target.value)}
            />
            <p className="pt-muted" style={{ margin: "4px 0 0" }}>
              {dalga} / {ZADANIE_MAX} знака{dalga < ZADANIE_MIN ? ` · поне ${ZADANIE_MIN}` : ""}
            </p>
            <label className="pt-lbl">Линк към записа (по желание)</label>
            <input className="pt-in" type="url" placeholder="https://fathom.video/…" value={zapis} onChange={(e) => setZapis(e.target.value)} />
            <div className="pt-grid2" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="pt-b go"
                disabled={!!api.busy || dalga < ZADANIE_MIN}
                onClick={async () => {
                  const r = await api.send(k, { action: "demo", lead_id: lead.id, zadanie, zapis_url: zapis });
                  if (r) {
                    setZadanie("");
                    setZapis("");
                    onClose();
                  }
                }}
              >
                🎁 Поръчай демо страница
              </button>
              <button type="button" className="pt-b" onClick={onClose}>
                Затвори
              </button>
            </div>
          </div>
        )
      )}
      <Status s={api.status} k={k} />
    </div>
  );
}
