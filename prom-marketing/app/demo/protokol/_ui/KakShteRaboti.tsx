import type { Firma } from "@/lib/protokol/firmi";
import type { DemoKontakt } from "../../demo-kontakt";
import st from "./protokol.module.css";

/** „Как ще работи при вас“ — честно: какво има в демото и какво добавя истинската система. */
export function KakShteRaboti({ firma, kontakt }: { firma: Firma; kontakt?: DemoKontakt }) {
  const lichno = firma.personalizirana;
  return (
    <section className={st.kak} aria-labelledby="kak-zaglavie">
      <h2 id="kak-zaglavie" className={st.kakZaglavie}>
        Как ще работи при вас
      </h2>

      <div className={st.karta}>
        <span className={st.etiket}>Какво има в това демо</span>
        <ul className={`${st.kakSpisak} ${st.kakDemo}`}>
          <li>
            Протоколът е {lichno ? `по вашия образец, с бланката на ${firma.ime}` : "по образец за абонаментно обслужване по EN 54-14"}. Отметките
            отиват сами в колоната 1М, 3М или ГО, както на хартия.
          </li>
          <li>Подписът на техника се запазва веднъж на телефона и после се слага сам на всеки протокол.</li>
          <li>Клиентът подписва с пръст на екрана. Подписът „от неговия телефон“ тук е само симулация.</li>
          <li>Номерацията и архивът стоят само на този телефон. PDF-ът се прави на сървъра и там не остава нищо.</li>
        </ul>
      </div>

      <div className={st.karta}>
        <span className={st.etiket}>Какво добавя истинската система</span>
        <ul className={st.kakSpisak}>
          <li>Архив в облака по обект: протоколите и снимките на едно място, от всеки телефон в екипа.</li>
          <li>QR стикер на централата. Техникът го сканира и обектът се отваря сам.</li>
          <li>PDF-ът отива сам на клиента и в офиса.</li>
          <li>Напомняне за следващото обслужване, на вас и на клиента.</li>
          <li>Работи и без интернет в мазето. Протоколът тръгва, щом телефонът хване връзка.</li>
          <li>По желание квалифициран електронен подпис (КЕП) през Evrotrust.</li>
          <li>При проверка от пожарната: всички протоколи на обекта в един PDF.</li>
        </ul>
        <p style={{ margin: "14px 0 0", fontSize: 16, lineHeight: 1.5 }}>
          Същото става и за {lichno ? "другите ви услуги" : "други услуги"} ({firma.drugiUslugi}): протокол за монтаж или обслужване, подписан на място от
          клиента.
        </p>
      </div>

      <div className={st.prizivKarta}>
        <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.25 }}>
          Искате го за {lichno ? firma.kratko : "вашата фирма"}?
        </div>
        <p style={{ margin: "6px 0 0", opacity: 0.92, fontSize: 16 }}>Ще ви покажем как изглежда с вашите обекти и вашите образци.</p>
        {kontakt ? (
          <>
            <a className={`${st.btn} ${st.btnShirok}`} href={`tel:${kontakt.tel}`}>
              <span>
                📞 Обадете се на {kontakt.ime} · <span className="whitespace-nowrap">{kontakt.telefon}</span>
              </span>
            </a>
            {kontakt.viber && (
              <a className={`${st.btn} ${st.btnShirok}`} href={kontakt.viber} style={{ marginTop: 10 }}>
                💬 Пишете във Viber
              </a>
            )}
          </>
        ) : (
          <a className={`${st.btn} ${st.btnShirok}`} href="https://promarketing.pw/booking">
            Запишете разговор →
          </a>
        )}
      </div>
    </section>
  );
}
