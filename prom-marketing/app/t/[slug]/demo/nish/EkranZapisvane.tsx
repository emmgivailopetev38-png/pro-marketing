"use client";

import { PRI_RECEPCIATA, SABITIA, SPECIALISTI, denKratko, type Zapis } from "./danni";
import { Broi, Etiketi, Tochka } from "./obshti";
import { broyachi, doKade, min, napomnyaniaRed, zapisaniDnes } from "./smetki";
import { TelefonRoditel } from "./TelefonRoditel";
import { brRedove, type Den } from "./useDen";
import e from "./ekrani.module.css";

/* Уау-то: „Един ден в центъра“. Отляво телефонът на родителя, отдясно общият график:
   всяко записване светва в колоната на точния специалист. Без цикъл. */

export function EkranZapisvane({ d }: { d: Den }) {
  const b = broyachi(d.hodove, d.opiti);
  const cel = broyachi(SABITIA.length, []);
  const dnes = zapisaniDnes(d.hodove, d.opiti);
  const sab = d.hod >= 0 && d.hod < SABITIA.length ? SABITIA[d.hod] : null;
  const poslednoSab = d.hodove > 0 ? SABITIA[d.hodove - 1] : null;
  const svetne = d.telRezhim === "opit" && d.opiti.length ? d.opiti[d.opiti.length - 1].id : poslednoSab?.zapis;

  const koloni = SPECIALISTI.map((s) => {
    const moi = dnes.filter((z) => z.spec === s.id);
    const nai = moi.length ? dnes.indexOf(moi[0]) : 99;
    return { s, moi, nai };
  });
  const red = [...koloni].sort((a, c) => a.nai - c.nai).map((k) => k.s.id);

  const lenta = [
    ...SABITIA.slice(0, d.hodove).map((s) => ({ id: s.id, chas: s.chas.slice(0, 5), t: s.red === "{napomnyania}" ? napomnyaniaRed(d.zaeti, d.nastroiki.napomnyane) : s.red, recepcia: false })),
    ...(doKade(d.hodove) >= min(PRI_RECEPCIATA.chas) ? [{ id: "rec", chas: PRI_RECEPCIATA.chas, t: PRI_RECEPCIATA.t, recepcia: true }] : []),
  ]
    .sort((a, c) => (a.id === "e9" ? 1 : c.id === "e9" ? -1 : min(a.chas) - min(c.chas)))
    .concat(d.opiti.map((z) => ({ id: z.id, chas: "Вие", t: `Записахте ${z.dete} за ${denKratko(z.den)} · ${z.chas}.`, recepcia: false })))
    .reverse();

  const pokazani = Math.min(d.hodove + (sab && d.faza < brRedove(sab) ? 1 : 0), SABITIA.length);

  return (
    <div className={e.zap}>
      <p id="den-start" className={e.linkRed}>
        <span aria-hidden="true">🔗</span> Един линк за записване: в бутона на Facebook, в Google, на сайта и във Viber.
      </p>

      <div className={e.kontroli}>
        {d.hod < 0 ? (
          <button type="button" className={e.btnPusni} onClick={d.pusni}>
            ▶ Пуснете деня
          </button>
        ) : null}
        {d.hod >= 0 && !d.gotovo ? (
          <button type="button" className={e.btnMal} onClick={() => d.setPauza(!d.pauza)} aria-pressed={d.pauza}>
            {d.pauza ? "▶ Продължете" : "⏸ Пауза"}
          </button>
        ) : null}
        {!d.gotovo ? (
          <button type="button" className={e.btnMal} onClick={d.pokajiKraya}>
            Покажете края
          </button>
        ) : null}
        {d.hod >= 0 ? (
          <button type="button" className={e.btnMal} onClick={d.pusni}>
            ⟲ Отначало
          </button>
        ) : null}
        <span className={e.broyach}>
          Момент {pokazani} от {SABITIA.length}
        </span>
      </div>

      <dl className={e.broyachi} aria-label="Броячите за деня (примерно)">
        <div>
          <dt>Записани днес</dt>
          <dd>
            <Broi n={b.dnes} />
          </dd>
        </div>
        <div>
          <dt>След 18:30</dt>
          <dd>
            <Broi n={b.sled1830} />
          </dd>
        </div>
        <div>
          <dt>Отменени → запълнени</dt>
          <dd>
            <Broi n={b.otmeneni} /> → <Broi n={b.zapalneni} />
          </dd>
        </div>
        <div>
          <dt>Звънене по време на преглед</dt>
          <dd>
            <Broi n={b.prekasvania} />
          </dd>
        </div>
      </dl>

      <div className={e.zapMrezha}>
        <TelefonRoditel d={d} />

        <div className={e.centar}>
          {d.gotovo ? (
            <div className={e.kraiDen}>
              <p className={e.kraiChisla}>
                Днес: <b>{cel.dnes}</b> записани часа · <b>{cel.sled1830}</b> след 18:30 · <b>{cel.otmeneni}</b> отменен, запълнен от чакащите · <b>0</b> обаждания по време на преглед
                {d.opiti.length ? ` · +${d.opiti.length} от Вас` : ""}
              </p>
              <p className={e.kraiGotovo}>Утрешният график е готов ✓</p>
              <p className={e.dreben}>Показаните 9 момента са част от тези {cel.dnes} записвания. Децата, часовете и числата са примерни.</p>
            </div>
          ) : null}

          <h3 id="v-centara" className={e.centarZ}>
            Днес в центъра <small>· новите часове, по специалисти</small>
          </h3>
          <div className={e.koloni}>
            {koloni.map(({ s, moi }) => (
              <section key={s.id} className={e.kolona} style={{ order: red.indexOf(s.id), borderTopColor: s.cvyat }} aria-label={s.ime}>
                <p className={e.kolonaZ}>
                  <Tochka id={s.id} /> {s.ime} {moi.length ? <span className={e.plus}>+{moi.length}</span> : null}
                </p>
                {moi.length === 0 ? <p className={e.prazno}>Още нищо ново.</p> : null}
                {moi.slice(0, 3).map((z) => (
                  <ChasKarta key={z.id} z={z} svetne={z.id === svetne} />
                ))}
                {moi.length > 3 ? <p className={e.oshte}>и още {moi.length - 3}</p> : null}
              </section>
            ))}
          </div>
        </div>
      </div>

      <section className={e.lenta} aria-labelledby="lenta-z">
        <h3 id="lenta-z" className={e.lentaZ}>
          Какво стана днес
        </h3>
        <ol className={e.lentaRedove} role="log" aria-live="polite">
          {lenta.length === 0 ? <li className={e.prazno}>Още нищо. Първото записване е в 07:10.</li> : null}
          {lenta.map((x) => (
            <li key={x.id} className={e.lentaRed}>
              <span className={e.lentaChas}>{x.chas}</span>
              <span>
                {x.recepcia ? <span className={`${e.et} ${e.etZhalto}`}>при рецепцията</span> : null} {x.t}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <p className={e.dreben}>
        Записванията и напомнянията са автоматика: системата пази графика и праща съобщенията. Въпрос, на който няма отговор, отива при рецепцията.
      </p>
    </div>
  );
}

function ChasKarta({ z, svetne }: { z: Zapis; svetne: boolean }) {
  return (
    <article className={`${e.chasKarta} ${svetne ? e.svetne : ""}`}>
      <p className={e.chasGlava}>
        <b>
          {denKratko(z.den)} · {z.chas}
        </b>{" "}
        {z.dete}
      </p>
      <Etiketi z={z} />
      {z.belezhka ? <p className={e.belezhka}>✎ {z.belezhka}</p> : null}
    </article>
  );
}
