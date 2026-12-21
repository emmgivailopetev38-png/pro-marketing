"use client";

import { useState } from "react";
import { evro } from "./danni";
import { izchisti, mahni, opisTekst, useKolichka } from "./sklad";
import st from "./stil.module.css";

/** Плаващата количка и поръчката. Всичко е симулация: нищо не се изпраща. */
export function Kolichka() {
  const art = useKolichka();
  const [otvorena, setOtvorena] = useState(false);
  const [nachin, setNachin] = useState<"vzimane" | "dostavka">("vzimane");
  const [gotovo, setGotovo] = useState(false);
  const suma = art.reduce((s, a) => s + a.cena, 0);
  const dostavka = nachin === "dostavka" && suma > 0 && suma < 50 ? 5 : 0;

  if (!art.length && !otvorena) return null;

  return (
    <>
      <button type="button" className={st.kolichkaBtn} onClick={() => setOtvorena(true)} aria-label={`Количката: ${art.length} артикула, ${evro(Math.round(suma * 100) / 100)}`}>
        Количка · {art.length} · {evro(Math.round(suma * 100) / 100)}
      </button>
      {otvorena && (
        <div className={st.panel} role="dialog" aria-modal="false" aria-labelledby="kolichka-h">
          <div className={st.panelGlava}>
            <h2 id="kolichka-h">Количката</h2>
            <button
              type="button"
              className={st.zatvori}
              aria-label="Затвори количката"
              onClick={() => {
                setOtvorena(false);
                setGotovo(false);
              }}
            >
              ✕
            </button>
          </div>
          {gotovo ? (
            <div className={st.panelTqlo}>
              <p className={st.ok}>✓ Поръчката е приета.</p>
              <p className={st.tih}>
                В истинския магазин тук клиентът получава потвърждение във Viber и имейл, а поръчката влиза в CRM-а на магазина. Това е симулация: нищо не е изпратено.
              </p>
            </div>
          ) : art.length ? (
            <div className={st.panelTqlo}>
              <ul className={st.sastav}>
                {art.map((a) => (
                  <li key={a.klyuch}>
                    <span>
                      {a.ime} <small className={st.tih}>· {opisTekst(a)}</small>
                    </span>
                    <span>
                      {evro(Math.round(a.cena * 100) / 100)}{" "}
                      <button type="button" className={st.mahni} aria-label={`Махни ${a.ime}`} onClick={() => mahni(a.klyuch)}>
                        ✕
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <fieldset className={st.nachin}>
                <legend>Как да я получиш</legend>
                <label>
                  <input type="radio" name="nachin" checked={nachin === "vzimane"} onChange={() => setNachin("vzimane")} /> Вземам от Обект 1
                </label>
                <label>
                  <input type="radio" name="nachin" checked={nachin === "dostavka"} onChange={() => setNachin("dostavka")} /> Доставка до вратата
                </label>
              </fieldset>
              <p className={st.tih}>{nachin === "dostavka" ? "Доставка 5 € (примерно), безплатна над 50 €." : "Готова е до 2 часа (примерно)."}</p>
              <p className={st.cena}>Общо: {evro(Math.round((suma + dostavka) * 100) / 100)}</p>
              <button
                type="button"
                className={st.btn}
                onClick={() => {
                  izchisti();
                  setGotovo(true);
                }}
              >
                Поръчай (симулация)
              </button>
            </div>
          ) : (
            <p className={`${st.panelTqlo} ${st.tih}`}>Количката е празна.</p>
          )}
        </div>
      )}
    </>
  );
}
