"use client";

import { PRI_RECEPCIATA, RECEPCIA_TEL, USLUGI } from "./danni";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Настройките: Вие решавате кое е онлайн, колко трае часът и кога идва напомнянето.
   Ефектът се вижда веднага на телефона на родителя вдясно. */

const DALZH = [30, 45, 60];

export function EkranNastroiki({ d }: { d: Den }) {
  const n = d.nastroiki;
  return (
    <div className={e.dvaStalba}>
      <div className={e.nastr}>
        <section>
          <h3 className={e.panelZ}>Кое се записва онлайн</h3>
          <ul className={e.uslugiNastr}>
            {USLUGI.map((u) => (
              <li key={u.id}>
                <label className={e.otmetka}>
                  <input type="checkbox" checked={n.online[u.id]} onChange={() => d.smeniOnline(u.id)} />
                  <span>
                    {u.ime}
                    <small>{n.online[u.id] ? " · онлайн" : " · само по телефона"}</small>
                  </span>
                </label>
                <span className={e.dalzhRed} role="group" aria-label={`Продължителност: ${u.ime}`}>
                  {DALZH.map((m) => (
                    <button key={m} type="button" className={`${e.dalzhBtn} ${n.dalzh[u.id] === m ? e.chipAkt : ""}`} aria-pressed={n.dalzh[u.id] === m} onClick={() => d.smeniDalzh(u.id, m)}>
                      {m} мин
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p className={e.dreben}>Работното време на центъра е 08:30–18:30. Часовете на всеки специалист ги въвеждаме заедно с Вас.</p>
        </section>

        <section>
          <h3 className={e.panelZ}>Кога идва напомнянето</h3>
          <div className={e.chipove} role="radiogroup" aria-label="Напомнянето">
            <button type="button" role="radio" aria-checked={n.napomnyane === "den"} className={`${e.chipBtn} ${n.napomnyane === "den" ? e.chipAkt : ""}`} onClick={() => d.smeniNapomnyane("den")}>
              Предния ден в 18:00
            </button>
            <button type="button" role="radio" aria-checked={n.napomnyane === "2ch"} className={`${e.chipBtn} ${n.napomnyane === "2ch" ? e.chipAkt : ""}`} onClick={() => d.smeniNapomnyane("2ch")}>
              2 часа преди часа
            </button>
          </div>
          <p className={e.dreben}>Родителят натиска „Потвърждавам“ или „Сменям“. Смененият час отива при чакащите.</p>
        </section>

        <section>
          <h3 className={e.panelZ}>Когато системата не знае отговора</h3>
          <p className={e.recRed}>
            <span className={`${e.et} ${e.etZhalto}`}>при рецепцията</span> {PRI_RECEPCIATA.chas} · {PRI_RECEPCIATA.t}
          </p>
          <p className={e.dreben}>Рецепцията записва и по телефона, в същия график. Така е с бабите, които не ползват интернет.</p>
        </section>

        <section>
          <h3 className={e.panelZ}>Двойно записване няма</h3>
          <p className={e.dreben}>
            В 18:45 двама родители натиснаха един и същи час с 2 секунди разлика. Получи го първият. Вторият видя „Този час току-що се зае“ и следващите 3 свободни.
          </p>
        </section>
      </div>

      <div className={`${e.telefon} ${e.telMal}`} aria-live="polite">
        <div className={e.telLenta}>
          <span className={e.telAvatar} aria-hidden="true">
            👪
          </span>
          <span>
            <b>Телефонът на родителя</b>
            <small>така изглежда линкът сега</small>
          </span>
        </div>
        <ul className={e.telSpisak}>
          {USLUGI.map((u) =>
            n.online[u.id] ? (
              <li key={u.id}>
                <b>{u.ime}</b> <small>{n.dalzh[u.id]} мин</small>
              </li>
            ) : (
              <li key={u.id} className={e.telOff}>
                <b>{u.ime}</b> Обадете се на рецепцията: {RECEPCIA_TEL} <small>(примерно)</small>
              </li>
            ),
          )}
        </ul>
        <p className={e.telDolu}>{n.napomnyane === "den" ? "⏰ Напомняне предния ден в 18:00" : "⏰ Напомняне 2 часа преди часа"}</p>
      </div>
    </div>
  );
}
