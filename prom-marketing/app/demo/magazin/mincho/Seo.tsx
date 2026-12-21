"use client";

import st from "./mincho.module.css";
import { SEO, chakaTeb, chakat, type Rezhim, type Sastoyanie, type SeoId, type SeoRed } from "./danni";

function Karta({ r, odobri }: { r: SeoRed; odobri: (id: SeoId) => void }) {
  return (
    <li className={st.seoKarta}>
      <div className={st.seoGore}>
        <b>{r.vid === "statia" ? "📝 Статия за блога" : r.kade}</b>
        <span className={st.etiket}>{r.problem}</span>
      </div>
      {r.staro && (
        <p className={st.seoStaro}>
          <small>Сега:</small> {r.staro}
        </p>
      )}
      <p className={st.seoNovo}>
        <small>{r.vid === "statia" ? "Заглавие:" : "Ново заглавие:"}</small> {r.novoZ}
      </p>
      <p className={st.seoOpis}>
        <small>{r.vid === "statia" ? "Какво е:" : "Описание:"}</small> {r.novoO}
      </p>
      {r.spryano && (
        <p className={st.spryano}>
          ✋ Спрях {r.spryano} от текста. При добавките не пишем, че лекуват. Затова чака теб.
        </p>
      )}
      <button type="button" className={`${st.btn} ${st.btnDa} ${r.spryano ? st.puls : ""}`} onClick={() => odobri(r.id)}>
        ✓ Одобри
      </button>
    </li>
  );
}

function Opraveni({ s }: { s: Sastoyanie }) {
  const gotovi = SEO.filter((r) => !chakaTeb(s, r));
  if (gotovi.length === 0) return <p className={st.prazno}>Още нищо не е качено. Всичко чака твоето „Одобри“.</p>;
  return (
    <ul className={st.opraveni}>
      {gotovi.map((r) => (
        <li key={r.id}>
          <b>{r.vid === "statia" ? r.novoZ : r.kade}</b>
          <small>{s.odobreniSeo.includes(r.id) ? "✓ одобрено от теб · качено" : "✓ мина само · качено"}</small>
        </li>
      ))}
    </ul>
  );
}

/* Стъпка 4: листът за тази седмица. */
export function SeoSpisak({ s, odobri }: { s: Sastoyanie; odobri: (id: SeoId) => void }) {
  const chakashti = SEO.filter((r) => chakaTeb(s, r));
  return (
    <div className={st.seo}>
      <div className={st.tabloGlava}>
        <b>Чакат теб: {chakashti.length}</b>
        <span className={st.primerno}>примерно</span>
      </div>
      {chakashti.length > 0 ? (
        <ul className={st.seoLista}>
          {chakashti.map((r) => (
            <Karta key={r.id} r={r} odobri={odobri} />
          ))}
        </ul>
      ) : (
        <p className={st.gotovo}>Всичко за тази седмица е качено ✓</p>
      )}
      <div className={st.tabloGlava}>
        <b>Оправени тази седмица</b>
      </div>
      <Opraveni s={s} />
    </div>
  );
}

/* Стъпка 5: правилото „какво минава само“ + статията. */
export function SeoPravila({ s, smeni, odobri }: { s: Sastoyanie; smeni: (r: Rezhim) => void; odobri: (id: SeoId) => void }) {
  const ch = chakat(s);
  const statia = SEO.find((r) => r.vid === "statia")!;
  const statiaChaka = chakaTeb(s, statia);
  const izbori: { r: Rezhim; z: string; t: string }[] = [
    { r: "spryanoChaka", z: "Минават сами", t: "Чака теб само текст, в който асистентът е спрял нещо." },
    { r: "vsichkoChaka", z: "Всичко чака мен", t: "Нищо не се качва без твоето „Одобри“." },
  ];
  return (
    <div className={st.seo}>
      <fieldset className={st.grupa}>
        <legend>SEO текстовете</legend>
        <div className={st.izbori}>
          {izbori.map((i) => (
            <button key={i.r} type="button" className={st.izbor} aria-pressed={s.rezhim === i.r} onClick={() => smeni(i.r)}>
              <b>{i.z}</b>
              <small>{i.t}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <p className={st.chakaLenta} aria-live="polite" data-nula={ch.obshto === 0 ? "" : undefined}>
        {ch.obshto === 0 ? "Нищо не чака теб ✓" : `${ch.obshto} ${ch.obshto === 1 ? "нещо чака" : "неща чакат"} теб`}
        <small>Видеата винаги чакат теб.</small>
      </p>
      <div className={st.statia}>
        <div className={st.seoGore}>
          <b>📝 Статия за блога</b>
          <span className={st.etiket}>{statiaChaka ? "чака теб" : "качена ✓"}</span>
        </div>
        <h4 className={st.statiaZ}>{statia.novoZ}</h4>
        <ol className={st.statiaPlan}>
          <li>Колко грама на ден</li>
          <li>Преди или след тренировка</li>
          <li>Трябва ли „зареждане“</li>
          <li>Креатинът в магазина</li>
        </ol>
        <small className={st.dreben}>{statia.novoO}</small>
        {statiaChaka && (
          <button type="button" className={`${st.btn} ${st.btnDa}`} onClick={() => odobri(statia.id)}>
            ✓ Одобри статията
          </button>
        )}
      </div>
    </div>
  );
}
