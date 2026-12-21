"use client";

import { KOMENTARI, pub, type Komentar } from "./danni";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Коментарите: готов отговор за одобрение, запитването отива при Левен,
   една грешка в черновата, която той поправя и системата запомня. */

export function EkranKomentari({ m }: { m: Mashina }) {
  const p = pub("o1");
  return (
    <div>
      <p className={st.ekranUvod}>Под публикацията от понеделник писаха 3 души. Отговорите са готови, ти решаваш.</p>
      <p className={st.podPost}>
        <span className={st.tema}>Офиси</span> „{p.kuka}“
      </p>
      <ul className={st.komentari}>
        {KOMENTARI.map((k) => (
          <KomKarta key={k.id} k={k} m={m} />
        ))}
      </ul>
    </div>
  );
}

function KomKarta({ k, m }: { k: Komentar; m: Mashina }) {
  const s = m.kom[k.id];
  const greshna = k.vid === "vapros" && !m.zapomnih;
  const chernova = greshna && k.greshnaChernova ? k.greshnaChernova : k.chernova;

  return (
    <li className={st.kom}>
      <div className={st.komGlava}>
        <span className={st.komAvatar} aria-hidden="true">
          {k.inicial}
        </span>
        <span>
          <b>{k.koi}</b>
          <span className={st.komTekst}>{k.tekst}</span>
        </span>
      </div>

      {k.vid === "zapitvane" ? (
        <p className={st.predadeno}>📩 Това е запитване. Предадено на теб, с линк към профила на човека.</p>
      ) : null}

      {s === "publikuvan" ? (
        <p className={st.statusOk}>Отговорено ✓ „{chernova}“</p>
      ) : s === "predaden" ? (
        <p className={st.statusOk}>При теб е ✓ Пишеш му сам, кога ти е удобно.</p>
      ) : s === "popravyane" ? (
        <div className={st.otgovor}>
          <span className={st.otgovorIme}>Твоята поправка</span>
          <p className={st.popravka}>„{k.popravka}“</p>
          <button type="button" className={st.btnGlaven} onClick={() => m.zapaziPopravka(k.id)}>
            Запази поправката
          </button>
        </div>
      ) : (
        <div className={`${st.otgovor} ${greshna ? st.otgovorGreshen : ""}`}>
          <span className={st.otgovorIme}>🤖 Готов отговор от твое име</span>
          <p>{chernova}</p>
          {greshna ? (
            <p className={st.greshka}>Тук сбърка: при теб не е с алкохол. Натисни „Поправи“.</p>
          ) : null}
          {k.vid === "vapros" && m.zapomnih ? (
            <p className={st.zapomnih}>Запомних ✓ Следващите отговори за плотове ще са така.</p>
          ) : null}
          <div className={st.redBtn}>
            {greshna ? (
              <button type="button" className={st.btnGlaven} onClick={() => m.komStatus(k.id, "popravyane")}>
                Поправи
              </button>
            ) : (
              <button type="button" className={st.btnGlaven} onClick={() => m.komStatus(k.id, "publikuvan")}>
                ✓ Одобри отговора
              </button>
            )}
            {k.vid === "zapitvane" ? (
              <button type="button" className={st.btnVtori} onClick={() => m.komStatus(k.id, "predaden")}>
                Ще му пиша сам
              </button>
            ) : null}
          </div>
        </div>
      )}
    </li>
  );
}
