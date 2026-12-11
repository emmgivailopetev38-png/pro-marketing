"use client";

import {
  KUHNI,
  MASI,
  VAPROSI,
  VAPROSI_PRIMERI,
  VARIANTI,
  variant as nameriVariant,
} from "./danni";
import { chislo } from "./format";
import { KLIENT_URL, Otmetka, type Demo } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import type { Vhod } from "./tipove";
import st from "./interior.module.css";

/* „Въпросник“: формата на телефона на клиента. Трите въпроса и стилът сменят
   проекта веднага; останалите са попълнени примери. Пълният вход с всичките
   около 50 въпроса е на отделна страница (KLIENT_URL). */

function Vapros<K extends "gotvene" | "gosti" | "kuche">({
  d,
  klyuch,
}: {
  d: Demo;
  klyuch: K;
}) {
  const v = VAPROSI[klyuch];
  const izbrano = d.vhod[klyuch];
  return (
    <fieldset className={st.telVapros}>
      <legend>{v.vapros}</legend>
      <div className={st.telOtgovori}>
        {v.otgovori.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={izbrano === o.id}
            onClick={() => d.promeni({ [klyuch]: o.id } as Partial<Vhod>)}
          >
            {o.tekst}
          </button>
        ))}
      </div>
      <p className={st.agentRed} aria-live="polite">
        <span>Агентът смени:</span> {d.proekt.belezhki[klyuch]}
      </p>
    </fieldset>
  );
}

function sGlavna(t: string): string {
  return t.charAt(0).toLocaleUpperCase("bg") + t.slice(1);
}

export function EkranVaprosnik({ d }: { d: Demo }) {
  const kuhnya = KUHNI[d.vhod.gotvene];
  const masa = MASI[d.vhod.gosti];
  const v = nameriVariant(d.vhod.variant);
  const dnevna = d.proekt.stai.find((s) => s.id === "dnevna")?.r;

  const vizhV3d = () => {
    d.letiDo("kuhnya");
    d.zapochni3d();
    d.idi("3d");
  };

  return (
    <div className={st.vaprosnik}>
      <div className={st.telefon}>
        <div className={st.telGlava}>
          <b>Вашият нов дом</b>
          <span>Въпросник за семейството</span>
        </div>
        <div className={st.telTyalo}>
          <Vapros d={d} klyuch="gotvene" />
          <Vapros d={d} klyuch="gosti" />
          <Vapros d={d} klyuch="kuche" />

          <fieldset className={st.telVapros}>
            <legend>Кой стил харесвате?</legend>
            <div className={st.telStilove}>
              {VARIANTI.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={d.vhod.variant === x.id}
                  onClick={() => d.promeni({ variant: x.id })}
                >
                  <span className={st.telMostra} aria-hidden="true">
                    {x.mostra.map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </span>
                  {x.ime}
                </button>
              ))}
            </div>
            <p className={st.agentRed} aria-live="polite">
              <span>Агентът показва първо:</span> вариант „{v.ime}“
            </p>
          </fieldset>

          <p className={st.telPopalneno}>Още отговори от клиента</p>
          <ul className={st.telPrimeri}>
            {VAPROSI_PRIMERI.map((p) => (
              <li key={p.vapros}>
                <span>{p.vapros}</span>
                <b>
                  <Otmetka /> {p.otgovor}
                </b>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={st.vaprosnikStrana}>
        <h4>Какво смени агентът в проекта</h4>
        <dl className={st.promeni} aria-live="polite">
          <div>
            <dt>Кухня</dt>
            <dd>{sGlavna(kuhnya.opisanie)}</dd>
          </div>
          <div>
            <dt>Маса</dt>
            <dd>
              {chislo(masa.sh)} × {chislo(masa.d)} м, {masa.mesta} места
            </dd>
          </div>
          <div>
            <dt>Под</dt>
            <dd>{d.proekt.materiali.pod.ime}</dd>
          </div>
        </dl>
        {dnevna ? (
          <figure className={st.list}>
            <PlanSvg
              proekt={d.proekt}
              zaglavie={`Дневната с кухнята отгоре: ${kuhnya.opisanie}, маса за ${masa.mesta}`}
              izrez={{
                x0: dnevna.x0 - 0.3,
                y0: dnevna.y0 - 0.3,
                x1: dnevna.x1 + 0.3,
                y1: dnevna.y1 + 0.3,
              }}
              nadpisi={false}
            />
            <figcaption>Дневната с кухнята, отгоре.</figcaption>
          </figure>
        ) : null}
        <button
          type="button"
          className={`${st.btn} ${st.btnVtori}`}
          onClick={vizhV3d}
        >
          Виж кухнята в 3D
        </button>
        <p className={st.dreben}>
          Тук са само 3 въпроса от около 50. Клиентът ги попълва сам от
          телефона си, във входа за клиента.
        </p>
        <a href={KLIENT_URL} className={`${st.btn} ${st.btnGlaven}`}>
          Отвори входа за клиента: всичките 50 въпроса →
        </a>
      </div>
    </div>
  );
}
