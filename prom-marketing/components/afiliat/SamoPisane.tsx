import Link from "next/link";
import { IMEIL, PISANE, PISANE_KANALI, PISANE_NENUZHNO } from "@/lib/afiliat/tekstove";
import { ChatPrimer } from "./ChatPrimer";

/* „Може и само с писане“ (26.12.2026): афилиейтът търси клиенти по имейл и по чат,
   без обаждания и без камера. Стиловете са в app/afiliat/pisane.css. */

/** Началото на готовия имейл, за да е примерът същият като писмото в „Материали“. */
const IMEIL_NACHALO = IMEIL.tekst.split("\n\n")[1];

function Nenuzhno() {
  return (
    <div className="afp-ne">
      <p className="afp-etiket">Не е нужно</p>
      <ul>
        {PISANE_NENUZHNO.map((x) => (
          <li key={x}>
            <span aria-hidden className="afp-x">
              ✕
            </span>
            <s>{x}</s>
          </li>
        ))}
      </ul>
      <p className="afp-ne-kray">Обажданията, срещата, демото и офертата са работа на нашия екип.</p>
    </div>
  );
}

function ImeilPrimer() {
  return (
    <figure className="afp-imeil">
      <p className="afp-imeil-red">
        <span>До</span> имейла на фирмата
      </p>
      <p className="afp-imeil-red">
        <span>Тема</span> <b>{IMEIL.tema}</b>
      </p>
      <p className="afp-imeil-tyalo">Здравейте, {IMEIL_NACHALO.charAt(0).toLowerCase() + IMEIL_NACHALO.slice(1)}</p>
      <p className="afp-imeil-link">promarketing.pw/r/твоят-код</p>
      <figcaption>Готовото писмо те чака в „Материали“, с твоя линк вътре.</figcaption>
    </figure>
  );
}

/** Цялата секция на входната страница /afiliat. */
export function SamoPisane() {
  return (
    <section id="pisane" className="afp" aria-labelledby="pisane-z">
      <h2 id="pisane-z" className="afp-h">
        {PISANE.zaglavie}
      </h2>
      <p className="afp-uvod">{PISANE.uvod}</p>

      <div className="afp-mrezha">
        <ChatPrimer zhiv />
        <div className="afp-dyasno">
          <ImeilPrimer />
          <Nenuzhno />
        </div>
      </div>

      <div className="afp-kanali">
        <p className="afp-etiket">Откъде пишеш</p>
        <ul>
          {PISANE_KANALI.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>

      <div className="afp-dolu">
        <p>{PISANE.pravilo}</p>
        <Link href="/afiliat/registracia" className="v2-btn v2-btn-primary is-lg justify-center">
          Направи си профил
        </Link>
      </div>
    </section>
  );
}

/** Тясната лента над формата за регистрация (на телефон). */
export function SamoPisaneLenta() {
  return (
    <p className="afp-lenta">
      <span aria-hidden>✍️</span>
      <span>
        <b>{PISANE.zaglavie}.</b> {PISANE.kratko}
      </span>
    </p>
  );
}

/** Панелът до формата за регистрация. */
export function SamoPisaneKratko() {
  return (
    <aside className="afp afp-kratko" aria-labelledby="pisane-k">
      <h2 id="pisane-k" className="afp-h">
        {PISANE.zaglavie}
      </h2>
      <p className="afp-uvod">{PISANE.uvod}</p>
      <ChatPrimer />
      <Nenuzhno />
    </aside>
  );
}
