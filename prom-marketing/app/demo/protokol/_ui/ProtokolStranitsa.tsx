import type { CSSProperties } from "react";
import type { Firma } from "@/lib/protokol/firmi";
import { adresatiZaEkrana } from "@/lib/protokol/imeil-server";
import { KakShteRaboti } from "./KakShteRaboti";
import { ProtokolKlient } from "./ProtokolKlient";
import { FirmenoLogo } from "./Znak";
import type { DemoKontakt } from "../../demo-kontakt";
import st from "./protokol.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/**
 * Общата рамка на двете страници: цветовете на фирмата, приложението, „Как ще работи при вас“.
 * На телефон приложението е на цял екран. На голям екран (срещи със споделен екран) е в
 * рамка на телефон вдясно, а вляво са знакът, накратко какво прави и „Как ще работи при вас“.
 */
export function ProtokolStranitsa({ firma, kontakt }: { firma: Firma; kontakt?: DemoKontakt }) {
  // Само етикетите: адресите и белият списък остават на сървъра.
  const adresati = adresatiZaEkrana(firma.slug);
  return (
    <div className={st.koren} style={{ "--osnoven": firma.tema.osnoven, "--akcent": firma.tema.akcent } as CSSProperties}>
      <h1 className={st.skritZaglavie}>
        {firma.personalizirana ? `${firma.kratko}: протоколи за абонаментно обслужване` : "Протокол за абонаментно обслужване на пожароизвестителна система"}
      </h1>
      <div className={st.demoLenta}>Демо от ProMarketing · всичко остава на този телефон</div>
      <DemoDiorama tema="protokol" kade="telefon" className={dk.nadPrilozhenie} />
      <div className={st.izgled}>
        <section className={st.uvod} aria-label="Накратко">
          <FirmenoLogo firma={firma} razmer={64} />
          <p className={st.uvodZaglavie}>Протоколът за абонаментно обслужване, направо от телефона</p>
          <p className={st.uvodTekst}>
            Техникът отмята проверките по EN 54-14, клиентът подписва с пръст
            {adresati.length ? " и подписаният PDF тръгва по имейл още от обекта." : " и PDF-ът е готов още на обекта."}
          </p>
          <DemoDiorama tema="protokol" kade="desktop" className={dk.podH1} />
          <ol className={st.uvodStapki}>
            <li>
              <b>1</b>Обект и вид обслужване: 1М, 3М или ГО
            </li>
            <li>
              <b>2</b>Проверките, с „Всичко е изправно“ наведнъж
            </li>
            <li>
              <b>3</b>Подпис с пръст, подписът на техника се слага сам
            </li>
            <li>
              <b>4</b>
              {adresati.length ? "PDF по вашия образец и имейл до клиента" : "PDF по образеца, готов за клиента"}
            </li>
          </ol>
          <p className={st.uvodPodskazka}>Вдясно е същият екран, който техникът вижда на телефона си. Пробвайте го.</p>
        </section>

        <div className={st.telefonRamkaDesktop}>
          <div className={st.telefonEkranDesktop} id="protokol-ekran">
            <ProtokolKlient firmaSlug={firma.slug} adresati={adresati} />
          </div>
        </div>

        <div className={st.kakObl}>
          <KakShteRaboti firma={firma} kontakt={kontakt} />
          {!firma.personalizirana && (
            <p className={st.podpisNaDemoto}>
              <a href="/demo">Всички демота</a> · <a href="/rakovodstva/kak-da-avtomatiziram-biznesa-si">Как да автоматизирам бизнеса си</a>
            </p>
          )}
          <p className={st.podpisNaDemoto}>Демо от ProMarketing · 🌐 petevai.com · promarketing.pw</p>
        </div>
      </div>
    </div>
  );
}
