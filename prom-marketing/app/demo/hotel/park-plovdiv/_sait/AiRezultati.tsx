import pk from "../park.module.css";
import st from "./ai.module.css";
import type { ZadachaId } from "./ai-zadachi";
import { Fakturi, Imeil, Otchet, Post, Prevod } from "./AiRezultati2";
import { Korona } from "./Korona";
import { MENU } from "./sait-danni";
import { evro } from "./smetki";

/* Готовите резултати като истински екрани. Всички имена, адреси и суми тук са примерни. */

export function AiRezultat({ id }: { id: ZadachaId }) {
  switch (id) {
    case "sait":
      return <SaitCena />;
    case "oferta":
      return <Oferta />;
    case "imeili":
      return <Imeili />;
    case "otzivi":
      return <Otzivi />;
    case "post":
      return <Post />;
    case "prevod":
      return <Prevod />;
    case "otchet":
      return <Otchet />;
    case "fakturi":
      return <Fakturi />;
  }
}

/* c) Най-яркото: страницата на ресторанта от демото, с новата цена и новото ястие. */
function SaitCena() {
  const supi = MENU.filter((y) => y.grupa === "supi");
  const musaka = MENU.find((y) => y.id === "musaka");
  return (
    <div className={st.ekranSait}>
      <div className={st.ekranAdres}>
        <span>🔒 parkhotelplovdiv.com/restorant</span>
        <span className={st.publikuvano}>Публикувано ✓</span>
      </div>
      <div className={st.ekranSaitTyalo}>
        <p className={st.ekranSaitLogo}>
          <Korona className={st.koronaMalka} /> Ресторант „Лаута“ · обедно меню
        </p>
        <h4 className={st.ekranGrupa}>Супи</h4>
        <ul className={st.ekranMenu}>
          {supi.map((y) => (
            <li key={y.id}>
              <span>
                {y.ime} <small>{y.kolichestvo}</small>
              </span>
              <span>{evro(y.centa)}</span>
            </li>
          ))}
          <li className={st.novo}>
            <span>
              Крем супа от броколи <small>300 г</small> <em>ново</em>
            </span>
            <span>3,20 €</span>
          </li>
        </ul>
        <h4 className={st.ekranGrupa}>Основни</h4>
        <ul className={st.ekranMenu}>
          <li className={st.novo}>
            <span>
              {musaka?.ime} <small>{musaka?.kolichestvo}</small>
            </span>
            <span>
              <s>{evro(musaka?.centa ?? 0)}</s> 5,90 €
            </span>
          </li>
        </ul>
      </div>
      <p className={st.ekranBel}>
        Промяната е на сайта за около минута, без да чакате програмист. Цената на супата е примерна.
      </p>
    </div>
  );
}

/* b) PDF оферта с логото + чернова на имейл. Цените са примерни: AI ги взима от Вашия ценоразпис. */
const OFERTA_REDOVE: [string, string, number][] = [
  ["Зала Улпия", "2 дни", 60000],
  ["Кафе-пауза", "4 × 40 души", 48000],
  ["Обяд в „Лаута“", "2 × 40 души", 72000],
];

function Oferta() {
  const obshto = OFERTA_REDOVE.reduce((s, r) => s + r[2], 0);
  return (
    <div className={st.dvaEkrana}>
      <div className={st.pdf}>
        <p className={st.pdfLogo}>
          <Korona className={st.koronaMalka} /> Park Hotel Plovdiv
        </p>
        <p className={st.pdfZagl}>Оферта за фирмено събитие</p>
        <p className={st.pdfPod}>40 души · зала Улпия · 2 дни</p>
        <table className={st.pdfTablica}>
          <tbody>
            {OFERTA_REDOVE.map(([a, b, c]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{b}</td>
                <td>{evro(c).replace(",00", "")}</td>
              </tr>
            ))}
            <tr className={st.pdfObshto}>
              <td colSpan={2}>Общо</td>
              <td>{evro(obshto).replace(",00", "")}</td>
            </tr>
          </tbody>
        </table>
        <span className={pk.primerno}>цените са примерни</span>
      </div>
      <Imeil
        do_="office@firma-primer.bg"
        tema="Оферта за събитие, 40 души, зала Улпия"
        tekst="Здравейте, благодаря за запитването. Прилагам офертата за двата дни в зала Улпия с кафе-паузите и обяда. Ако искате друга подредба на залата, кажете и ще я сменим."
        prikachen="Оферта-Park-Hotel-Plovdiv.pdf"
      />
    </div>
  );
}

/* a) Три чернови на езика на госта. */
const IMEILI = [
  { ezik: "EN", ot: "Mark T.", tema: "Re: Room for 2 nights in March", tekst: "Dear Mark, thank you for writing to us. A Deluxe room is available for 12–14 March. Check-in is after 14:00 and parking is free." },
  { ezik: "DE", ot: "Sabine K.", tema: "AW: Zimmer für Familie", tekst: "Liebe Sabine, vielen Dank für Ihre Anfrage. Unsere Junior Suite hat bis zu 50 m², eine Terrasse und Platz für bis zu 4 Personen." },
  { ezik: "RU", ot: "Ольга М.", tema: "Re: Номер на 8 марта", tekst: "Здравствуйте, Ольга! Спасибо за письмо. На 8 марта есть стандартный номер для двоих. Заезд после 14:00." },
];

function Imeili() {
  return (
    <ul className={st.spisakEkran}>
      {IMEILI.map((m) => (
        <li key={m.ezik} className={st.imeilRed}>
          <p className={st.imeilGlava}>
            <span className={st.ezik}>{m.ezik}</span> <b>{m.ot}</b> · {m.tema}
          </p>
          <p className={st.imeilTekst}>{m.tekst}</p>
          <p className={st.imeilStatus}>Чернова · чака одобрение</p>
        </li>
      ))}
      <li className={st.malkoEkran}>Гостите и датите са примерни.</li>
    </ul>
  );
}

/* e) Три отговора на отзиви, всеки на езика на госта. */
const OTZIVI = [
  { kade: "Google", zvezdi: 5, ot: "James W.", otziv: "Lovely hotel in the park, very quiet rooms.", otgovor: "Thank you, James! We are glad you enjoyed the quiet of Lauta park. Hope to see you again in Plovdiv." },
  { kade: "Booking", zvezdi: 4, ot: "Thomas B.", otziv: "Gutes Frühstück, das Zimmer war etwas warm.", otgovor: "Danke, Thomas! Die Klimaanlage ist in jedem Zimmer einzeln regelbar. Die Rezeption hilft Ihnen jederzeit gern." },
  { kade: "Google", zvezdi: 5, ot: "Елена П.", otziv: "Отличный отель, вкусный ресторан.", otgovor: "Спасибо, Елена! Передадим ваши слова команде ресторана «Лаута»." },
];

function Otzivi() {
  return (
    <ul className={st.spisakEkran}>
      {OTZIVI.map((o) => (
        <li key={o.ot} className={st.otziv}>
          <p className={st.imeilGlava}>
            <span className={st.ezik}>{o.kade}</span> <span aria-label={`${o.zvezdi} звезди`}>{"★".repeat(o.zvezdi)}</span> <b>{o.ot}</b>
          </p>
          <p className={st.otzivTekst}>„{o.otziv}“</p>
          <p className={st.otgovor}>
            <b>Отговор:</b> {o.otgovor}
          </p>
        </li>
      ))}
      <li className={st.malkoEkran}>Отзивите и имената са примерни. Отговорите излизат след Вашето одобрение.</li>
    </ul>
  );
}
