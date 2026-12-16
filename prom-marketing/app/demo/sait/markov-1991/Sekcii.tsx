/* eslint-disable @next/next/no-img-element -- снимките са оптимизирани предварително */
import o from "./osnova.module.css";
import st from "./sekcii2.module.css";
import { IMG, KONTAKT, OBEKTI } from "./danni";

export function ZaRestoranti() {
  return (
    <section className={`${o.sekciya} ${st.restoranti}`} aria-labelledby="rest-h">
      <div className={`${o.vatreshno} ${st.dveKoloni}`}>
        <img className={st.snimkaKrug} src={`${IMG}/fb-025.webp`} alt="Колбаси и суджуци висят да зреят в цеха" width={360} height={360} loading="lazy" />
        <div>
          <h2 id="rest-h" className={o.h2}>За ресторанти и кетъринг</h2>
          <p className={o.vavod}>Работим с майстор-готвачи, ресторантьори, кетъринг фирми и семейства от Северозапада. Колбаси на едро и изделия по твоя рецепта от 30 кг.</p>
          <div className={o.vhodBtnove}>
            <a className={o.btn} href={KONTAKT.miroslav.href}>Обади се на Мирослав</a>
            <a className={`${o.btn} ${o.btnPrazen}`} href="#ishleme">Сметни ишлемето</a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Pekarna() {
  return (
    <section id="pekarna" className={`${o.sekciya} ${st.pekarnaSek}`} aria-labelledby="pek-h">
      <div className={`${o.vatreshno} ${st.pekRazp}`}>
        <div className={st.pekSnimki}>
          <img src={`${IMG}/hlyab.webp`} alt="Хлебарят държи два топли хляба с квас" width={720} height={960} loading="lazy" />
          <img src={`${IMG}/pekarna-vitrina.webp`} alt="Витрината на пекарната с баници, погачи и сладкиши" width={1000} height={750} loading="lazy" />
        </div>
        <div>
          <h2 id="pek-h" className={o.h2}>Хляб с квас от пещ на дърва</h2>
          <p className={o.vavod}>
            Пекарната е в Студено буче. Тестото се замесва на ръка и втасва колкото трябва, а пещта на дърва дава хрупкавата коричка. Има бял, ръжен, пълнозърнест и царевичен хляб, баници, погачи и козунаци.
          </p>
          <blockquote className={st.citat}>
            „Тук правят най-вкусния ръжен хляб с квас който съм яла!“<cite>Maya Statkova · ★★★★★ в Google</cite>
          </blockquote>
          <blockquote className={st.citat}>
            „Хлябът е нещо невероятно – ненормално вкусен и наистина уникален!“<cite>Христо Иванов · ★★★★★ в Google</cite>
          </blockquote>
          <p className={st.tihMalko}>Празнични погачи и питки за кръщене и сватба по поръчка: <a href={KONTAKT.georgi.href}>{KONTAKT.georgi.tel}</a></p>
        </div>
      </div>
    </section>
  );
}

export function Istoriya() {
  return (
    <section id="istoriya" className={`${o.sekciya} ${st.istoriya}`} aria-labelledby="ist-h">
      <div className={o.vatreshno}>
        <h2 id="ist-h" className={o.h2}>От 1991 г. в Студено буче</h2>
        <div className={st.istRazp}>
          <img className={st.mesar} src={`${IMG}/mesar.webp`} alt="Месарят с цял бут на рамо вдига палец" width={820} height={789} loading="lazy" />
          <div>
            <div className={st.vreme}>
              <div>
                <p className={st.vremeGodina}>1991</p>
                <p>Семейна месарница в Студено буче, обл. Монтана.</p>
              </div>
              <div>
                <p className={st.vremeGodina}>Днес</p>
                <p>Цех за производство, магазин, пекарна, скара на жар, две каравани всеки ден и пътуващи каравани по празниците.</p>
              </div>
            </div>
            <ul className={st.fakti}>
              <li><b>Проследимост.</b> С поръчката идва търговски документ, по който се вижда пътят на месото от фермата до масата.</li>
              <li><b>Наука и занаят.</b> Работим заедно с Университета по хранителни технологии в Пловдив.</li>
              <li><b>Всяко парче се нарязва по поръчка.</b> Месарят реже, претегля и опакова.</li>
            </ul>
            <figure className={st.shturkel}>
              <img src={`${IMG}/fb-081.webp`} alt="Щъркелово гнездо на комина над сградата с надпис МАРКОВ" width={360} height={360} loading="lazy" />
              <figcaption>Щъркелите над сградата на Марков. Снимка от Facebook страницата ни.</figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Krai() {
  const magazin = OBEKTI[0];
  return (
    <section className={st.krai} aria-labelledby="krai-h">
      <picture>
        <source media="(max-width: 639px)" srcSet={`${IMG}/skara-tolpa-m.webp`} />
        <img src={`${IMG}/skara-tolpa.webp`} alt="Скара с дим и хора около нея вечерта на събитие" width={1600} height={901} loading="lazy" />
      </picture>
      <div className={st.kraiTekst}>
        <h2 id="krai-h" className={st.kraiH}>Ела на скара. Или поръчай вкъщи.</h2>
        <div className={o.vhodBtnove}>
          <a className={o.btn} href={KONTAKT.miroslav.href}>Обади се</a>
          <a className={`${o.btn} ${o.btnSvetal}`} href={magazin.uput} target="_blank" rel="noopener noreferrer">Упътване</a>
        </div>
      </div>
    </section>
  );
}

export function Futar() {
  return (
    <footer className={st.futar}>
      <div className={`${o.vatreshno} ${st.futarRed}`}>
        <div>
          <img src={`${IMG}/logo.webp`} alt="Марков 1991" width={420} height={294} className={st.futarLogo} loading="lazy" />
          <p className={st.tihMalko}>Месарска къща Марков 1991</p>
        </div>
        <div>
          <p className={st.futarZagl}>Цех и магазин</p>
          <p>{KONTAKT.adres}</p>
          <p>Всеки ден 8:00–20:00</p>
        </div>
        <div>
          <p className={st.futarZagl}>Телефони</p>
          <p><a href={KONTAKT.miroslav.href}>{KONTAKT.miroslav.tel}</a> · {KONTAKT.miroslav.ime}, поръчки</p>
          <p><a href={KONTAKT.georgi.href}>{KONTAKT.georgi.tel}</a> · {KONTAKT.georgi.ime}, технолог</p>
          <p><a href={`mailto:${KONTAKT.imeil}`}>{KONTAKT.imeil}</a></p>
        </div>
        <div>
          <p className={st.futarZagl}>Доставка</p>
          <p>Еконт и Спиди до цяла България или вземане от караваните в София и Благово.</p>
          <a className={o.btn} href="#vitrina">Поръчай онлайн</a>
        </div>
      </div>
    </footer>
  );
}

export function DolnaLenta() {
  return (
    <div className={st.dolnaLenta}>
      <p>
        <b>Концепция от ProMarketing</b> · 🌐 petevai.com · promarketing.pw
      </p>
      <p>Продуктите и цените са от markov1991.com към 16.12.2026. Отзивите са истински, от Google Карти. Снимките са на Марков 1991. Поръчката, формите, чатът и AI телефонът в концепцията са примерни. Отстъпките на кутиите, абонаментът и промото са примерни.</p>
    </div>
  );
}
