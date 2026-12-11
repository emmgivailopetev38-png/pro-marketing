"use client";

import { useEffect, useMemo, useState } from "react";
import { VARIANTI, variant as nameriVariant, type Pravoagalnik } from "./danni";
import { kvm, otDo } from "./format";
import { otDoDumi, type Demo } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import { sglobiProekt } from "./proekt";
import { sametni } from "./smetka";
import st from "./interior.module.css";

/* „За брокера“: листът A5 за клиента на брокера. Краят на демото.
   Кадрите: първо снимките на човека от разходката (за същия вариант), после
   кадри от сцената от готови ъгли, а ако 3D-то не е зареждано, планът. */

const UGLI = [
  { id: "dnevna", ime: "Дневна", staia: "dnevna" },
  { id: "kuhnya", ime: "Кухня", staia: "dnevna" },
  { id: "banya", ime: "Баня", staia: "banya" },
] as const;

type Kadar =
  | { vid: "img"; src: string; ime: string }
  | { vid: "plan"; izrez: Pravoagalnik | undefined; ime: string };

export function EkranBroker({ d }: { d: Demo }) {
  const v = nameriVariant(d.vhod.variant);
  const { vhod, api, status } = d;
  const kluch = [
    vhod.variant,
    vhod.banya,
    vhod.gotvene,
    vhod.gosti,
    vhod.kuche,
    vhod.bezMarki.join(","),
  ].join("|");
  const [ot3d, setOt3d] = useState<{ kluch: string; src: (string | null)[] } | null>(null);

  // Кадрите от сцената се взимат малко след като тя е сменила материалите.
  useEffect(() => {
    if (!api || status !== "gotovo") return;
    const t = window.setTimeout(() => {
      setOt3d({ kluch, src: UGLI.map((u) => api.snimkaOt(u.id)) });
    }, 220);
    return () => window.clearTimeout(t);
  }, [api, status, kluch]);

  const budzheti = useMemo(
    () =>
      VARIANTI.map((x) => ({
        x,
        s:
          x.id === d.vhod.variant
            ? d.smetka
            : sametni(sglobiProekt({ ...d.vhod, variant: x.id })),
      })),
    [d.vhod, d.smetka],
  );

  const moi = d.snimki.filter((s) => s.variant === vhod.variant).slice(-3);
  const kadri: Kadar[] = UGLI.map((u, i) => {
    const moya = moi[i];
    if (moya) return { vid: "img", src: moya.src, ime: `Твоя снимка ${i + 1}` };
    const src = ot3d && ot3d.kluch === kluch ? ot3d.src[i] : null;
    if (src) return { vid: "img", src, ime: u.ime };
    const r = d.proekt.stai.find((s) => s.id === u.staia)?.r;
    return {
      vid: "plan",
      ime: u.ime,
      izrez: r ? { x0: r.x0 - 0.15, y0: r.y0 - 0.15, x1: r.x1 + 0.15, y1: r.y1 + 0.15 } : undefined,
    };
  });

  const o = d.smetka.obshto;

  return (
    <div className={st.broker}>
      <article className={st.a5} aria-labelledby="a5-z">
        <header className={st.a5Glava}>
          <span className={st.a5Logo}>Твоето лого</span>
          <span>Лист за клиента · примерно</span>
        </header>
        <h4 id="a5-z">
          Примерен 3-стаен апартамент · стар строеж · за цялостен ремонт ·{" "}
          {kvm(d.proekt.plosht)}
        </h4>
        <p className={st.a5Variant}>
          Вариант „{v.ime}“ · {v.stil}
        </p>

        <ul className={st.a5Kadri}>
          {kadri.map((k) => (
            <li key={k.ime}>
              {k.vid === "img" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={k.src} alt={`${k.ime}, вариант „${v.ime}“`} />
              ) : (
                <PlanSvg
                  proekt={d.proekt}
                  zaglavie={`${k.ime} отгоре, вариант „${v.ime}“`}
                  izrez={k.izrez}
                  nadpisi={false}
                />
              )}
              <span>{k.ime}</span>
            </li>
          ))}
        </ul>

        <p className={st.a5Budzhet} aria-live="polite">
          С вариант „{v.ime}“ влизаш да живееш с бюджет{" "}
          <b>{otDoDumi(o.ot, o.do)}</b>{" "}
          <span className={st.primerno}>примерно</span>
        </p>
        <dl className={st.a5Redove}>
          {d.smetka.broker.map((r) => (
            <div key={r.id}>
              <dt>{r.ime}</dt>
              <dd>{otDo(r.ot, r.do)}</dd>
            </div>
          ))}
        </dl>
        <p className={st.dreben}>
          Не влизат: дограма, отопление, уреди, осветителни тела и мека мебел.
        </p>

        <div className={st.a5Varianti}>
          <p>Трите варианта, бюджет от–до · примерно</p>
          <ul>
            {budzheti.map(({ x, s }) => (
              <li key={x.id}>
                <button
                  type="button"
                  aria-pressed={x.id === vhod.variant}
                  onClick={() => d.promeni({ variant: x.id })}
                >
                  <span className={st.mostra} aria-hidden="true">
                    {x.mostra.map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </span>
                  <span>
                    <b>{x.ime}</b>
                    {otDoDumi(s.obshto.ot, s.obshto.do)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <p className={st.a5Ai}>
          🤖 Вариантът е предложен от AI агент. Проверен от дизайнер.
        </p>
      </article>

      <div className={st.brokerDeistvie}>
        {!d.brokerGotovo ? (
          <button
            type="button"
            className={`${st.btn} ${st.btnGlaven}`}
            onClick={() => d.setBrokerGotovo(true)}
          >
            Изпрати на брокера
          </button>
        ) : (
          <div className={st.viber} role="status">
            <p className={st.viberGlava}>Viber · брокерът от агенцията</p>
            <div className={st.viberBalon}>
              <p>
                {`Здравей! Ето листа за 3-стайния за цялостен ремонт. С вариант „${v.ime}“ клиентът влиза да живее с бюджет ${otDoDumi(o.ot, o.do)}. В PDF-а са и другите 2 варианта.`}
              </p>
              <p className={st.viberFail}>
                📎 list-za-brokera-variant-{vhod.variant}.pdf · 1 страница
              </p>
            </div>
            <p className={st.dreben}>
              Така изглежда съобщението. В демото нищо не се праща.
            </p>
            <p className={st.gotovo}>Готово за клиента ✓</p>
          </div>
        )}
      </div>
    </div>
  );
}
