/* eslint-disable @next/next/no-img-element -- снимките са оптимизирани предварително */
import Link from "next/link";
import st from "./analiz.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

const IMG = "/demo/markov-1991";
const KONCEPCIA = "/demo/sait/markov-1991";

export function Gore() {
  return (
    <header className={st.gore}>
      <div className={st.vatre}>
        <p className={st.lentaGore}>
          <b>ProMarketing</b> · анализ за Марков 1991 · 16.12.2026
        </p>
        <DemoDiorama tema="mesarnica" ton="tamno" kade="desktop" className={dk.plava} />
        <img className={st.logo} src={`${IMG}/logo.webp`} alt="Логото на Марков 1991" width={420} height={294} fetchPriority="high" />
        <h1 className={st.h1}>Жоро, ето какво видяхме</h1>
        <DemoDiorama tema="mesarnica" ton="tamno" kade="telefon" className={dk.podH1} />
        <p className={st.vavod}>
          Прегледахме сайта ви, отзивите в Google и 10 месарници в България. Хората ви обичат. Сайтът още не го показва.
        </p>
        <dl className={st.chisla}>
          <div>
            <dt>отзива в Google</dt>
            <dd>234</dd>
          </div>
          <div>
            <dt>от тях с 5 звезди</dt>
            <dd>166</dd>
          </div>
          <div className={st.chisloNula}>
            <dt>се виждат на сайта</dt>
            <dd>0</dd>
          </div>
        </dl>
        <p className={st.malko}>
          Двата обекта в Студено буче: къщата 4,4 от 108 отзива и скарата 4,3 от 126. На нито един отзив още няма отговор от вас. Във Facebook имате 1,4 хил. последователи.
        </p>
        <Link className={st.btn} href={KONCEPCIA}>
          Виж как може да изглежда
        </Link>
      </div>
    </header>
  );
}

const DOBRE = [
  { z: "Сайтът е бърз", t: "Основната снимка се показва за около 1 секунда на телефон и 0,3 на компютър. От 10-те прегледани по-бърз е само ДоспатМес. Новият сайт пази тази скорост." },
  { z: "Онлайн магазин с доставка", t: "Еконт и Спиди до цяла България за 6,90 € и безплатно над 75 €. От 10-те прегледани само 3 пишат ясно, че доставят до цяла България." },
  { z: "Калкулатор за ишлеме", t: "Човек сам сглобява поръчката си по свой вкус." },
  { z: "Караваните", t: "Страница с местата и часовете на караваните. От 10-те прегледани никой друг не показва каравани." },
  { z: "Пекарната", t: "Хляб с квас от пещ на дърва. Хората го хвалят в отзивите в Google." },
  { z: "Ясни контакти", t: "Телефон на търговския отдел и на технолога, имейл и адрес. Човек знае на кого да звънне." },
];

export function Dobre() {
  return (
    <section className={st.sek} aria-labelledby="dobre-h">
      <div className={st.vatre}>
        <h2 id="dobre-h" className={st.h2}>Какво вече е добре</h2>
        <ul className={st.dobre}>
          {DOBRE.map((d) => (
            <li key={d.z}>
              <h3>{d.z}</h3>
              <p>{d.t}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

type Vaz = { z: string; sega: string; novo: string; img?: { f: string; w: number; h: number; alt: string }; kade: string };

const VAZ: Vaz[] = [
  {
    z: "234 отзива чакат да ги видят",
    sega: "На сайта няма нито дума за отзивите и за Google.",
    novo: "Истинските отзиви са до витрината и до всеки продукт, с филтри: хлябът, скарата, сухите мезета.",
    kade: "#otzivi",
  },
  {
    z: "Вашите снимки са по-силни от тези от фотобанка",
    sega: "Голямата снимка най-горе на началната е снимка от фотобанка. Още 3 от 20-те снимки там са такива.",
    novo: "Месарницата ви, караваните, пещта и хората. Всяка снимка е ваша.",
    img: { f: "sega-stock-hero.webp", w: 640, h: 360, alt: "Снимката от фотобанка, която сега стои най-горе на сайта" },
    kade: "#vhod",
  },
  {
    z: "Отговор на всеки отзив",
    sega: "0 от 234 отзива имат отговор от собственика.",
    novo: "Всяка сутрин AI ви готви чернова на отговор. Вие само я одобрявате.",
    img: { f: "g-irena-malinova.webp", w: 760, h: 494, alt: "Отзив на Ирена Малинова в Google без отговор от собственика" },
    kade: "#otzivi",
  },
  {
    z: "Лицата и историята",
    sega: "Текстовете са общи. Не се виждат хората, цехът и годините от 1991 насам.",
    novo: "Месарят, пещта, щъркелите над сградата и сътрудничеството с УХТ Пловдив.",
    kade: "#istoriya",
  },
  {
    z: "Първият екран на телефона",
    sega: "Част от началната се появява чак при превъртане. На бързо превъртане и на снимка за споделяне екранът изглежда празен.",
    novo: "Още в първата секунда човек е в магазина: снимка, името, звездите и бутон.",
    img: { f: "sega-mob-ekran1.webp", w: 390, h: 844, alt: "Първият екран на сегашния сайт на телефон" },
    kade: "#vhod",
  },
  {
    z: "4 обекта на едно място",
    sega: "Магазинът, скарата и караваните са на отделни страници. Няма „отворено сега“ и няма пътя Видин – София.",
    novo: "Карта на пътя, 4 обекта с часовете, „Отворено сега“ и бутон „Упътване“.",
    kade: "#obekti",
  },
  {
    z: "По-голяма поръчка от същия клиент",
    sega: "Поръчката е продукт по продукт. Няма кутии, подарък или идеи какво върви с какво.",
    novo: "Готови кутии, кутия за проба, „Върви с“, лента до безплатната доставка и подаръчна карта.",
    kade: "#kutii",
  },
];

export function Vazmozhnosti() {
  return (
    <section className={`${st.sek} ${st.tamna}`} aria-labelledby="vaz-h">
      <div className={st.vatre}>
        <h2 id="vaz-h" className={st.h2}>Голямата възможност</h2>
        <p className={st.vavod}>7 неща, с които сайтът може да продава колкото месарницата ви на живо.</p>
        <ol className={st.vazSpisak}>
          {VAZ.map((v) => (
            <li key={v.z} className={st.vaz}>
              <h3>{v.z}</h3>
              <div className={st.segaNovo}>
                <p>
                  <span className={st.etSega}>Сега</span>
                  {v.sega}
                </p>
                <p>
                  <span className={st.etNovo}>С новия сайт</span>
                  {v.novo}{" "}
                  <Link href={`${KONCEPCIA}${v.kade}`} className={st.link}>
                    Виж го в концепцията
                  </Link>
                </p>
              </div>
              {v.img && <img className={st.vazImg} src={`${IMG}/${v.img.f}`} alt={v.img.alt} width={v.img.w} height={v.img.h} loading="lazy" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const SKR = [
  { f: "g-tihomir-todorov.webp", h: 462, ime: "Тихомир Тодоров" },
  { f: "g-hristo-ivanov.webp", h: 528, ime: "Христо Иванов" },
  { f: "g-irena-malinova.webp", h: 494, ime: "Ирена Малинова" },
  { f: "g-mila-panteleeva.webp", h: 504, ime: "Мила Пантелеева" },
  { f: "g-georgi-dangov.webp", h: 564, ime: "Георги Дангов" },
];

export function GoogleSkrinshoti() {
  return (
    <section className={st.sek} aria-labelledby="gs-h">
      <div className={st.vatre}>
        <h2 id="gs-h" className={st.h2}>Ето какво пишат хората в Google</h2>
        <p className={st.vavod}>5 от 166-те отзива с 5 звезди. Снимки от Google Карти, 16.12.2026.</p>
        <ul className={st.skrinshoti}>
          {SKR.map((s) => (
            <li key={s.f}>
              <img src={`${IMG}/${s.f}`} alt={`Отзив на ${s.ime} в Google Карти, 5 звезди`} width={760} height={s.h} loading="lazy" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
