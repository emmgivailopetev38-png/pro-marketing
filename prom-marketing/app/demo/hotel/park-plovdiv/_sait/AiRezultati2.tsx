import Image from "next/image";
import pk from "../park.module.css";
import st from "./ai.module.css";
import { MENU, SNIMKA } from "./sait-danni";
import { evro } from "./smetki";

/* Още четири готови екрана. Числата и имената са примерни. */

export function Imeil({ do_, tema, tekst, prikachen }: { do_: string; tema: string; tekst: string; prikachen?: string }) {
  return (
    <div className={st.imeil}>
      <p className={st.imeilStatus}>✉️ Чернова · чака Вашето одобрение</p>
      <p>
        <b>До:</b> {do_}
      </p>
      <p>
        <b>Тема:</b> {tema}
      </p>
      <p className={st.imeilTekst}>{tekst}</p>
      {prikachen && <p className={st.prikachen}>📎 {prikachen}</p>}
    </div>
  );
}

/* d) Пост с истинската снимка на лобито (снимката не е AI), текстът е писан с AI. */
export function Post() {
  return (
    <div className={st.post}>
      <p className={st.postGlava}>
        <b>Park Hotel Plovdiv</b> · Facebook и Instagram
      </p>
      <div className={st.postSnimka}>
        <Image src={SNIMKA("lobi-2")} alt="Лобито на хотела" fill sizes="(max-width: 900px) 90vw, 440px" className={st.cover} />
      </div>
      <p className={st.postTekst}>
        Посрещнете 2027 при нас, в парк „Лаута“. Новогодишна вечеря с DJ парти и томбола, брънч на 1 януари и термалната зона на
        Релакс клуба. Пакетът за 3 дни в двойна стандартна стая е 696 €. Запазете си стая на рецепцията.
      </p>
      <p className={st.postStatus}>🗓 Насрочено за 18:00 · 🤖 текстът е написан с AI</p>
    </div>
  );
}

/* h) Обедното меню на 3 езика (част от него). */
const PREVODI: { id: string; en: string; de: string; ru: string }[] = [
  { id: "tarator", en: "Tarator, cold yogurt soup", de: "Tarator, kalte Joghurtsuppe", ru: "Таратор, холодный суп" },
  { id: "gracka", en: "Greek salad", de: "Griechischer Salat", ru: "Греческий салат" },
  { id: "musaka", en: "Moussaka", de: "Moussaka", ru: "Мусака" },
  { id: "pastarva", en: "Trout with green salad", de: "Forelle mit grünem Salat", ru: "Форель с зелёным салатом" },
];

export function Prevod() {
  const cena = (id: string) => evro(MENU.find((y) => y.id === id)?.centa ?? 0);
  return (
    <div className={st.prevod}>
      {(["en", "de", "ru"] as const).map((e) => (
        <div key={e} className={st.prevodKolona}>
          <p className={st.ezik}>{e === "en" ? "English" : e === "de" ? "Deutsch" : "Русский"}</p>
          <ul>
            {PREVODI.map((p) => (
              <li key={p.id}>
                <span>{p[e]}</span>
                <span>{cena(p.id)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className={st.malkoEkran}>Показани са 4 от 17 ястия. Цените са от обедното меню.</p>
    </div>
  );
}

/* f) Отчет на една страница с графика. Всички числа са примерни. */
const SEDMICI = [
  { ime: "1–7.12", zaetost: 64 },
  { ime: "8–14.12", zaetost: 71 },
  { ime: "15–21.12", zaetost: 78 },
  { ime: "22–28.12", zaetost: 86 },
];

export function Otchet() {
  return (
    <div className={st.otchet}>
      <p className={st.otchetZagl}>
        Декември · отчет за управителя <span className={pk.primerno}>примерни числа</span>
      </p>
      <dl className={st.plochki}>
        <div>
          <dt>Заетост до момента</dt>
          <dd>72 %</dd>
        </div>
        <div>
          <dt>Събития в залите</dt>
          <dd>9</dd>
        </div>
        <div>
          <dt>Обеди в „Лаута“</dt>
          <dd>640</dd>
        </div>
      </dl>
      <figure className={st.grafika}>
        <figcaption>Заетост по седмици, %</figcaption>
        <svg viewBox="0 0 320 150" role="img" aria-label="Заетост по седмици: 64, 71, 78 и 86 процента">
          {SEDMICI.map((s, i) => {
            const h = s.zaetost * 1.2;
            const x = 20 + i * 76;
            return (
              <g key={s.ime}>
                <rect x={x} y={120 - h} width={48} height={h} rx={4} className={i === SEDMICI.length - 1 ? st.stalbPosleden : st.stalb} />
                <text x={x + 24} y={114 - h} textAnchor="middle" className={st.stalbChislo}>
                  {s.zaetost}
                </text>
                <text x={x + 24} y={138} textAnchor="middle" className={st.stalbIme}>
                  {s.ime}
                </text>
              </g>
            );
          })}
          <line x1="12" y1="120" x2="312" y2="120" className={st.os} />
        </svg>
      </figure>
      <p className={st.otchetIzvod}>Последната седмица е най-пълна заради Нова година. Залите са свободни на 23 и 30.12.</p>
    </div>
  );
}

/* g) Папка в Drive с 14 фактури + чернова до счетоводителя. */
const FAILOVE = [
  "Фактура 0001284 · ток · ноември.pdf",
  "Фактура 0458812 · вода · ноември.pdf",
  "Фактура 2201 · доставка продукти.pdf",
  "Фактура 2214 · доставка продукти.pdf",
  "Фактура 773 · пране на бельо.pdf",
  "Фактура 31009 · интернет.pdf",
];

export function Fakturi() {
  return (
    <div className={st.dvaEkrana}>
      <div className={st.papka}>
        <p className={st.papkaPat}>📁 Drive › Счетоводство › Ноември 2026 · 14 файла</p>
        <ul>
          {FAILOVE.map((f) => (
            <li key={f}>📄 {f}</li>
          ))}
          <li className={st.oshte}>и още 8 файла</li>
        </ul>
        <span className={pk.primerno}>примерно</span>
      </div>
      <Imeil
        do_="счетоводителя Ви"
        tema="Парк Хотел Пловдив · фактурите за ноември"
        tekst="Здравейте, фактурите за ноември са в папката по-долу, 14 файла. Ако липсва нещо, пишете ми и ще го добавя."
        prikachen="Линк към папката „Ноември 2026“"
      />
    </div>
  );
}
