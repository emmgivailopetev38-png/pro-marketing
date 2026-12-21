"use client";

import Link from "next/link";
import { useState, type ReactNode, type SyntheticEvent } from "react";
import { OTZIVI } from "@/lib/site/otzivi";
import { DEN, MARIA, NIKOLAY, REKLAMI, type Balon } from "./danni";
import { IlEzero, IlStena, Otmetka, Primerno } from "./obshti";
import st from "./svilen.module.css";

/* ───────── коментарите и съобщенията ───────── */

function Nishka({ baloni, ime, children }: { baloni: Balon[]; ime: string; children?: ReactNode }) {
  return (
    <div className={st.messenger} role="group" aria-label={`Пример: разговор с ${ime} в Messenger`}>
      <div className={st.messengerGlava}>
        <b>Messenger</b>
        <span>Езера и градини – СЕД · {ime}</span>
      </div>
      <div className={st.messengerTyalo}>
        {baloni.map((b, i) =>
          b.ot === "klient" ? (
            <div key={i} className={st.mKlient}>
              <span className={st.mOt}>
                {b.ime} · {b.chas}
              </span>
              <p>{b.tekst}</p>
            </div>
          ) : (
            <div key={i} className={st.mAi}>
              <p>{b.tekst}</p>
              <span className={st.mOt}>
                <span className={st.aiEtiketTamen}>🤖 AI асистент</span> · {b.chas}
              </span>
            </div>
          ),
        )}
        {children}
      </div>
    </div>
  );
}

export function SaobshteniaSekcia() {
  return (
    <section id="saobshtenia" className={st.sekcia} aria-labelledby="saob-z">
      <div className={st.obvivka}>
        <h2 id="saob-z" className={st.h2}>
          Коментарите и съобщенията
        </h2>
        <p className={st.pod}>
          На коментарите и съобщенията във Facebook се отговаря до минута, по твоите правила. Истинските запитвания идват направо при теб.
        </p>
        <div className={st.nishki}>
          <Nishka baloni={MARIA} ime="Мария">
            <p className={st.predadeno}>
              <span aria-hidden="true">📲</span>
              <span>
                <b>Предадено на Свилен:</b> Мария от Русе иска оглед, езеро ~10 кв. м · 08X XXX XXXX
              </span>
            </p>
          </Nishka>
          <Nishka baloni={NIKOLAY} ime="Николай">
            <p className={`${st.predadeno} ${st.predadenoVapros}`}>
              <span aria-hidden="true">❓</span>
              <span>
                <b>Предадох въпроса на Свилен:</b> „Правите ли басейни?“
              </span>
            </p>
            <p className={st.nishkaBelezhka}>
              Каквото не знае, асистентът го пита теб. Отговорът ти влиза в правилата му за следващия път.
            </p>
          </Nishka>
        </div>
        <p className={st.belezhkaMalka}>Примерни разговори. Телефоните са скрити.</p>
      </div>
    </section>
  );
}

/* ───────── рекламите ───────── */

export function ReklamiSekcia() {
  const [zapitvane, setZapitvane] = useState<number | null>(null);
  return (
    <section id="reklama" className={`${st.sekcia} ${st.sekciaBjala}`} aria-labelledby="reklama-z">
      <div className={st.obvivka}>
        <h2 id="reklama-z" className={st.h2}>
          Реклама за всяка дейност
        </h2>
        <p className={st.pod}>По една реклама за всяка дейност, към хората от района. Натисни бутона в рекламата.</p>
        <div className={st.reklami}>
          {REKLAMI.map((r, i) => (
            <article key={r.d} className={st.reklama} aria-label={`Примерна реклама: ${r.zaglavie}`}>
              <div className={st.fbGlava}>
                <span className={st.fbAvatar} aria-hidden="true">
                  ЕГ
                </span>
                <div>
                  <b>Езера и градини – СЕД</b>
                  <span>Спонсорирано</span>
                </div>
              </div>
              <p className={st.reklamaTekst}>{r.tekst}</p>
              {r.d === "ezera" ? <IlEzero className={st.reklamaIl} /> : <IlStena className={st.reklamaIl} />}
              <div className={st.reklamaDolu}>
                <p>{r.zaglavie}</p>
                <button type="button" className={`${st.btn} ${st.btnFb}`} onClick={() => setZapitvane(i)}>
                  {r.buton}
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className={st.izvestieMyasto} aria-live="polite">
          {zapitvane !== null ? (
            <p className={st.izvestie} key={zapitvane}>
              <span aria-hidden="true">📩</span>
              <span>
                <b>Ново запитване от рекламата „{REKLAMI[zapitvane].zaglavie}“</b>
                {REKLAMI[zapitvane].zapitvane}
              </span>
            </p>
          ) : null}
        </div>
        <p className={st.akcentRed}>Рекламата е за запитвания: всяко идва при теб с име и телефон.</p>
      </div>
    </section>
  );
}

/* ───────── AI-ят на компютъра ───────── */

export function AiSekcia() {
  return (
    <section id="ai" className={st.sekcia} aria-labelledby="ai-z">
      <div className={st.obvivka}>
        <h2 id="ai-z" className={st.h2}>
          AI-ят на твоя компютър
        </h2>
        <p className={st.pod}>Ние го инсталираме и настройваме. Ти говориш, той пише. Всеки ден работи от компютъра ти, а ти само преглеждаш.</p>

        <div className={st.prozorec} role="group" aria-label="Пример: Claude на компютъра ти">
          <div className={st.prozorecLenta}>
            <span className={st.tochkiProzorec} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <b>Claude</b>
            <Primerno tekst="примерен ден" />
          </div>
          <div className={st.prozorecTyalo}>
            <div className={st.denKolona}>
              <p className={st.denZ}>Днес</p>
              <ul className={st.den}>
                {DEN.map((z) => (
                  <li key={z.chas}>
                    <span className={st.denChas}>{z.chas}</span>
                    <span className={st.denZadacha}>{z.zadacha}</span>
                    <span className={st.denOk}>
                      <Otmetka />
                      <span className={st.skrito}>готово</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={st.prozorecChat}>
              <div className={st.pcAz}>
                <span className={st.pcGlas}>🎙 Гласово · 0:04</span>
                <p>„Направи оферта за Петър, подвижна стена 4 метра.“</p>
              </div>
              <div className={st.pcClaude}>
                <p>Готово, пратих ти я за преглед.</p>
                <span className={st.prikachen}>📄 Оферта за Петър · подвижна стена 4 м</span>
                <span className={st.aiEtiketTamen}>🤖 Claude · AI</span>
              </div>
            </div>
          </div>
        </div>
        <p className={st.belezhkaMalka}>Claude е чужд (от Anthropic), но говори и пише на български.</p>
      </div>
    </section>
  );
}

/* ───────── учим те ───────── */

const STAPKI = ["Инсталираме и настройваме заедно на екран", "Правиш го сам, ние гледаме", "Продължаваш сам с едно гласово"];

export function UchimSekcia() {
  return (
    <section id="uchim" className={`${st.sekcia} ${st.sekciaBjala}`} aria-labelledby="uchim-z">
      <div className={st.obvivka}>
        <h2 id="uchim-z" className={st.h2}>
          Учим те да го правиш сам
        </h2>
        <ol className={st.pateka}>
          {STAPKI.map((s, i) => (
            <li key={s}>
              <span className={st.patekaN} aria-hidden="true">
                {i + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <p className={st.akcentRed}>Въпроси между срещите: във Viber.</p>
      </div>
    </section>
  );
}

/* ───────── хора, за които вече го правим ───────── */

type Video = { id: string; src: string; poster: string; len: string; who: string; role: string; rezultat: string; napravihme?: string; zaTeb?: string };

/* Подписите, продължителността и редовете са от app/otzivi/page.tsx и lib/email/dokazatelstva.ts
   (по заданието). Всяка карта е до 30 думи, затова при строителя „еднофамилни“ отпада.
   Строителят е без име (лицето е скрито по негово желание). Истински кадри, без AI → без 🤖. */
const VIDEA: Video[] = [
  {
    id: "stroitel",
    src: "/otzivi/video/stroitel.mp4",
    poster: "/otzivi/video/stroitel.jpg",
    len: "1:15",
    who: "Клиент от строителството",
    role: "строи къщи · лицето е скрито по негово желание",
    rezultat: "От 3-4 на 50-60 запитвания на месец, по неговите думи.",
    napravihme: "видеа и реклами с AI.",
  },
  {
    id: "ivo",
    src: "/otzivi/video/ivo.mp4",
    poster: "/otzivi/video/ivo.jpg",
    len: "1:21",
    who: "Иво",
    role: "кредитен консултант, Плевен",
    rezultat: "Договор с клиент за под 2 минути, по неговите думи.",
    zaTeb: "Неговите документи излизат сами. Твоите оферти ще излизат от гласово.",
  },
  {
    id: "kati",
    src: "/otzivi/video/kati.mp4",
    poster: "/otzivi/video/kati.jpg",
    len: "1:45",
    who: "Кати",
    role: "терапевт и психолог, Пловдив · менторска програма",
    rezultat: "Сама прави видеата си с AI. Един неин клип стигна 278 000 гледания във Facebook, без платена реклама.",
    zaTeb: "После продължаваш сам.",
  },
];

const SKRIINSHOTI = OTZIVI.filter((o) => o.id === "stroitel-viber-2026-10" || o.id === "onlain-magazin-viber-2026-09");

/** Пуснатото видео спира другите. */
function spriDrugite(e: SyntheticEvent<HTMLVideoElement>) {
  const tova = e.currentTarget;
  document.querySelectorAll<HTMLVideoElement>("video[data-otziv]").forEach((v) => {
    if (v !== tova && !v.paused) v.pause();
  });
}

export function KlientiSekcia() {
  return (
    <section id="klienti" className={st.sekcia} aria-labelledby="klienti-z">
      <div className={st.obvivka}>
        <h2 id="klienti-z" className={st.h2}>
          Хора, за които вече го правим
        </h2>
        <p className={st.pod}>Истински кадри. Натисни ▶ и ги чуй сам, със звука.</p>

        <div className={st.videa}>
          {VIDEA.map((v) => (
            <article key={v.id} className={st.videoKarta}>
              <div className={st.videoRamka}>
                <video
                  data-otziv
                  controls
                  preload="none"
                  playsInline
                  poster={v.poster}
                  onPlay={spriDrugite}
                  aria-label={`Видео отзив: ${v.who}, ${v.role}`}
                >
                  <source src={v.src} type="video/mp4" />
                </video>
              </div>
              <div className={st.videoTekst}>
                <p className={st.realen}>📍 Реален кадър · {v.len}</p>
                <p className={st.videoKoi}>{v.who}</p>
                <p className={st.videoRolya}>{v.role}</p>
                <p className={st.videoRezultat}>{v.rezultat}</p>
                {v.napravihme ? (
                  <p className={st.videoNapravihme}>
                    <span>Направихме:</span> {v.napravihme}
                  </p>
                ) : null}
                {v.zaTeb ? <p className={st.videoZaTeb}>{v.zaTeb}</p> : null}
              </div>
            </article>
          ))}
        </div>

        <h3 className={st.h3}>Съобщения от клиенти</h3>
        <div className={st.skriinshoti}>
          {SKRIINSHOTI.map((o) => (
            <figure key={o.id} className={st.skriinshot}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o.snimka.src} width={o.snimka.width} height={o.snimka.height} alt={o.text} loading="lazy" decoding="async" />
              <figcaption>
                {o.etiket} · {o.kanal} · {o.data}
              </figcaption>
            </figure>
          ))}
        </div>

        <Link href="/otzivi" className={st.vsichki}>
          Всички видео отзиви →
        </Link>
      </div>
    </section>
  );
}

/* ───────── въпроси ───────── */

const VAPROSI: [string, string][] = [
  [
    "Наш ли е AI-ят?",
    "От чужбина е: Claude, от най-силните в момента. Говориш с него на български. Работи на целия ти компютър и сам влиза в Chrome и във Facebook.",
  ],
  ["Трябва ли да купувам приложение или домейн?", "Не. Инсталираме го ние. Сайтът остава на твоя адрес."],
  ["Трябва ли да деля фирмата на две?", "За сайта не трябва. Стига двете дейности да имат свои страници и своя реклама."],
  [
    "С компютъра съм скаран. Ще се справя ли?",
    "Ако пращаш гласови във Viber, ще се справиш. Всичко става с говорене, а първите пъти го правим заедно на екран.",
  ],
  ["Ами ако AI-ят сбърка в офертата?", "Всяка оферта минава през теб, преди да тръгне. Поправяш я с едно гласово и той запомня."],
  ["Какво остава мое?", "Всичко: сайтът, AI-ят, задачите, профилите и данните."],
];

export function VaprosiSekcia() {
  return (
    <section id="vaprosi" className={`${st.sekcia} ${st.sekciaBjala}`} aria-labelledby="vaprosi-z">
      <div className={`${st.obvivka} ${st.uzko}`}>
        <h2 id="vaprosi-z" className={st.h2}>
          Въпроси
        </h2>
        <div className={st.vaprosi}>
          {VAPROSI.map(([v, o]) => (
            <details key={v} className={st.vapros}>
              <summary>
                <span>{v}</span>
                <span className={st.plus} aria-hidden="true" />
              </summary>
              <p>{o}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
