"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  STAI,
  ZP_CHERTEZH,
  KLASOVE,
  MARKI,
  PRODUKTI,
  VAPROSI,
  VAPROSI_PRIMERI,
  VARIANTI,
  variant as nameriVariant,
} from "./danni";
import { kvm } from "./format";
import { Otmetka, PLAY, broiDuma, otDoDumi, type Demo } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import st from "./interior.module.css";

/* „Как се направи“: агентът минава пътя си отначало, по едно събитие на 3–4 s.
   Всяко число е от proekt и smetka. Без часове: само какво прави и какво излезе. */

const PAUZI = [3200, 3600, 3400, 4200, 3600, 4000];

type Sabitie = { ime: string; tyalo: ReactNode };

export function AgentRun({ d }: { d: Demo }) {
  const [stapka, setStapka] = useState(-1); // -1: още не е пуснат
  const [teche, setTeche] = useState(false);

  const p = d.proekt;
  const s = d.smetka;
  const v = nameriVariant(d.vhod.variant);
  const banya = STAI.find((x) => x.id === "banya");
  const razresheni = MARKI.filter((m) => m.vSmetkata && !d.vhod.bezMarki.includes(m.id));
  const klas = KLASOVE.find((k) => k.id === d.vhod.klas)?.ime ?? "";
  const produkti = PRODUKTI.filter((x) => !x.marka || !d.vhod.bezMarki.includes(x.marka));
  const otgovor = (k: "gotvene" | "gosti" | "kuche") =>
    VAPROSI[k].otgovori.find((o) => o.id === d.vhod[k])?.tekst ?? "";

  const SABITIA: Sabitie[] = [
    {
      ime: "Чете чертежа",
      tyalo: (
        <>
          <p>
            Пренесох плана от чертежа: {p.stai.length} помещения с {kvm(p.plosht)} полезна площ. Застроената е {kvm(ZP_CHERTEZH)}.
            Банята е {kvm(banya?.plosht ?? 0)}, WC отделно.
          </p>
          <PlanSvg proekt={p} zaglavie="Планът по чертежа" className={st.agentPlan} />
        </>
      ),
    },
    {
      ime: "Чете въпросника",
      tyalo: (
        <ul className={st.chipove}>
          <li>Готвят: {otgovor("gotvene")}</li>
          <li>Гости: {otgovor("gosti")}</li>
          <li>Куче: {otgovor("kuche")}</li>
          <li>{VAPROSI_PRIMERI[0]?.otgovor}</li>
        </ul>
      ),
    },
    {
      ime: "Подбира от марките в системата",
      tyalo: (
        <p>
          Ползвам само {broiDuma(razresheni.length, "марка", "марки")} и{" "}
          {broiDuma(produkti.length, "артикул", "артикула")} от каталога ти. Клас: {klas}.
        </p>
      ),
    },
    {
      ime: "Подрежда мебелите в мащаб",
      tyalo: (
        <>
          <p>
            {broiDuma(p.mebeli.length, "предмет", "предмета")}, всеки с
            истинския си размер. Направих{" "}
            {broiDuma(p.proverki.length, "проверка", "проверки")} на мащаба в банята.
          </p>
          {p.popravki.map((x) => (
            <p key={x.tekst} className={st.popravkaMalka}>
              {x.tekst}
            </p>
          ))}
        </>
      ),
    },
    {
      ime: "Прави 3 варианта",
      tyalo: (
        <ul className={st.chipove}>
          {VARIANTI.map((x) => (
            <li key={x.id}>
              <span className={st.mostra} aria-hidden="true">
                {x.mostra.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              {x.ime}
            </li>
          ))}
        </ul>
      ),
    },
    {
      ime: "Смята количествата",
      tyalo: (
        <p>
          Стени за боя {kvm(s.ploshti.steni)}, подове {kvm(s.ploshti.podove)},
          плочки {kvm(s.ploshti.plochki)}, плоскости в кухнята{" "}
          {kvm(s.ploshti.ploskostiKuhnya)}. В сметката са{" "}
          {broiDuma(s.redove.length, "ред", "реда")}. За „{v.ime}“:{" "}
          {otDoDumi(s.obshto.ot, s.obshto.do)}, примерно.
        </p>
      ),
    },
  ];
  const krai = SABITIA.length;

  useEffect(() => {
    if (!teche || stapka < 0 || stapka >= krai) return;
    const t = window.setTimeout(
      () => setStapka((x) => Math.min(krai, x + 1)),
      PAUZI[stapka] ?? 3500,
    );
    return () => window.clearTimeout(t);
  }, [teche, stapka, krai]);

  const pusni = () => {
    if (d.namaleno) {
      setStapka(krai);
      setTeche(false);
      return;
    }
    setStapka(0);
    setTeche(true);
  };

  const gotovo = stapka >= krai;
  const vidimi = stapka < 0 ? 0 : Math.min(stapka + 1, krai);

  return (
    <div className={st.agent}>
      <div className={st.agentButoni}>
        <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={pusni}>
          {PLAY} Пусни агента отначало
        </button>
        {stapka >= 0 && !gotovo ? (
          <>
            <button
              type="button"
              className={`${st.btn} ${st.btnTih} ${st.btnMalak}`}
              onClick={() => setTeche((x) => !x)}
            >
              {teche ? "⏸ Пауза" : `${PLAY} Продължи`}
            </button>
            <button
              type="button"
              className={`${st.btn} ${st.btnTih} ${st.btnMalak}`}
              onClick={() => {
                setStapka(krai);
                setTeche(false);
              }}
            >
              Покажи края
            </button>
          </>
        ) : null}
      </div>

      {stapka < 0 ? (
        <p className={st.dreben}>
          Агентът минава пътя от размерите до сметката стъпка по стъпка.
        </p>
      ) : null}

      <ol className={st.agentSpisak} aria-live="polite">
        {SABITIA.slice(0, vidimi).map((x, i) => {
          const tekushto = i === stapka && !gotovo;
          return (
            <li key={x.ime} data-tekushto={tekushto ? "1" : undefined}>
              <p className={st.agentIme}>
                <span className={st.agentZnak} aria-hidden="true">
                  {tekushto ? <span className={st.agentTochka} /> : <Otmetka />}
                </span>
                {x.ime}
                {tekushto ? <span className={st.agentRaboti}>работи…</span> : null}
              </p>
              <div className={st.agentTyalo}>{x.tyalo}</div>
            </li>
          );
        })}
      </ol>

      {gotovo ? (
        <p className={st.gotovo} role="status">
          Готово: 3 варианта · 3D разходка · сметка ✓
        </p>
      ) : null}
    </div>
  );
}
