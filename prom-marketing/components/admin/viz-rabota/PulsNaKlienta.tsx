import "./rabota.css";

import type { CSSProperties } from "react";
import { Podskazka } from "@/components/admin/viz/Podskazka";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { pulsNaKlienta } from "@/lib/admin/viz-rabota/puls";
import { dataKratka, denOtNomer } from "@/lib/viz/format";
import { Panel } from "./Panel";

const CVYAT = { obazhdane: "var(--reka-1)", sreshta: "var(--reka-2)", oferta: "var(--reka-3)" } as Record<string, string>;

/** „Пулс на клиента“: всеки ред е вид контакт, всяка точка е ден, вдясно от „днес“ е обещаното. */
export function PulsNaKlienta({ danni }: { danni: ReturnType<typeof pulsNaKlienta> }) {
  const { zaglavie, pod, redove, napred, dnesX, os, tablica, prazno } = danni;
  return (
    <Panel etiket="Пулс на клиента">
      <VizRamka zaglavie={zaglavie} pod={prazno ? undefined : pod} tablica={prazno ? undefined : tablica} prazno={prazno}>
        <div className="rab-puls" role="group" aria-label={`Пулс на клиента. ${zaglavie}.`}>
          {redove.map((r) => (
            <div key={r.vid} className="rab-puls-red">
              <a href={r.href} className="rab-puls-ime" data-nula={r.broi === 0 || undefined}>
                <span>{r.ime}</span>
                <b>{r.broi}</b>
              </a>
              <div className="rab-puls-pat" aria-hidden>
                <i className="rab-puls-dnes" style={{ left: `${dnesX}%` }} />
                {r.tochki.map((t) => (
                  <span key={t.den} className="viz-zona rab-tochka" style={{ left: `${t.x}%`, "--c": r.cvyat, "--d": `${Math.min(18, 9 + t.broi * 2)}px` } as CSSProperties}>
                    <i />
                    <Podskazka
                      x={t.x}
                      zaglavie={dataKratka(denOtNomer(t.den), true)}
                      redove={[...t.redove.map((s) => ({ ime: s, stoinost: "" })), ...(t.broi > t.redove.length ? [{ ime: `и още ${t.broi - t.redove.length}`, stoinost: "" }] : [])]}
                    />
                  </span>
                ))}
                {napred.filter((n) => n.vid === r.vid).map((n, i) => (
                  <span key={`n${i}`} data-napred className="viz-zona rab-tochka" style={{ left: `${n.x}%`, "--c": n.losho ? "var(--viz-trevoga)" : r.cvyat, "--d": "15px" } as CSSProperties}>
                    <i />
                    <Podskazka x={n.x} zaglavie={dataKratka(denOtNomer(n.den), true)} redove={[{ ime: n.losho ? `${n.ime}, закъсняло` : n.ime, stoinost: "" }]} />
                  </span>
                ))}
              </div>
            </div>
          ))}
          <div className="rab-puls-red" aria-hidden>
            <span />
            <div className="rab-puls-os">
              {os.map((o) => (
                <span key={o.den} data-dnes={o.dnes || undefined} data-ryadka={o.ryadka || undefined} style={{ left: `${o.x}%` }}>
                  {o.tekst}
                </span>
              ))}
            </div>
          </div>
        </div>
        {napred.length ? (
          <ul className="rab-napred" aria-label="Какво е обещано">
            {napred.map((n, i) => (
              <li key={i} data-losho={n.losho || undefined}>
                <i aria-hidden style={{ "--c": n.losho ? "var(--viz-trevoga)" : CVYAT[n.vid] } as CSSProperties} />
                {n.ime} {dataKratka(denOtNomer(n.den))}
                {n.losho ? ", закъсняло" : ""}
              </li>
            ))}
          </ul>
        ) : null}
      </VizRamka>
    </Panel>
  );
}
