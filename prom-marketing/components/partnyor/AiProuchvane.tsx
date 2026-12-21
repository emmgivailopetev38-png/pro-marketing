"use client";
import { useState } from "react";
import { demoBransh, DEMOTA, type DemoId } from "@/lib/partnyor/narachnik";
import type { AiResearch } from "@/lib/partnyor/types";

/** Проучването на AI задачата в картата на фирмата (17.12.2026). Компактно, мобилно първо. */

const LINKOVE: Array<[keyof NonNullable<AiResearch["links"]>, string]> = [
  ["maps", "📍 Google Maps"],
  ["fb", "Facebook"],
  ["ig", "Instagram"],
  ["site", "🌐 Сайт"],
  ["registry", "🏛 Търговски регистър"],
];

const red = { margin: "6px 0 0", fontSize: 15, overflowWrap: "anywhere" } as const;

export function AiProuchvane({ r, slug }: { r: AiResearch; slug: string }) {
  const [zashto, setZashto] = useState(false);
  const links = LINKOVE.filter(([k]) => r.links?.[k]);
  const demo = r.demo && Object.prototype.hasOwnProperty.call(DEMOTA, r.demo) ? (r.demo as DemoId) : null;
  const info = [
    r.rating != null ? `⭐ ${String(r.rating).replace(".", ",")}${r.reviews != null ? ` · ${r.reviews} отзива` : ""}` : null,
    r.no_website ? "🌐 няма сайт" : null,
  ].filter(Boolean);

  return (
    <div style={{ marginTop: 8, padding: "10px 12px", borderRadius: 12, overflowWrap: "anywhere", background: "rgba(34,211,238,.06)", border: "1px solid rgba(34,211,238,.18)" }}>
      {r.owner && (
        <p style={{ ...red, marginTop: 0 }}>
          👤 Собственик: <b>{r.owner}</b>
          {r.owner_role ? ` (${r.owner_role})` : ""}
        </p>
      )}
      {r.phones_extra && r.phones_extra.length > 0 && <p className="pt-muted" style={red}>☎ Още: {r.phones_extra.join(" · ")}</p>}
      {info.length > 0 && <p style={red}>{info.join(" · ")}</p>}
      {r.best_time && <p style={red}>🕐 Най-добре: {r.best_time}</p>}
      {r.why && <p style={red}>💡 Защо ще купят: {r.why}</p>}
      {r.offer && r.offer.length > 0 && <p style={red}>🎯 Предложи: {r.offer.map((o, i) => `${i + 1}) ${o}`).join(" ")}</p>}
      {r.opener && <p style={red}>🗣 Започни така: „{r.opener}“</p>}
      {r.ask && r.ask.length > 0 && (
        <div style={red}>
          ❓ Питай:
          <ul style={{ margin: "2px 0 0", paddingLeft: 20 }}>
            {r.ask.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}
      {(r.address || r.hours || r.eik) && <p className="pt-muted" style={red}>{[r.address, r.hours ? `🕘 ${r.hours}` : null, r.eik ? `ЕИК ${r.eik}` : null].filter(Boolean).join(" · ")}</p>}
      {links.length > 0 && (
        <p style={{ ...red, display: "flex", flexWrap: "wrap", gap: "4px 12px" }}>
          {links.map(([k, ime]) => (
            <a key={k} className="pt-tel" href={r.links![k]} target="_blank" rel="noopener noreferrer">
              {ime}
            </a>
          ))}
        </p>
      )}
      {demo && (
        <a className="pt-b sm full" style={{ marginTop: 8 }} href={`/t/${encodeURIComponent(slug)}/demo/${demoBransh(demo)}`} target="_blank" rel="noopener noreferrer">
          🎬 Демо за бранша
        </a>
      )}
      {r.signals && r.signals.length > 0 && (
        <>
          <button type="button" className="pt-b sm full" style={{ marginTop: 8 }} aria-expanded={zashto} onClick={() => setZashto((x) => !x)}>
            Защо мислим така {zashto ? "▴" : "▾"}
          </button>
          {zashto && (
            <ul className="pt-muted" style={{ margin: "6px 0 0", paddingLeft: 20 }}>
              {r.signals.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
              {r.owner_src && <li>Собственикът — от: {r.owner_src}</li>}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
