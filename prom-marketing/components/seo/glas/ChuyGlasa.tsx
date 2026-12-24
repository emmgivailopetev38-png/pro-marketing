/* „Чуй как звучи“ в /glasov-ai-agent: 14-секундното видео с Ели, AI
   асистентката ни. Плейърът е на браузъра: preload="none", без автопускане,
   постерът се вижда и без JavaScript. Репликите са препис от самия звук. */
import { PleyarGlas } from "./PleyarGlas";

export const VIDEO_GLAS = {
  path: "/videa/eli-zvani.mp4",
  poster: "/videa/eli-zvani.jpg",
  ime: "Как звучи AI глас на български: Ели звъни на нов клиент",
  opisanie: "14 секунди запис с Ели, AI асистентка на ПроМаркетинг: запитване в 21:14, обаждане в 21:16 и записан час.",
  /** Кога файлът е качен на сайта (git log --diff-filter=A). */
  kachen: "2026-11-03T13:11:02+02:00",
  trae: "PT14S",
};

const REPLIKI: { koy: string; kakvo: string; ai?: boolean }[] = [
  { koy: "Разказвачът", kakvo: "При мен е друго. Всеки нов клиент получава обаждане до минути. Ели, AI асистентката ми, му звъни и му записва час." },
  { koy: "Ели", kakvo: "Здравейте! Обаждам се от ПроМаркетинг. Кога ви е удобно за среща?", ai: true },
];

export function ChuyGlasa() {
  return (
    <section className="v2-section st-chuy" id="chuy">
      <div className="v2-wrap st-chuy-dva">
        <div className="st-chuy-uvod">
          <h2 className="v2-title-plain">Чуй как звучи</h2>
          <p className="pmA-lead">14 секунди с Ели, AI асистентката, която направихме за нашата фирма. В записа запитването идва в 21:14, а в 21:16 тя звъни и записва час.</p>
        </div>
        <figure className="st-chuy-video">
          <PleyarGlas src={VIDEO_GLAS.path} poster={VIDEO_GLAS.poster} ime={VIDEO_GLAS.ime} />
          <figcaption>🤖 AI глас. Ели е AI асистентка.</figcaption>
        </figure>
        <dl className="st-repliki">
          {REPLIKI.map((r) => (
            <div key={r.koy} className={r.ai ? "is-ai" : undefined}>
              <dt>{r.koy}</dt>
              <dd>{r.kakvo}</dd>
            </div>
          ))}
          <div className="is-kray">
            <dt>Накрая</dt>
            <dd>Среща записана за утре в 10:00.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
