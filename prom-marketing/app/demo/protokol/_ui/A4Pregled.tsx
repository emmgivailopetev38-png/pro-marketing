"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Izgled, IzgledRed, Segment } from "@/lib/protokol/logika";
import { KOLONA_ETIKET, KOLONI, type StilKletka } from "@/lib/protokol/sadarzhanie";
import { FirmenZnak } from "./Znak";
import st from "./protokol.module.css";

/**
 * Първата страница на протокола в HTML, 1:1 с PDF-а: същият изглед
 * (izgradiIzgled), същите размери в pt (1 pt = 1 px в листа 595×842),
 * смален до ширината на телефона.
 */

/** Шрифтът на PDF-а и в прегледа — глобален @font-face (CSS модулите държат само класове). */
const SHRIFT_CSS =
  '@font-face{font-family:"ProtokolNotoWeb";src:url("/fonts/NotoSans-Regular.ttf") format("truetype");font-weight:400;font-display:swap}' +
  '@font-face{font-family:"ProtokolNotoWeb";src:url("/fonts/NotoSans-Bold.ttf") format("truetype");font-weight:700;font-display:swap}';

const RAMKA = "#bfbfbf";
const TABLICA = 503;
const KOL_TEKST = TABLICA - 20 - 3 * 22;

function Kutiya({ stil = "plain", otmetka, razmer = 7.4 }: { stil?: StilKletka; otmetka: boolean; razmer?: number }) {
  const cvyat = stil === "opt" ? "#a3a3a3" : "#111";
  return (
    <span style={{ display: "inline-block", position: "relative", width: razmer, height: razmer + (stil === "req" ? 2.2 : 0), flex: "none" }}>
      <span
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: razmer,
          height: razmer,
          border: `${stil === "req" ? 0.95 : 0.6}px solid ${cvyat}`,
        }}
      />
      {stil === "req" ? (
        <span style={{ position: "absolute", left: -0.6, top: razmer + 1.2, width: razmer + 1.2, height: 0.7, background: cvyat }} />
      ) : null}
      {otmetka ? (
        <svg style={{ position: "absolute", left: -0.8, top: -2.2 }} width={razmer + 3} height={razmer + 2} viewBox="0 0 11 10" aria-hidden="true">
          <path d="M1.2 5.3 L4.3 8.5 L10.2 1.1" stroke="#0b0b0b" strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </span>
  );
}

function Segmenti({ segmenti }: { segmenti: Segment[] }) {
  return (
    <>
      {segmenti.map((s, i) => (s.b ? <b key={i}>{s.t}</b> : <span key={i}>{s.t}</span>))}
    </>
  );
}

const kletka: CSSProperties = {
  borderRight: `0.75px solid ${RAMKA}`,
  borderBottom: `0.75px solid ${RAMKA}`,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "1.25px 0",
};

const kletkaTekst: CSSProperties = {
  width: KOL_TEKST,
  borderRight: `0.75px solid ${RAMKA}`,
  borderBottom: `0.75px solid ${RAMKA}`,
  padding: "1.25px 4px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
};

function ZaglavenRed({ otmetka, tekst, panel }: { otmetka: boolean; tekst: string; panel: string }) {
  return (
    <div style={{ display: "flex" }}>
      {KOLONI.map((k) => (
        <div key={k} style={{ ...kletka, width: k === "npr" ? 20 : 22, fontSize: 7.3, fontWeight: 700 }}>
          {KOLONA_ETIKET[k]}
        </div>
      ))}
      <div style={{ ...kletkaTekst, flexDirection: "row", alignItems: "flex-start", justifyContent: "flex-start" }}>
        <span style={{ marginTop: 2.2, marginRight: 4, display: "inline-flex" }}>
          <Kutiya otmetka={otmetka} razmer={7.8} />
        </span>
        <span style={{ fontSize: 8.2, lineHeight: 1.3, flex: 1 }}>
          <b>{tekst}</b> с контролен панел <b style={{ textDecoration: "underline" }}>{panel || "………………"}</b>
        </span>
      </div>
    </div>
  );
}

function Red({ red }: { red: IzgledRed }) {
  return (
    <div style={{ display: "flex" }}>
      {KOLONI.map((k) => (
        <div key={k} style={{ ...kletka, width: k === "npr" ? 20 : 22 }}>
          <Kutiya stil={red.kletki[k].stil} otmetka={red.kletki[k].otmetka} />
        </div>
      ))}
      <div style={kletkaTekst}>
        <div style={{ fontSize: 7.4, lineHeight: 1.25 }}>
          {red.kod ? <b>{red.kod} </b> : null}
          <Segmenti segmenti={red.segmenti} />
          {red.podtochki
            ? red.podtochki.map((p, i) => (
                <span key={p.ime}>
                  {i ? " / " : " "}
                  {p.ime}
                  {p.status === "prazno" ? "…" : p.status === "npr" ? " НПр" : " "}
                  {p.status === "ok" ? (
                    <svg width={7.2} height={6.6} viewBox="0 0 11 10" aria-label="проверено" style={{ verticalAlign: "baseline" }}>
                      <path d="M1.2 5.3 L4.3 8.5 L10.2 1.1" stroke="#0b0b0b" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </span>
              ))
            : null}
        </div>
        {red.zabelezhka ? <div style={{ fontSize: 7, color: "#8a1c1c", marginTop: 1.5, lineHeight: 1.3 }}>Забележка: {red.zabelezhka}</div> : null}
      </div>
    </div>
  );
}

export function A4Pregled({ iz }: { iz: Izgled }) {
  const obvivka = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [mashtab, setMashtab] = useState(0.55);
  const [visochina, setVisochina] = useState(842);

  useEffect(() => {
    const el = obvivka.current;
    const a4 = list.current;
    if (!el || !a4) return;
    const izmeri = () => {
      setMashtab(el.clientWidth / 595);
      setVisochina(Math.max(842, a4.scrollHeight));
    };
    izmeri();
    const ro = new ResizeObserver(izmeri);
    ro.observe(el);
    ro.observe(a4);
    return () => ro.disconnect();
  }, []);

  const b = iz.blanka;
  const tablica: CSSProperties = { width: TABLICA, borderTop: `0.75px solid ${RAMKA}`, borderLeft: `0.75px solid ${RAMKA}` };

  return (
    <div ref={obvivka} className={st.a4Obvivka} style={{ height: visochina * mashtab }}>
      <style>{SHRIFT_CSS}</style>
      <div
        ref={list}
        className={st.a4}
        style={{ transform: `scale(${mashtab})`, minHeight: 842 }}
        role="img"
        aria-label={`Преглед на първата страница на протокол № ${iz.nomer}`}
      >
        <div style={{ position: "absolute", top: 10, left: 0, right: 0, textAlign: "center", fontSize: 7.5, letterSpacing: 1.2, color: "#d3d6db" }}>
          ДЕМО · примерен протокол
        </div>

        {/* бланката */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <FirmenZnak firma={{ logo: b.logo, tema: b.tema }} razmer={30} />
            <div style={{ marginLeft: 8 }}>
              <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.4, lineHeight: 1.05, color: b.tema.osnoven }}>{b.kratko.toUpperCase()}</div>
              <div style={{ fontSize: 7, color: "#5b6470", marginTop: 1.5, letterSpacing: 0.3 }}>{b.slogan}</div>
            </div>
          </div>
          <div style={{ maxWidth: 280, textAlign: "right" }}>
            <div style={{ fontSize: 8, fontWeight: 700, marginBottom: 1 }}>{b.ime}</div>
            {b.redove.map((r) => (
              <div key={r} style={{ fontSize: 7, lineHeight: 1.35, color: b.neutralna ? "#9aa0a6" : "#3d4550" }}>
                {r}
              </div>
            ))}
          </div>
        </div>
        <div style={{ height: 1.1, background: b.tema.akcent }} />

        <div style={{ fontSize: 12, fontWeight: 700, textAlign: "center", margin: "5px 0 4px", letterSpacing: 0.2 }}>{iz.zaglavie}</div>

        <div style={{ display: "flex", alignItems: "center", marginLeft: 14, marginBottom: 4, flexWrap: "wrap" }}>
          {iz.vidove.map((v, i) => (
            <span key={v.kod} style={{ display: "inline-flex", alignItems: "center" }}>
              <Kutiya otmetka={v.izbran} razmer={8} />
              <b style={{ fontSize: 9.5, marginLeft: 3.5, marginRight: 12 }}>
                {v.ime} {v.kod}
                {i === iz.vidove.length - 1 ? " обслужване" : ";"}
              </b>
            </span>
          ))}
        </div>

        <div style={{ fontSize: 8.7, lineHeight: 1.38, margin: "0 10px 3px 14px" }}>
          <Segmenti segmenti={iz.vavedenie} />
        </div>
        <div style={{ fontSize: 7.2, fontWeight: 700, marginLeft: 300, marginBottom: 2 }}>{iz.legenda}</div>

        <div style={tablica}>
          <ZaglavenRed otmetka tekst="пожароизвестителна система" panel={iz.sistema.panel} />
          {iz.sistema.redove.map((r) => (
            <Red key={r.id} red={r} />
          ))}
        </div>

        <div style={{ ...tablica, marginTop: 5 }}>
          <ZaglavenRed otmetka={iz.pozharogasitelna.ima} tekst="пожароизвестителна част на пожарогасителна система" panel={iz.pozharogasitelna.panel} />
          <Red red={iz.pozharogasitelna.red} />
        </div>

        <div style={{ display: "flex", marginTop: 7, marginBottom: 1 }}>
          <div style={{ width: 262 }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <b style={{ fontSize: 9, marginRight: 6 }}>Системата работи:</b>
              <Kutiya otmetka={iz.raboti.normalno} razmer={8} />
              <b style={{ fontSize: 9, marginLeft: 4 }}>НОРМАЛНО</b>
            </div>
            <div style={{ display: "flex", alignItems: "center", marginLeft: 89, marginTop: 3 }}>
              <Kutiya otmetka={!iz.raboti.normalno} razmer={8} />
              <b style={{ fontSize: 9, marginLeft: 4 }}>НЕИЗПРАВНОСТИ / ПОВРЕДИ</b>
            </div>
          </div>
          <div style={{ flex: 1, paddingLeft: 8 }}>
            <b style={{ fontSize: 9 }}>ЗАБЕЛЕЖКИ:</b>
            {(iz.raboti.zabelezhki.length ? iz.raboti.zabelezhki : ["Няма."]).map((z, i) => (
              <div key={i} style={{ fontSize: 8.2, lineHeight: 1.4, borderBottom: "0.6px dotted #7a7a7a", paddingBottom: 1, marginTop: i ? 1.5 : 3 }}>
                {z}
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 8.5, margin: "6px 0 2.5px 3.7px" }}>
          По време на обслужването са тествани следните възли и детайли на пожароизвестителната система:
        </div>
        <div style={tablica}>
          <div style={{ display: "flex", fontSize: 7.3 }}>
            <div style={{ ...kletka, width: 22 }}>N0</div>
            <div style={{ ...kletka, width: 326, justifyContent: "flex-start", padding: "1.25px 4px" }}>Наименование/адрес/местоположение</div>
            <div style={{ ...kletka, width: 85, justifyContent: "flex-start", padding: "1.25px 4px" }}>Марка</div>
            <div style={{ ...kletka, width: 70, justifyContent: "flex-start", padding: "1.25px 4px" }}>Количество</div>
          </div>
          {iz.vazli.map((v) => (
            <div key={v.n} style={{ display: "flex", fontSize: 7.5 }}>
              <div style={{ ...kletka, width: 22 }}>{v.n}</div>
              <div style={{ ...kletka, width: 326, justifyContent: "flex-start", padding: "1.25px 4px", display: "block" }}>
                <b>{v.ime}</b>
                {v.mesto ? <span style={{ color: "#444" }}>{` · ${v.mesto}`}</span> : null}
              </div>
              <div style={{ ...kletka, width: 85, justifyContent: "flex-start", padding: "1.25px 4px" }}>{v.marka}</div>
              <div style={{ ...kletka, width: 70, justifyContent: "flex-start", padding: "1.25px 4px", fontWeight: 700 }}>{v.broi}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", marginTop: 6, marginLeft: 33, marginRight: 110 }}>
          <span style={{ marginTop: 2, display: "inline-flex" }}>
            <Kutiya otmetka={iz.dvustranen.otmetka} razmer={7.8} />
          </span>
          <span style={{ fontSize: 8.4, lineHeight: 1.3, marginLeft: 5, flex: 1 }}>{iz.dvustranen.tekst}</span>
        </div>

        <div style={{ fontSize: 10, fontWeight: 700, marginTop: 6, marginLeft: 33 }}>
          Следващо обслужване: месец {iz.sledvashto.mesec} {iz.sledvashto.godina} година
        </div>

        <div style={{ display: "flex", marginTop: 7 }}>
          <div style={{ width: 230 }}>
            <div style={{ fontSize: 9 }}>за Възложителя:</div>
            <div style={{ height: 34, width: 190, borderBottom: "0.8px dotted #444", display: "flex", alignItems: "flex-end" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {iz.vazlozhitel.podpis ? <img src={iz.vazlozhitel.podpis} alt="" style={{ height: 32, maxWidth: 190, objectFit: "contain" }} /> : null}
            </div>
            <div style={{ fontSize: 8.6, marginTop: 2.5 }}>{iz.vazlozhitel.ime}</div>
            <div style={{ fontSize: 6.3, color: "#7c838b", marginTop: 2, lineHeight: 1.3 }}>Подписан електронно. Одитната следа е на последната страница.</div>
          </div>
          <div style={{ width: 230, marginLeft: 40, position: "relative" }}>
            <div style={{ fontSize: 9 }}>за Изпълнителя:</div>
            <div style={{ height: 34, width: 190, borderBottom: "0.8px dotted #444", display: "flex", alignItems: "flex-end" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {iz.izpalnitel.podpis ? <img src={iz.izpalnitel.podpis} alt="" style={{ height: 32, maxWidth: 190, objectFit: "contain" }} /> : null}
            </div>
            <div style={{ fontSize: 8.6, marginTop: 2.5 }}>
              {iz.izpalnitel.ime}
              {iz.izpalnitel.telefon ? `, тел. ${iz.izpalnitel.telefon}` : ""}
            </div>
            <div style={{ fontSize: 7.2, color: "#555", marginTop: 1 }}>{iz.izpalnitel.firma}</div>
            <div
              style={{
                position: "absolute",
                left: 198,
                top: 0,
                width: 60,
                height: 60,
                borderRadius: "50%",
                border: "0.9px dashed #b7bcc2",
                display: "grid",
                placeItems: "center",
                textAlign: "center",
                fontSize: 5.6,
                lineHeight: 1.25,
                color: "#9aa0a6",
                padding: 6,
              }}
            >
              място за печат (качва се веднъж)
            </div>
          </div>
        </div>

        <div style={{ position: "absolute", bottom: 14, left: 46, fontSize: 6.6, color: "#8b939c" }}>{iz.kolontitul}</div>
        <div style={{ position: "absolute", bottom: 14, right: 26, fontSize: 6.6, color: "#a7adb5" }}>Протокол № {iz.nomer} · стр. 1</div>
      </div>
    </div>
  );
}
