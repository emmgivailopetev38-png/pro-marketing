import { createElement } from "react";
import { MessageCircle, Phone } from "lucide-react";
import {
  chastiNaReplika,
  CHAS_NA_RAZGOVORA,
  PRIMEREN_NADPIS,
  type Scenarii,
  type Stapka,
} from "@/lib/site/primeren-razgovor";
import { nb } from "@/lib/site/tipografia";
import { ikonaZa } from "./ikoni";
import st from "./demo-firma.module.css";

/** Телефонът на фирмата: вляво говори клиентът, вдясно отговаря агентът. */
export function Telefon({ sc, ime, sega }: { sc: Scenarii; ime: string; sega: Stapka }) {
  const obazhdane = sc.kanal === "obazhdane";
  const Kanal = obazhdane ? Phone : MessageCircle;

  return (
    <div className={st.telefon} data-zvani={sega.zvani || undefined}>
      <span aria-hidden className={`${st.valna} ${st.valna1}`} />
      <span aria-hidden className={`${st.valna} ${st.valna2}`} />
      <div className={st.ramka}>
        <div className={st.ekran}>
          <div className={st.lenta} aria-hidden>
            <span>{CHAS_NA_RAZGOVORA}</span>
            <span className={st.ostrov} />
            <span className={st.signal}><i /><i /><i /><b /></span>
          </div>

          <div className={st.shapka}>
            <span className={st.znak} aria-hidden>
              AI
            </span>
            <span className={st.shapkaTekst}>
              <strong className={`${st.firma} ph-no-capture`}>{ime || sc.bezIme}</strong>
              <span className={st.status}>
                <Kanal size={14} aria-hidden /> {obazhdane ? "Обаждане" : "Чат"} от {sc.klient}, {CHAS_NA_RAZGOVORA}
              </span>
            </span>
          </div>

          <ol className={st.repliki} data-repliki>
            {sc.repliki.map((r, i) => {
              const [predi, firma, sled] = chastiNaReplika(r, sc, ime);
              const zadeistva = sc.plochki.map((p, n) => ({ ...p, n })).filter((p) => p.ot === i);
              return (
                <li
                  key={i}
                  data-replika={i}
                  className={`${st.replika} ${r.koi === "agent" ? st.agent : st.klient}`}
                  data-izlyazla={i < sega.repliki || undefined}
                >
                  <span className={st.balon}>
                    <span className="sr-only">{r.koi === "agent" ? "AI агентът: " : `${sc.klient}: `}</span>
                    {nb(predi)}
                    {firma && <b className="ph-no-capture">{firma}</b>}
                    {nb(sled)}
                  </span>
                  {sega.pishe && i === sega.repliki && (
                    <span className={st.pishe} aria-hidden>
                      <i /><i /><i />
                    </span>
                  )}
                  {zadeistva.length > 0 && (
                    <span className={st.belezi} aria-hidden>
                      {zadeistva.map((p) => (
                        <span key={p.vid} className={st.beleg} data-sveti={p.n < sega.plochki || undefined}>
                          {createElement(ikonaZa(p.vid, sc), { size: 15, strokeWidth: 2.4 })}
                        </span>
                      ))}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          <p className={st.nadpis}>{nb(PRIMEREN_NADPIS)}</p>

          <div className={st.zvani} aria-hidden>
            <span className={st.zvaniChas}>{CHAS_NA_RAZGOVORA}</span>
            <span className={st.zvaniAvatar}>{sc.klient[0]}</span>
            <strong className={st.zvaniIme}>{sc.klient}</strong>
            <span className={st.zvaniRed}>{obazhdane ? "Входящо обаждане" : "Ново съобщение"}</span>
            <span className={st.zvaniKopche}><Kanal size={28} /></span>
            <span className={st.zvaniRed}>{obazhdane ? "AI агентът вдига" : "AI агентът отговаря"}</span>
            <span className={st.zvaniNadpis}>{nb(PRIMEREN_NADPIS)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
