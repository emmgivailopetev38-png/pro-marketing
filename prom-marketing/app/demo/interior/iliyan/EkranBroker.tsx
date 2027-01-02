"use client";

import { useEffect, useMemo, useState } from "react";
import { KLASOVE, SIGNATURE, VARIANTI, variant as nameriVariant, type Pravoagalnik } from "./danni";
import { kvm, otDo } from "./format";
import { KlasIzbor } from "./KlasIzbor";
import { NE_VLIZAT, otDoDumi, type Demo } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import { sglobiProekt } from "./proekt";
import { izberi } from "./proekt-materiali";
import { sametni } from "./smetka";
import { TabloKletki } from "./TabloKletki";
import st from "./interior.module.css";
import tb from "./tablo.module.css";

/* „Табло“: таблото на варианта във формата на неговите табла (STYLE 06):
   стил и кадър, цветова палитра, бюджетен диапазон по клас, после клетките
   с марка и артикул. Краят на демото: отива при клиента и при брокера.
   Кадрите: първо снимките на човека, после кадри от сцената, иначе планът. */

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
  // стилът на кадрите е вариантът (не „Топла класика“ от разходката) и е част от ключа
  const kluch = ["stil:" + vhod.variant, vhod.variant, vhod.klas, vhod.mivka, vhod.gotvene, vhod.gosti, vhod.kuche, vhod.bezMarki.join(",")].join("|");
  const [ot3d, setOt3d] = useState<{ kluch: string; src: (string | null)[] } | null>(null);

  // Кадрите от сцената се взимат малко след като тя е сменила материалите.
  useEffect(() => {
    if (!api || status !== "gotovo") return;
    const t = window.setTimeout(() => {
      setOt3d({ kluch, src: api.snimkiOt(UGLI.map((u) => u.id), vhod.variant) });
    }, 220);
    return () => window.clearTimeout(t);
  }, [api, status, kluch, vhod.variant]);

  const izbor = useMemo(() => izberi(vhod).izbor, [vhod]);
  // Бюджетът за двата класа на този вариант (единият е текущата сметка).
  const poKlas = useMemo(
    () =>
      KLASOVE.map((k) => ({
        k,
        s: k.id === vhod.klas ? d.smetka : sametni(sglobiProekt({ ...vhod, klas: k.id })),
      })),
    [vhod, d.smetka],
  );
  const budzheti = useMemo(
    () =>
      VARIANTI.map((x) => ({
        x,
        s: x.id === vhod.variant ? d.smetka : sametni(sglobiProekt({ ...vhod, variant: x.id })),
      })),
    [vhod, d.smetka],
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
  const klas = KLASOVE.find((k) => k.id === vhod.klas) ?? KLASOVE[0];

  return (
    <div className={st.broker}>
      <KlasIzbor d={d} />

      <article className={`${st.a5} ${tb.tablo}`} aria-labelledby="a5-z">
        <header className={st.a5Glava}>
          <span className={st.a5Logo}>Твоето лого</span>
          <span>Табло на варианта · примерно</span>
        </header>
        <p className={tb.tabloStil}>{v.tablo ?? "Стил"} · ниво {klas.ime}</p>
        <h4 id="a5-z" className={tb.tabloIme}>{v.ime}</h4>
        <p className={st.a5Variant}>
          {v.stil}
          {v.tablo ? ` · сглобен по таблото ти ${v.tablo}` : ""}
        </p>
        <p className={st.a5Variant}>
          Къща по твоя чертеж · план кота ±0,00 · {kvm(d.proekt.plosht)} полезна площ
        </p>

        <div className={tb.tabloGore}>
          <ul className={`${st.a5Kadri} ${tb.kadri}`}>
            {kadri.map((k) => (
              <li key={k.ime}>
                {k.vid === "img" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={k.src} alt={`${k.ime}, „${v.ime}“`} />
                ) : (
                  <PlanSvg proekt={d.proekt} zaglavie={`${k.ime} отгоре, „${v.ime}“`} izrez={k.izrez} nadpisi={false} />
                )}
                <span>{k.ime}</span>
              </li>
            ))}
          </ul>

          <div className={tb.tabloDyasno}>
            <section aria-labelledby="paleta-z">
              <h5 id="paleta-z" className={tb.zaglavie}>Цветова палитра</h5>
              <ul className={tb.paleta}>
                {v.paleta.map((c) => (
                  <li key={c.ime}>
                    <i style={{ background: c.cvyat }} aria-hidden="true" />
                    <span>{c.ime}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="budzhet-z">
              <h5 id="budzhet-z" className={tb.zaglavie}>
                Бюджетен диапазон <span className={st.primerno}>примерно</span>
              </h5>
              <dl className={tb.budzhet} aria-live="polite">
                {poKlas.map(({ k, s }) => (
                  <div key={k.id} data-akt={k.id === vhod.klas ? "1" : undefined}>
                    <dt>
                      {k.ime} <small>{k.opis}</small>
                    </dt>
                    <dd>{otDo(s.obshto.ot, s.obshto.do)}</dd>
                  </div>
                ))}
                <div>
                  <dt>{SIGNATURE.ime}</dt>
                  <dd className={tb.signature}>{SIGNATURE.tekst}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>

        <TabloKletki v={v} izbor={izbor} />

        <p className={st.a5Budzhet} aria-live="polite">
          С „{v.ime}“ · {klas.ime} влизаш да живееш с бюджет <b>{otDoDumi(o.ot, o.do)}</b>{" "}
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
        <p className={st.dreben}>{NE_VLIZAT}</p>

        <div className={st.a5Varianti}>
          <p>Трите варианта, {klas.ime}, бюджет от–до · примерно</p>
          <ul>
            {budzheti.map(({ x, s }) => (
              <li key={x.id}>
                <button type="button" aria-pressed={x.id === vhod.variant} onClick={() => d.promeni({ variant: x.id })}>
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

        <p className={st.a5Ai}>🤖 Вариантът е предложен от AI агент. Проверен от дизайнер.</p>
      </article>

      <div className={st.brokerDeistvie}>
        {!d.brokerGotovo ? (
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => d.setBrokerGotovo(true)}>
            Изпрати на брокера
          </button>
        ) : (
          <div className={st.viber} role="status">
            <p className={st.viberGlava}>Viber · брокерът от агенцията</p>
            <div className={st.viberBalon}>
              <p>
                {`Здравей! Ето таблото за новата къща по чертежа. С „${v.ime}“ (${klas.ime}) интериорът излиза с бюджет ${otDoDumi(o.ot, o.do)}. В PDF-а са и другите 2 варианта.`}
              </p>
              <p className={st.viberFail}>📎 tablo-variant-{vhod.variant}.pdf · 1 страница</p>
            </div>
            <p className={st.dreben}>Така изглежда съобщението. В демото нищо не се праща.</p>
            <p className={st.gotovo}>Готово за клиента ✓</p>
          </div>
        )}
      </div>
    </div>
  );
}
