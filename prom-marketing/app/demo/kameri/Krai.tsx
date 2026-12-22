import type { RefObject } from "react";
import { vitrinaNaKontakt, type DemoKontakt } from "../demo-kontakt";
import { OtchetMini } from "./Mini";
import st from "./kameri.module.css";

/* Въпросите, краят и подписът. Версията за външен търговец (kontakt) звъни на него и не води към /booking. */

const TEL = "+359877399963";
const TEL_VIDIM = "0877 399 963";
const VIBER = "viber://chat?number=%2B359877399963";

const VAPROSI = [
  {
    v: "Стават ли камерите, които вече имам?",
    o: "Повечето IP камери стават, ако дават поток по RTSP или ONVIF. Проверяваме ги на място, преди да купиш каквото и да е.",
  },
  {
    v: "Какво става, ако спре интернетът?",
    o: "Компютърът в обекта продължава да брои и да пази записа. Щом връзката се върне, числата се догонват, както в 11:15 в демото.",
  },
  {
    v: "Ще брои ли точно?",
    o: "Има грешка и тя зависи от ъгъла, светлината и навалицата. В първите дни броим и на ръка, сравняваме и местим линията. Ще знаеш колко е грешката при теб.",
  },
  {
    v: "Кой вижда кадрите?",
    o: "Ти и хората, на които си дал достъп. Видеото стои в обекта, а в облака отиват единични кадри към събитията. Обработваме ги ние, доставчикът на облака и Anthropic, когато питаш Claude за кадър. Описваме ги в договора за данните.",
  },
  {
    v: "Законно ли е?",
    o: "Обичайните изисквания са: табели на входа, вътрешни правила за наблюдението, писмено уведомени служители, без звук, записи до 30 дни и при нужда оценка на въздействието. Подробностите за твоя обект ги уточни с юрист или с длъжностното лице по защита на данните.",
  },
  {
    v: "Какво става, ако AI сгреши?",
    o: "Поправяш го с едно натискане, като манекена в демото. Затова нищо не се решава само: системата маркира, а човек проверява.",
  },
];

export function Krai({ kraiRef, kontakt, otnachalo }: { kraiRef: RefObject<HTMLElement | null>; kontakt?: DemoKontakt; otnachalo: () => void }) {
  const viber = kontakt ? kontakt.viber : VIBER;
  return (
    <>
      <section className={st.sekcia} aria-labelledby="vaprosi-z">
        <div className={st.obvivka}>
          <h2 id="vaprosi-z" className={st.h2}>
            Въпроси
          </h2>
          <div className={st.vaprosi}>
            {VAPROSI.map((q) => (
              <details key={q.v}>
                <summary>{q.v}</summary>
                <p>{q.o}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section ref={kraiRef} className={st.krai} aria-labelledby="krai-z">
        <div className={`${st.obvivka} ${st.kraiMrezha}`}>
          <div>
            <h2 id="krai-z" className={st.h2}>
              Да видим твоите камери
            </h2>
            <p className={st.podzaglavie}>На консултацията казваш колко обекта имаш, какви са камерите и касата. Ние казваме какво може да се върже.</p>
            <div className={st.kraiButoni}>
              {kontakt ? null : (
                <a className={st.btnGlaven} href="/booking">
                  Запази безплатна консултация
                </a>
              )}
              <a className={kontakt ? st.btnGlaven : st.btnVtori} href={`tel:${kontakt?.tel ?? TEL}`}>
                📞 {kontakt ? `Обади се на ${kontakt.ime}` : "Обади се"}, {kontakt?.telefon ?? TEL_VIDIM}
              </a>
              {viber ? (
                <a className={st.btnVtori} href={viber}>
                  💬 Пиши във Viber
                </a>
              ) : null}
              {kontakt ? (
                <a className={st.btnVtori} href={vitrinaNaKontakt(kontakt)}>
                  Видео отзиви от клиенти
                </a>
              ) : null}
              <button type="button" className={st.btnTih} onClick={otnachalo}>
                ⟲ Пусни отначало
              </button>
            </div>
          </div>
          <OtchetMini />
        </div>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}
