"use client";

import type { Prichina } from "./danni";
import { Broi, Sutrin, celiyDen } from "./obshti";
import { MESEC, PRICHINI, mesechen } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Отчетът: сутрешното съобщение в 5:00 и месечният отчет в края на месеца. */

const RED: Prichina[] = ["gosti", "bolnica", "pochinal", "premestil", "kachestvo", "drugo"];

export function EkranOtchet({ d }: { d: Den }) {
  const opitiPromeni = d.opiti.map((o) => o.promyana);
  const m = mesechen(d.promeni);
  const razlika = MESEC.porciiDekemvri - MESEC.porciiNoemvri;

  return (
    <div>
      <div className={e.izborRed} role="group" aria-label="Кога идва отчетът">
        <button type="button" className={`${e.izborBtn} ${d.otchet === "den" ? e.izborAkt : ""}`} aria-pressed={d.otchet === "den"} onClick={() => d.setOtchet("den")}>
          Всеки ден, в 5:00
        </button>
        <button type="button" className={`${e.izborBtn} ${d.otchet === "mesec" ? e.izborAkt : ""}`} aria-pressed={d.otchet === "mesec"} onClick={() => d.setOtchet("mesec")}>
          В края на месеца
        </button>
      </div>

      {d.otchet === "den" ? (
        <div className={e.sutrinMyasto}>
          <Sutrin promeni={celiyDen(opitiPromeni)} opiti={d.opiti.length} predava={d.predava} malkoDvizhenie={d.malkoDvizhenie} />
          <p className={e.dreben}>Числата идват от същите маршрути и обаждания, които видя. Смени нещо в „Опитай сам“ или в „Настройки“ и редът тук се сменя.</p>
        </div>
      ) : (
        <div className={e.mesec}>
          <p className={e.kuhnyaGlava}>
            Отчет за декември · идва на 31.12 сутринта, на имейла ти <small>(примерно)</small>
          </p>
          <div className={e.mesecMrezha}>
            <section className={e.mesecKarta}>
              <h3 className={e.yastieZ}>Порции</h3>
              <p className={e.mesecChislo}>{MESEC.porciiDekemvri.toLocaleString("bg-BG")}</p>
              <p className={e.dreben}>
                ноември {MESEC.porciiNoemvri.toLocaleString("bg-BG")} · {razlika.toLocaleString("bg-BG")} заради празниците
              </p>
            </section>
            <section className={e.mesecKarta}>
              <h3 className={e.yastieZ}>Нови клиенти</h3>
              <p className={e.mesecChislo}>
                <Broi n={m.novi} />
              </p>
              <p className={e.dreben}>с картона по протокола</p>
            </section>
            <section className={`${e.mesecKarta} ${e.mesecShiroka}`}>
              <h3 className={e.yastieZ}>
                Отписани и спрени <Broi n={m.otpisani} />
              </h3>
              <ul className={e.prichini}>
                {RED.map((p) => (
                  <li key={p} className={p === "kachestvo" ? e.prichinaSignal : undefined}>
                    <span>{PRICHINI[p]}</span>
                    <b>
                      <Broi n={m.prichini[p]} />
                    </b>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <div className={e.signalGolyam}>
            <b>Сигнал за храната</b>
            <p>2 отписани заради храната, и двата от маршрута на Христо след 14.12. Провери.</p>
            {d.hodove >= 7 ? <p>Днешното оплакване за солената супа също е от маршрута на Христо.</p> : null}
          </div>
          <p className={e.dreben}>Приходите и разходите се добавят от фактурите ти.</p>
        </div>
      )}
    </div>
  );
}
