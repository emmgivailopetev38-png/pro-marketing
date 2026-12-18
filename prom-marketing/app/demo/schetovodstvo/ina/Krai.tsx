import { PLAY } from "./obshti";
import { MiniOtchet } from "./Sekcii";
import st from "./ina.module.css";

/* Краят на страницата: повтаря върха (отчетът в 8:00) и дава изходите към Ивайло. */

const ADRES = "https://promarketing.pw/demo/schetovodstvo/ina";
const PREPRATI = `viber://forward?text=${encodeURIComponent(
  `Виж как AI въвежда документите в кантора, а счетоводителят само проверява:\n${ADRES}`,
)}`;

type Props = {
  otnachalo: () => void;
  kontakt: { ime: string; vidim: string; tel: string; viber: string };
};

export function Krai({ otnachalo, kontakt }: Props) {
  return (
    <section className={`${st.sekcia} ${st.krai}`} aria-labelledby="krai">
      <div className={`${st.obvivka} ${st.kraiMrezha}`}>
        <div>
          <h2 id="krai" className={st.h2}>
            Така започва сутринта ти
          </h2>
          <p className={st.sekciaPod}>Документите са въведени, писмата чакат твоето ✓, а ти пиеш кафето.</p>
          <div className={st.kraiButoni}>
            <a className={st.btnGlaven} href={kontakt.tel}>
              📞 Обади се на Ивайло
            </a>
            <a className={st.btnVtori} href={kontakt.viber}>
              💬 Пиши на Ивайло във Viber
            </a>
            <button type="button" className={st.btnVtori} onClick={otnachalo}>
              ⟲ Пусни отначало
            </button>
            <a className={st.btnVtori} href={PREPRATI}>
              ↗ Препрати във Viber
            </a>
          </div>
          <p className={st.kontakt}>
            {kontakt.ime} · <a href={kontakt.tel}>{kontakt.vidim}</a>
          </p>
          <p className={st.malkoKrai}>{PLAY} Симулация с примерни фирми и суми.</p>
        </div>
        <MiniOtchet />
      </div>
    </section>
  );
}
