"use client";

import { ETAPI, FIRMA, NOVI, PUT, obyava } from "./danni";
import { ObyavaKarta, Snimka } from "./obshti";
import type { Im } from "./useImoti";
import e from "./ekrani.module.css";

/* Уау-то: обявата става своя страница в сайта и пост във Facebook пред очите Ви.
   По 2,5 s на етап, без цикъл; „Покажете края“ и ⏸ от първата секунда. */

export function EkranObyavi({ d }: { d: Im }) {
  const tekushta = d.aktivna ? obyava(d.aktivna) : d.prateni.length ? obyava(d.prateni[d.prateni.length - 1]) : null;
  const minali = d.aktivna ? d.etap : tekushta ? ETAPI.length : 0;
  const vseGotovi = d.gotovi.length === NOVI.length;
  const zaOdobrenie = d.gotovi.filter((id) => !d.odobreni.includes(id));

  /* На телефона: след пращането отиваме при страницата, която се прави, за да се вижда цялата. */
  const kam = (id: string) =>
    window.setTimeout(() => {
      if (window.matchMedia("(max-width: 899px)").matches)
        document.getElementById(id)?.scrollIntoView({ behavior: d.malkoDvizhenie ? "auto" : "smooth", block: "start" });
    }, 80);

  return (
    <div className={e.obyavi}>
      <section className={e.izvor} aria-labelledby="izvor-z">
        <h3 id="izvor-z" className={e.malZ}>
          Пращате обява <small>3 примерни обяви от профила в imot.bg</small>
        </h3>
        <div className={e.izbor}>
          {NOVI.map((o) => {
            const pratena = d.prateni.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                className={`${e.izborBtn} ${pratena ? e.izborPraten : ""} ${!pratena && !d.prateni.length ? e.svetva : ""}`}
                onClick={() => {
                  d.prati(o.id);
                  kam("im-rabota");
                }}
                disabled={pratena || Boolean(d.aktivna)}
                aria-label={pratena ? `${o.zaglavie}: пратена` : `Пратете обявата „${o.zaglavie}“`}
              >
                <Snimka o={o} mal />
                <span className={e.izborIme}>{o.zaglavie}</span>
                <span className={e.izborDeistvie}>{pratena ? (d.gotovi.includes(o.id) ? "✓ готова" : "прави се…") : "Пратете ➤"}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className={e.kontroli}>
        {d.aktivna ? (
          <button type="button" className={e.btnMal} onClick={() => d.setPauza(!d.pauza)}>
            {d.pauza ? "▶ Продължете" : "⏸ Пауза"}
          </button>
        ) : null}
        {!vseGotovi ? (
          <button
            type="button"
            className={e.btnMal}
            onClick={() => {
              d.pokajiKrayaObyavi();
              kam("im-odobri");
            }}
          >
            Покажете края
          </button>
        ) : null}
        <span className={e.broyach}>
          Готови: {d.gotovi.length} от {NOVI.length}
        </span>
      </div>

      <div id="im-rabota" className={e.rabota} aria-live="polite">
        {tekushta ? (
          <>
            <div className={e.stranica} key={tekushta.id}>
              <p className={e.adres}>
                {minali >= 3 ? `${FIRMA.sait}/${PUT[tekushta.id] ?? tekushta.id}` : "страницата се прави…"}
              </p>
              <Snimka o={tekushta} korica={minali >= 1} />
              {minali >= 2 ? (
                <div className={`${e.stranicaTekst} ${e.svetne}`}>
                  <b>{tekushta.zaglavie}</b>
                  <ul className={e.plyusove}>
                    {tekushta.plyusove.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <span className={e.aiEt}>🤖 текст с AI, одобрен от Вас</span>
                </div>
              ) : null}
            </div>
            <div className={e.etapi}>
              <ol className={e.etapiSpisak}>
                {ETAPI.map((ime, i) => {
                  const sost = i < minali ? "gotov" : i === minali && d.aktivna ? "sega" : "posle";
                  return (
                    <li key={ime} className={`${e.etap} ${sost === "gotov" ? e.etapGotov : ""} ${sost === "sega" ? e.etapSega : ""}`}>
                      <span className={e.etapZnak} aria-hidden="true">
                        {sost === "gotov" ? "✓" : i + 1}
                      </span>
                      {ime}
                    </li>
                  );
                })}
              </ol>
              {minali >= 4 ? (
                <div className={`${e.post} ${e.svetne}`}>
                  <p className={e.postGlava}>
                    <span className={e.fb}>f</span> {FIRMA.ime} · Facebook и Instagram
                  </p>
                  <p>{tekushta.post}</p>
                  <span className={e.aiEt}>🤖 текст с AI</span>
                </div>
              ) : null}
              {minali >= 5 ? <p className={`${e.vGrupi} ${e.svetne}`}>✓ В 3 групи за имоти в Русе, от Вашия профил</p> : null}
            </div>
          </>
        ) : (
          <p className={e.prazno}>Изберете обява отгоре. След няколко секунди е своя страница в сайта и пост във Facebook.</p>
        )}
      </div>

      {d.gotovi.length ? (
        <section className={e.gotoviObyavi} id="im-odobri" aria-labelledby="gotovi-z">
          <h3 id="gotovi-z" className={e.malZ}>
            Готови за одобрение <small>Вие решавате кога излизат</small>
          </h3>
          <div className={e.kartiRed}>
            {d.gotovi.map((id) => (
              <ObyavaKarta key={id} o={obyava(id)} nova />
            ))}
          </div>
          {zaOdobrenie.length ? (
            <button type="button" className={`${e.btnOdobri} ${e.svetva}`} onClick={d.odobri}>
              ✓ Одобрете и пуснете
              <small>
                {zaOdobrenie.length} {zaOdobrenie.length === 1 ? "обява" : "обяви"}: сайтът, Facebook, Instagram, групите
              </small>
            </button>
          ) : (
            <div className={e.gotovoBlok}>
              <b>Пуснати ✓</b>
              <span>
                {d.odobreni.length} {d.odobreni.length === 1 ? "нова обява е" : "нови обяви са"} в сайта и във Facebook. Вижте ги в „Сайтът“.
              </span>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
