"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Firma } from "@/lib/protokol/firmi";
import { PodpisPole, type PodpisPoleApi } from "./PodpisPole";
import { FirmenZnak } from "./Znak";
import st from "./protokol.module.css";

/**
 * „📲 Клиентът подписва от своя телефон“ — в демото е симулация без сървър:
 * показва какво получава клиентът (линк или QR) и какво вижда на телефона си.
 * Подписът, който положи тук, влиза в протокола с отбелязан начин „от своя
 * телефон (симулация)“ в одитната следа.
 */

type Rezyume = { nomer: string; obekt: string; vid: string; datum: string; raboti: string; sledvashto: string; tehnik: string };

/** Декоративен QR (не се сканира) — същият за един и същ протокол. */
function PrimerenQr({ seme }: { seme: string }) {
  const n = 25;
  const kletki = useMemo(() => {
    let h = 2166136261;
    for (const ch of seme) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rnd = () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return ((h >>> 0) % 1000) / 1000;
    };
    const out: [number, number][] = [];
    const vOko = (x: number, y: number) =>
      [
        [0, 0],
        [n - 7, 0],
        [0, n - 7],
      ].some(([ox, oy]) => x >= ox - 1 && x <= ox + 7 && y >= oy - 1 && y <= oy + 7);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!vOko(x, y) && rnd() > 0.52) out.push([x, y]);
    return out;
  }, [seme]);
  const oko = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect x={ox} y={oy} width={7} height={7} fill="#111" />
      <rect x={ox + 1} y={oy + 1} width={5} height={5} fill="#fff" />
      <rect x={ox + 2} y={oy + 2} width={3} height={3} fill="#111" />
    </g>
  );
  return (
    <svg className={st.qr} viewBox={`0 0 ${n} ${n}`} role="img" aria-label="Примерен код за подпис (в демото не се сканира)" shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" />
      {kletki.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x} y={y} width={1} height={1} fill="#111" />
      ))}
      {oko(0, 0)}
      {oko(n - 7, 0)}
      {oko(0, n - 7)}
    </svg>
  );
}

export function OtTelefona({
  firma,
  rezyume,
  ime,
  onPodpis,
  onZatvori,
}: {
  firma: Firma;
  rezyume: Rezyume;
  ime: string;
  onPodpis: (p: { png: string; ime: string; vreme: string }) => void;
  onZatvori: () => void;
}) {
  const [ekran, setEkran] = useState<"link" | "telefon">("link");
  const [imeKlient, setImeKlient] = useState(ime);
  const [saglasie, setSaglasie] = useState(false);
  const [prazno, setPrazno] = useState(true);
  const pole = useRef<PodpisPoleApi>(null);
  const zatvori = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    zatvori.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onZatvori();
    window.addEventListener("keydown", esc);
    const staro = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = staro;
    };
  }, [onZatvori]);

  const podpishi = () => {
    const png = pole.current?.kamPng();
    if (!png || !imeKlient.trim() || !saglasie) return;
    onPodpis({ png, ime: imeKlient.trim(), vreme: new Date(pole.current?.posledno() ?? Date.now()).toISOString() });
  };

  return (
    <div className={st.modal} role="dialog" aria-modal="true" aria-labelledby="ot-telefona-zaglavie" onClick={(e) => e.target === e.currentTarget && onZatvori()}>
      <div className={st.modalKutiya}>
        <div className={st.modalGore}>
          <h2 id="ot-telefona-zaglavie" className={st.zaglavie} style={{ margin: 0 }}>
            📲 Подпис от телефона на клиента
          </h2>
          <button ref={zatvori} type="button" className={st.zatvori} onClick={onZatvori} aria-label="Затвори">
            ×
          </button>
        </div>

        {ekran === "link" ? (
          <>
            <p className={st.podzaglavie} style={{ marginTop: 8 }}>
              Клиентът не е до вас или иска да подпише на своя телефон. Получава личен линк по SMS, Viber или имейл, или сканира кода от
              вашия екран.
            </p>
            <div className={st.qrRed}>
              <PrimerenQr seme={`${rezyume.nomer}-${rezyume.obekt}`} />
              <div>
                <div style={{ fontWeight: 800 }}>Протокол № {rezyume.nomer}</div>
                <div className={st.malko}>{rezyume.obekt}</div>
                <div className={st.malko} style={{ marginTop: 6 }}>
                  Примерен код. В демото не се сканира.
                </div>
              </div>
            </div>
            <button type="button" className={`${st.btn} ${st.btnShirok}`} style={{ marginTop: 16 }} onClick={() => setEkran("telefon")}>
              Вижте какво вижда клиентът →
            </button>
          </>
        ) : (
          <>
            <p className={st.malko} style={{ margin: "8px 0 0", textAlign: "center" }}>
              Екранът на телефона на клиента (симулация)
            </p>
            <div className={st.telefon}>
              <div className={st.telefonGore}>
                <span className={st.znakKutiya} style={{ width: 32, height: 32, borderRadius: 8 }}>
                  <FirmenZnak firma={firma} razmer={20} />
                </span>
                {firma.kratko}
              </div>
              <div className={st.telefonVatre}>
                <div style={{ fontWeight: 800, fontSize: 17, lineHeight: 1.25 }}>Протокол № {rezyume.nomer} очаква вашия подпис</div>
                <dl className={st.rezyume} style={{ fontSize: 14 }}>
                  <dt>Обект</dt>
                  <dd>{rezyume.obekt}</dd>
                  <dt>Обслужване</dt>
                  <dd>{rezyume.vid}</dd>
                  <dt>Дата</dt>
                  <dd>{rezyume.datum}</dd>
                  <dt>Системата</dt>
                  <dd>{rezyume.raboti}</dd>
                  <dt>Следващо</dt>
                  <dd>{rezyume.sledvashto}</dd>
                  <dt>Техник</dt>
                  <dd>{rezyume.tehnik}</dd>
                </dl>
                <p className={st.malko} style={{ margin: "8px 0 0" }}>
                  Целият протокол (PDF) се отваря тук. В демото е пропуснато.
                </p>
                <label className={st.pole}>
                  <span>Вашето име</span>
                  <input className={st.vhod} value={imeKlient} onChange={(e) => setImeKlient(e.target.value)} autoComplete="name" />
                </label>
                <PodpisPole
                  ref={pole}
                  visochina={150}
                  etiket="Подпис на клиента на неговия телефон"
                  onPromqna={(s) => setPrazno(s.prazno)}
                />
                <label className={st.otmetka}>
                  <input type="checkbox" checked={saglasie} onChange={(e) => setSaglasie(e.target.checked)} />
                  <span>Прочетох протокола и го подписвам с електронен подпис.</span>
                </label>
                <button
                  type="button"
                  className={`${st.btn} ${st.btnShirok}`}
                  style={{ marginTop: 12 }}
                  disabled={prazno || !imeKlient.trim() || !saglasie}
                  onClick={podpishi}
                >
                  Подписвам
                </button>
              </div>
            </div>
            <button type="button" className={st.vrazka} style={{ display: "block", margin: "10px auto 0" }} onClick={() => setEkran("link")}>
              ← Обратно
            </button>
          </>
        )}
      </div>
    </div>
  );
}
