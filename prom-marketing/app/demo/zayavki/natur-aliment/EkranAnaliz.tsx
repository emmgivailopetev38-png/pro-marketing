"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  KLIENTI,
  dosieta,
  kg,
  listProizvodstvo,
  zayavkiDuma,
  type Dosie,
} from "./danni";
import type { Sistema } from "./tipove";
import st from "./zayavki.module.css";

const BUKVA_MS = 18;

type Saobshtenie = { id: number; koi: "bot" | "ti"; tekst: string };

/** Екран 4: анализът за вчера. Плочките и съобщението в 8:00 са от същите числа. */
export function EkranAnaliz({ s }: { s: Sistema }) {
  const { ob } = s;
  const dos = dosieta(s.redove);
  const nadolu = dos.filter((d) => d.posoka === "nadolu");
  const nagore = dos.filter((d) => d.posoka === "nagore");
  const [otvoreno, setOtvoreno] = useState<string | null>(null);

  const plochki: { n: number; t: string; akcent?: boolean }[] = [
    { n: ob.obazhdania, t: "обаждания" },
    { n: ob.zayavki, t: "взети заявки", akcent: true },
    { n: ob.neVdignaha, t: "не вдигнаха" },
    { n: ob.zadachi, t: "задачи за търговците" },
    { n: ob.kgFirma[1], t: "кг за Фирма 1" },
    { n: ob.kgFirma[2], t: "кг за Фирма 2" },
    { n: ob.podseteni, t: "реда от подсещане" },
    { n: ob.promoRedove, t: "реда от промоциите" },
  ];

  return (
    <div className={st.ekranTyalo}>
      <p className={st.ekranUvod}>
        Всяка сутрин в 8:00 анализът за вчера идва на телефона ти, в чат или по
        имейл, както ти е удобно. Можеш и да го питаш с думи.
      </p>
      <div className={st.analizMrezha}>
        <TelefonChat s={s} dos={dos} />
        <div className={st.otchet}>
          <div className={st.otchetGlava}>
            <h4>Анализ за вчера, вторник</h4>
            <span>примерни числа</span>
          </div>
          <dl className={st.plochki}>
            {plochki.map((x) => (
              <div
                key={x.t}
                className={st.plochka}
                data-akcent={x.akcent ? "1" : undefined}
              >
                <dt>{x.t}</dt>
                <dd className={st.plochkaChislo}>{kg(x.n)}</dd>
              </div>
            ))}
          </dl>

          <Grupa
            ime="Поръчват по-малко от обичайното"
            dos={nadolu}
            otvoreno={otvoreno}
            setOtvoreno={setOtvoreno}
          />
          <Grupa
            ime="Поръчват повече от обичайното"
            dos={nagore}
            otvoreno={otvoreno}
            setOtvoreno={setOtvoreno}
          />
        </div>
      </div>
      <p className={st.dreben}>
        Това тук са примери. Ти казваш какво да следи и го разширяваме, когато
        ти потрябва още нещо.
      </p>
    </div>
  );
}

function Grupa({
  ime,
  dos,
  otvoreno,
  setOtvoreno,
}: {
  ime: string;
  dos: Dosie[];
  otvoreno: string | null;
  setOtvoreno: (x: string | null) => void;
}) {
  return (
    <section className={st.grupa}>
      <h5 className={st.grupaZ}>{ime}</h5>
      {dos.length === 0 ? (
        <p className={st.dreben}>Няма такива клиенти вчера.</p>
      ) : (
        <ul className={st.grupaRedove}>
          {dos.map((d) => {
            const otv = otvoreno === d.k.id;
            return (
              <li key={d.k.id}>
                <button
                  type="button"
                  className={st.grupaBtn}
                  aria-expanded={otv}
                  aria-controls={`dosie-${d.k.id}`}
                  onClick={() => setOtvoreno(otv ? null : d.k.id)}
                >
                  <b>{d.k.ime}</b>
                  <span>
                    {d.tazi} кг тази седмица, обичайно {d.obichayno}
                  </span>
                </button>
                {otv ? <Dosieto d={d} /> : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Малкото досие: заявките по седмици (6 стълбчета, последното е тази седмица) и обичайното като линия. */
function Dosieto({ d }: { d: Dosie }) {
  const max = Math.max(...d.sedmici, d.obichayno) * 1.15;
  const etiketi = [
    "преди 5 седм.",
    "преди 4",
    "преди 3",
    "преди 2",
    "миналата",
    "тази",
  ];
  return (
    <div id={`dosie-${d.k.id}`} className={st.dosie}>
      <p className={st.dosieRed}>
        Обичайно <b>{d.obichayno} кг</b> на седмица, тази седмица{" "}
        <b>{d.tazi} кг</b>. Обслужва го търговец {d.k.targovec}.
      </p>
      <div
        className={st.stalbove}
        role="img"
        aria-label={`Кг по седмици: ${d.sedmici.join(", ")}. Обичайно ${d.obichayno}.`}
      >
        <span
          className={st.obichaynoLiniya}
          style={{ bottom: `${(d.obichayno / max) * 100}%` } as CSSProperties}
          aria-hidden="true"
        />
        {d.sedmici.map((x, i) => {
          const tazi = i === d.sedmici.length - 1;
          return (
            <span
              key={i}
              className={st.stalbKolona}
              title={`${etiketi[i]}: ${x} кг`}
            >
              {tazi ? <span className={st.stalbStoynost}>{x}</span> : null}
              <span
                className={st.stalb}
                data-tazi={tazi ? "1" : undefined}
                style={{ height: `${(x / max) * 100}%` }}
              />
            </span>
          );
        })}
      </div>
      <div className={st.stalbEtiketi} aria-hidden="true">
        {etiketi.map((e) => (
          <span key={e}>{e}</span>
        ))}
      </div>
      <p className={st.dreben}>
        Пунктирът е обичайното. Седмиците са примерни.
      </p>
    </div>
  );
}

/* ───────── телефонът: съобщението в 8:00 и „Питай го“ в същия чат ───────── */

function TelefonChat({ s, dos }: { s: Sistema; dos: Dosie[] }) {
  const { ob } = s;
  const [chat, setChat] = useState<Saobshtenie[]>([]);
  const [bukvi, setBukvi] = useState(0);
  const chatRef = useRef<HTMLDivElement>(null);

  const posledno = chat[chat.length - 1];
  const pishe = posledno?.koi === "bot" && bukvi < posledno.tekst.length;

  useEffect(() => {
    if (!pishe) return;
    const tm = window.setTimeout(() => setBukvi((b) => b + 2), BUKVA_MS);
    return () => window.clearTimeout(tm);
  }, [pishe, bukvi]);

  useEffect(() => {
    const el = chatRef.current;
    if (el)
      el.scrollTo({
        top: el.scrollHeight,
        behavior: s.namaleno ? "auto" : "smooth",
      });
  }, [chat.length, bukvi, s.namaleno]);

  const pitania: { v: string; o: () => string }[] = [
    {
      v: "Кой поръча по-малко от обичайното?",
      o: () => {
        const n = dos.filter((d) => d.posoka === "nadolu");
        if (n.length === 0)
          return "Вчера никой не е поръчал по-малко от обичайното.";
        return n
          .map(
            (d) =>
              `${d.k.ime}: ${d.tazi} кг тази седмица, обичайно ${d.obichayno}.`,
          )
          .join(" ");
      },
    },
    {
      v: "Кой артикул върви най-много?",
      o: () => {
        const l = listProizvodstvo(s.redove);
        const vsichki = [...l[1], ...l[2]].sort((a, b) => b.kg - a.kg);
        if (vsichki.length === 0)
          return "Вчера няма заявки, затова няма и класиране.";
        const [a, b] = vsichki;
        return b
          ? `${a.art.ime}: ${kg(a.kg)} кг за утре. След него: ${b.art.ime}, ${kg(b.kg)} кг.`
          : `${a.art.ime}: ${kg(a.kg)} кг за утре.`;
      },
    },
    {
      v: "Колко заявки взе всеки търговец?",
      o: () => {
        const agent = `Агентът: ${ob.zayavki} ${zayavkiDuma(ob.zayavki)} по телефона.`;
        const t = (n: 1 | 2) =>
          KLIENTI.filter(
            (k) =>
              k.targovec === n &&
              !s.agent[k.id] &&
              (s.targovski[k.id]?.length ?? 0) > 0,
          ).length;
        const t1 = t(1);
        const t2 = t(2);
        if (t1 + t2 === 0)
          return `${agent} Търговците още не са въвели заявки от телефона.`;
        return `${agent} Търговец 1: ${t1}. Търговец 2: ${t2}.`;
      },
    },
  ];

  const pitai = (i: number) => {
    const p = pitania[i];
    const otg = p.o();
    setChat((c) => [
      ...c,
      { id: c.length * 2, koi: "ti", tekst: p.v },
      { id: c.length * 2 + 1, koi: "bot", tekst: otg },
    ]);
    setBukvi(s.namaleno ? otg.length : 0);
  };

  return (
    <div className={st.chatTel}>
      <div className={st.chatTelGlava}>
        <span className={st.chatTelAvatar} aria-hidden="true">
          НА
        </span>
        <span>
          <b>Натур Алимент</b>
          <span>сутрешният анализ</span>
        </span>
      </div>
      <div
        ref={chatRef}
        className={st.chatTelTyalo}
        role="log"
        aria-label="Чатът с анализа"
        tabIndex={0}
      >
        <p className={st.chatChas}>сряда, 8:00</p>
        <div className={st.chatBot}>
          <p>
            <b>Натур Алимент · вчера</b>
          </p>
          <p>
            📞 Обаждания: {ob.obazhdania} · заявки {ob.zayavki} · не вдигнаха{" "}
            {ob.neVdignaha}
          </p>
          <p>
            🥩 Фирма 1: {kg(ob.kgFirma[1])} кг · ❄ Фирма 2: {kg(ob.kgFirma[2])}{" "}
            кг
          </p>
          <p>
            🔔 Подсетени редове: {ob.podseteni} · 🏷 от промоциите:{" "}
            {ob.promoRedove}
          </p>
          {ob.malki.length > 0 ? (
            <p>
              ⚠️ По-малка заявка от обичайното:{" "}
              {ob.malki.map((k) => k.ime).join(", ")}
            </p>
          ) : null}
          <p>✅ Задачи за търговците: {ob.zadachi}</p>
        </div>
        {chat.map((m, i) => {
          const tekst =
            i === chat.length - 1 && m.koi === "bot"
              ? m.tekst.slice(0, bukvi)
              : m.tekst;
          return (
            <div key={m.id} className={m.koi === "ti" ? st.chatTi : st.chatBot}>
              <p
                aria-hidden={
                  m.koi === "bot" && i === chat.length - 1 && pishe
                    ? true
                    : undefined
                }
              >
                {tekst}
              </p>
            </div>
          );
        })}
      </div>
      <p className={st.skrito} aria-live="polite">
        {posledno?.koi === "bot" && !pishe ? posledno.tekst : ""}
      </p>
      <div className={st.chatPitai}>
        <p>Питай го:</p>
        {pitania.map((p, i) => (
          <button
            key={p.v}
            type="button"
            onClick={() => pitai(i)}
            disabled={pishe}
          >
            {p.v}
          </button>
        ))}
      </div>
      <p className={st.chatDreben}>
        Примерни отговори. В системата смята по твоите данни.
      </p>
    </div>
  );
}
