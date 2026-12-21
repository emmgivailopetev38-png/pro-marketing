"use client";
import { useState } from "react";
import { KATEGORII, OTGOVORI, type OtgovorKategoria } from "@/lib/partnyor/otgovori";
import { KopiraiViber } from "./ui";

/** „⚡ Бързи отговори“ — текстовете са в lib/partnyor/otgovori.ts. */
export function Otgovori() {
  const [kat, setKat] = useState<OtgovorKategoria | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  const list = OTGOVORI.map((o, i) => ({ ...o, i })).filter((o) => kat === "all" || o.kategoria === kat);
  return (
    <section className="pt-card">
      <h2>⚡ Бързи отговори</h2>
      <p className="pt-muted" style={{ marginTop: 0 }}>
        Готови отговори на най-честите въпроси. Признай честно, не спори, и предложи лека следваща стъпка: видео отзив или демо с Ивайло.
      </p>
      <div className="pt-tabs" style={{ position: "static", background: "transparent" }}>
        <button type="button" className={`pt-tab ${kat === "all" ? "on" : ""}`} onClick={() => setKat("all")}>
          Всички
        </button>
        {(Object.keys(KATEGORII) as OtgovorKategoria[]).map((k) => (
          <button key={k} type="button" className={`pt-tab ${kat === k ? "on" : ""}`} onClick={() => setKat(k)}>
            {KATEGORII[k]}
          </button>
        ))}
      </div>
      {list.map((o) => (
        <div key={o.i} className="pt-item">
          <button type="button" onClick={() => setOpen(open === o.i ? null : o.i)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%", fontWeight: 600 }}>
            „{o.vapros}“ {open === o.i ? "▴" : "▾"}
          </button>
          {open === o.i && (
            <>
              <p style={{ margin: "8px 0 0" }}>{o.otgovor}</p>
              <KopiraiViber text={o.otgovor} small />
            </>
          )}
        </div>
      ))}
    </section>
  );
}
