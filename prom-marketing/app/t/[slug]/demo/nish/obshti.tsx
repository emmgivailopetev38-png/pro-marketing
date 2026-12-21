"use client";

import { useEffect, useState } from "react";
import { IZTOCHNIK_IME, spec, type Zapis } from "./danni";
import { NASTROIKI_NACHALO, celiyDen, denPoSpec, sedmica, type Napomnyane } from "./smetki";
import e from "./ekrani.module.css";

/* Общите парчета: числото, което светва, етикетите на часа, малкият график и отчетът. */

/** Число, което светва за миг, когато се смени (без анимация при „Намали движението“). */
export function Broi({ n }: { n: number }) {
  return (
    <span key={n} className={e.broi}>
      {n.toLocaleString("bg-BG")}
    </span>
  );
}

/** Етикетите на един час: откъде е, ново семейство, от чакащите, чака потвърждение. */
export function Etiketi({ z }: { z: Zapis }) {
  return (
    <span className={e.etiketi}>
      {z.opit ? <span className={`${e.et} ${e.etVie}`}>Вашият опит</span> : <span className={e.et}>{IZTOCHNIK_IME[z.iztochnik]}</span>}
      {z.novo ? <span className={`${e.et} ${e.etNovo}`}>ново семейство</span> : null}
      {z.otChakashti ? <span className={`${e.et} ${e.etZel}`}>от чакащите</span> : null}
      {z.status === "chaka" ? <span className={`${e.et} ${e.etZhalto}`}>чака потвърждение</span> : null}
    </span>
  );
}

export const Tochka = ({ id }: { id: Zapis["spec"] }) => <span className={e.tochka} style={{ background: spec(id).cvyat }} aria-hidden="true" />;

/** Малката картинка на утрешния график с „✓“ (началото и краят на страницата). */
export function GrafikMini({ opiti = [] }: { opiti?: Zapis[] }) {
  const kol = denPoSpec(celiyDen(opiti), 1);
  const vse = kol.reduce((a, k) => a + k.chasove.length, 0);
  return (
    <figure className={e.mini} aria-label={`Пример: утрешният график, ${vse} часа при ${kol.length} специалисти`}>
      <p className={e.miniLenta}>
        <b>Център „Ниш“</b> · график за вторник, 12.01
      </p>
      <div className={e.miniKoloni} aria-hidden="true">
        {kol.map(({ s, chasove }) => (
          <div key={s.id} className={e.miniKolona}>
            <span className={e.miniIme} style={{ color: s.cvyat }}>
              {s.ime.replace(" · каб.", "").replace(/ (и|за) .+$/, "")}
            </span>
            {chasove.slice(0, 9).map((z) => (
              <span key={z.id} className={e.miniChas} style={{ borderLeftColor: s.cvyat }}>
                {z.chas}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className={e.miniGotovo}>Утрешният график е готов ✓</p>
      <figcaption className={e.miniPodpis}>
        {vse} часа, всички в един график. Примерни данни от симулацията по-долу.
      </figcaption>
    </figure>
  );
}

function redoveOtchet(opiti: Zapis[], napomnyane: Napomnyane) {
  const s = sedmica(opiti);
  return [
    { ik: "📅", t: `Миналата седмица: ${s.obshto} записани часа. ${s.poGrupi.map((g) => `${g.ime} ${g.n}`).join(" · ")}` },
    { ik: "🆕", t: `Нови семейства: ${s.novi}` },
    { ik: "❌", t: `Отменени: ${s.otmeneni}, от тях ${s.zapalneni} запълнени от чакащите` },
    { ik: "📣", t: `От Facebook: ${s.facebook} записани часа` },
    {
      ik: "⏰",
      t: `Напомняния ${napomnyane === "den" ? "предния ден в 18:00" : "2 часа преди часа"}: ${s.napomnyania}, потвърдени ${s.potvardeni}`,
    },
    ...(s.opiti ? [{ ik: "👆", t: `${s.opiti} от часовете ги записахте Вие в демото` }] : []),
    { ik: "✓", t: "Нищо не е изпуснато." },
  ];
}

/** Отчетът в понеделник в 8:00 като чат на телефона, с „Пише…“ преди всеки ред. */
export function Otchet({ opiti, napomnyane = NASTROIKI_NACHALO.napomnyane, malkoDvizhenie }: { opiti: Zapis[]; napomnyane?: Napomnyane; malkoDvizhenie: boolean }) {
  const r = redoveOtchet(opiti, napomnyane);
  const [pokazani, setPokazani] = useState(0);
  const vsichki = r.length + 1;
  const vidimi = malkoDvizhenie ? vsichki : pokazani;

  useEffect(() => {
    if (malkoDvizhenie || pokazani >= vsichki) return;
    const t = window.setTimeout(() => setPokazani((n) => n + 1), pokazani === 0 ? 700 : 850);
    return () => window.clearTimeout(t);
  }, [pokazani, vsichki, malkoDvizhenie]);

  return (
    <div className={e.telefon}>
      <div className={e.telLenta}>
        <span className={e.telAvatar} aria-hidden="true">
          Н
        </span>
        <span>
          <b>Център „Ниш“ · отчет</b>
          <small>08:00 · понеделник, 18.01</small>
        </span>
      </div>
      <div className={e.chat} aria-live="polite">
        {vidimi >= 1 ? <p className={e.balonZ}>Добро утро · понеделник, 18.01</p> : null}
        {r.slice(0, Math.max(0, vidimi - 1)).map((x) => (
          <p key={x.ik} className={e.balon}>
            <span aria-hidden="true">{x.ik}</span> {x.t}
          </p>
        ))}
        {vidimi < vsichki ? <p className={e.pishe}>Пише…</p> : null}
      </div>
      {vidimi >= vsichki ? (
        <div className={e.gotovo}>
          <b>Седмицата е подредена ✓</b>
          <span>Числата са примерни, от симулацията.</span>
        </div>
      ) : null}
    </div>
  );
}
