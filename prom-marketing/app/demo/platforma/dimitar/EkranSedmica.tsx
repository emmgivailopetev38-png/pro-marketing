"use client";

import { EZICI, NESHTA, ezik as ezikDanni, kluch } from "./danni";
import { Kadar } from "./Kadri";
import { Pokaz } from "./Pokaz";
import { HOD_KRAI, type Mashina } from "./useMashina";
import e from "./ekrani.module.css";

/* Уау-то: седмицата на агента за съдържанието. Прави я пред очите му, по едно нещо,
   а превключвателят на езика сменя всичко с едно натискане. */

const PRIMERI = ["по-кратко", "покажи басейна"];

export function EkranSedmica({ m }: { m: Mashina }) {
  const { faza, ezik, hod } = m;
  const gotovo = hod >= HOD_KRAI;
  const teche = hod >= 0 && !gotovo;
  const tek = m.izbrano ?? (hod > 0 ? Math.min(hod, HOD_KRAI) - 1 : null);
  const chakat = NESHTA.filter((_, i) => !m.odobreni.includes(kluch(faza, i))).length;
  const ez = ezikDanni(ezik);
  const popravenTek = tek !== null ? m.popravki[kluch(faza, tek)] : undefined;

  return (
    <div className={e.sedmica}>
      <div className={`${e.ezici} ${m.stapka === "ezici" ? e.eziciPuls : ""}`} role="group" aria-label="Език на седмицата">
        {EZICI.map((x) => (
          <button
            key={x.id}
            type="button"
            className={`${e.ezikBtn} ${ezik === x.id ? e.ezikAkt : ""}`}
            aria-pressed={ezik === x.id}
            aria-label={`${x.kod}, ${x.ime}`}
            onClick={() => m.setEzik(x.id)}
          >
            {x.kod}
          </button>
        ))}
      </div>

      <div className={e.upravlenie}>
        {hod < 0 ? (
          <button type="button" className={`${e.btnGlaven} ${e.puls}`} onClick={m.pusni}>
            ▶ Пусни седмицата
          </button>
        ) : teche ? (
          <>
            <button type="button" className={e.btnTihMalak} onClick={m.pauzaIliNapred}>
              {m.pauza ? "▶ Продължи" : "⏸ Пауза"}
            </button>
            <button type="button" className={e.btnMalak} onClick={m.pokajiKraya}>
              Покажи края
            </button>
          </>
        ) : (
          <p className={e.gotovoRed} aria-live="polite">
            {chakat > 0 ? (
              <>
                <b>Седмицата е готова ✓</b> · {chakat} {chakat === 1 ? "нещо чака" : "неща чакат"} твоето „Одобри“
              </>
            ) : (
              <b>Цялата седмица е одобрена ✓ Тръгва по график.</b>
            )}
          </p>
        )}
      </div>

      <p className={e.agentSega} aria-live="polite">
        {hod < 0 ? (
          "Понеделник, 7:00. Агентът е готов: 3 поста и 2 кратки видеа за седмицата."
        ) : teche ? (
          <>
            <span className={e.tochki} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>{" "}
            ✦ Агентът {m.pauza ? "чака" : NESHTA[Math.min(hod, HOD_KRAI - 1)].pravi}
            {m.pauza ? "" : "…"} · {Math.min(hod, HOD_KRAI)} от {HOD_KRAI}
          </>
        ) : (
          `✦ Езикът сега: ${ez.ime}. Натисни друг горе и всичко се сменя.`
        )}
      </p>

      <div className={e.sedmicaMrezha}>
        <ol className={e.lenta} aria-label="Седмицата по дни">
          {NESHTA.map((n, i) => {
            const gotov = i < hod;
            const pravi = teche && i === hod && !m.pauza;
            const odobren = m.odobreni.includes(kluch(faza, i));
            const t = ez.neshta[faza][i];
            return (
              <li key={n.den}>
                <button
                  type="button"
                  className={`${e.den} ${gotov ? e.denGotov : ""} ${pravi ? e.denPravi : ""} ${tek === i ? e.denIzbran : ""}`}
                  disabled={!gotov}
                  aria-pressed={tek === i}
                  aria-label={`${n.denDalag}: ${n.tip === "video" ? "видео" : "пост"}, ${n.myasto}${odobren ? ", одобрено" : ""}`}
                  onClick={() => m.setIzbrano(i)}
                >
                  <span className={e.denIme}>
                    {n.den} {odobren ? <span className={e.ok}>✓</span> : null}
                  </span>
                  <span className={`${e.denKadar} ${n.tip === "video" ? e.denKadarV : ""}`}>
                    {gotov ? <Kadar scena={n.scena} format={n.tip === "video" ? "vertikal" : "kvadrat"} /> : null}
                  </span>
                  <span className={e.denVid}>{n.tip === "video" ? "▶ видео" : "пост"}</span>
                  {gotov ? (
                    <span className={e.denZ} lang={ez.id}>
                      {t.z}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>

        <div className={e.pokazKutia}>
          {tek === null ? (
            <div className={e.prazno}>
              <b>Седмицата е празна</b>
              <span>Агентът чака да го пуснеш.</span>
            </div>
          ) : (
            <>
              <Pokaz key={`${faza}-${tek}`} i={tek} faza={faza} ezik={ezik} poprava={popravenTek} novo={teche && tek === hod - 1} />
              {gotovo || tek < hod ? <Odobri m={m} i={tek} /> : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Odobri({ m, i }: { m: Mashina; i: number }) {
  const k = kluch(m.faza, i);
  const odobren = m.odobreni.includes(k);
  const p = m.popravki[k];

  if (m.popravyane === i) {
    return (
      <form
        className={e.poprava}
        onSubmit={(ev) => {
          ev.preventDefault();
          m.poprav(m.izrechenie);
        }}
      >
        <label htmlFor="poprava" className={e.etiket}>
          Какво да смени? Едно изречение.
        </label>
        <input
          id="poprava"
          className={e.pole}
          value={m.izrechenie}
          onChange={(ev) => m.setIzrechenie(ev.target.value)}
          placeholder="напр. по-кратко"
          autoComplete="off"
        />
        <div className={e.redBtn}>
          {PRIMERI.map((x) => (
            <button key={x} type="button" className={e.chip} onClick={() => m.poprav(x)}>
              „{x}“
            </button>
          ))}
        </div>
        {m.nerazbrano ? (
          <p className={e.dreben} role="status">
            В истинската система агентът разбира всяко изречение. В демото пробвай „по-кратко“ или „покажи басейна“.
          </p>
        ) : null}
        <div className={e.redBtn}>
          <button type="submit" className={e.btnMalak}>
            Смени го
          </button>
          <button type="button" className={e.btnTihMalak} onClick={m.otkaziPoprava}>
            Отказ
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className={e.odobri}>
      {p ? (
        <p className={e.zapomnih} role="status">
          ✓ Сменено: {[p.kratko ? "по-кратко" : "", p.basein ? "басейнът е в кадъра" : ""].filter(Boolean).join(" и ")}. Агентът го
          запомни за следващите.
        </p>
      ) : null}
      {odobren ? (
        <p className={e.statusOk}>Одобрено ✓ · тръгва по график</p>
      ) : (
        <div className={`${e.redBtn} ${m.stapka === "popravi" ? e.popraviPuls : ""}`}>
          <button type="button" className={e.btnMalak} onClick={() => m.odobri(i)}>
            ✓ Одобри
          </button>
          <button type="button" className={e.btnTihMalak} onClick={() => m.zapochniPoprava(i)}>
            ✎ Поправи с едно изречение
          </button>
        </div>
      )}
      {m.hod >= HOD_KRAI && m.odobreni.filter((x) => x.startsWith(m.faza)).length < HOD_KRAI ? (
        <button type="button" className={e.vrazka} onClick={m.odobriVsichki}>
          Одобри цялата седмица
        </button>
      ) : null}
    </div>
  );
}
