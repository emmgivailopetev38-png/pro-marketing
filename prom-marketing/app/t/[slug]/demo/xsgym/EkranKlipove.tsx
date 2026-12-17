"use client";

import { ETAPI, KLIPOVE, klip } from "./danni";
import { KlipKadar } from "./obshti";
import { kalendar } from "./smetki";
import type { Xs } from "./useXs";
import e from "./ekrani.module.css";

/* Уау-то: клипът от залата става готов рийл пред очите Ви и пада в календара на седмицата.
   По 3 s на етап, без цикъл; „Покажете края“ и ⏸ от първата секунда. */

const STATUS_TEKST = { chaka: "чака клип", gotvi: "готви се…", gotov: "готов за одобрение", odobren: "одобрен ✓" } as const;

export function EkranKlipove({ d }: { d: Xs }) {
  const tekusht = d.aktiven ? klip(d.aktiven) : d.prateni.length ? klip(d.prateni[d.prateni.length - 1]) : null;
  const minali = d.aktiven ? d.etap : tekusht ? ETAPI.length : 0;
  const vseGotovi = d.gotovi.length === KLIPOVE.length;
  const dni = kalendar(d.prateni, d.gotovi, d.odobreno);

  /* Краят: всички клипове са готови; на телефона отиваме направо при календара и бутона за одобрение. */
  const pokajiKraya = () => {
    d.pokajiKrayaKlipove();
    window.setTimeout(() => {
      if (window.matchMedia("(max-width: 899px)").matches)
        document.getElementById("xs-kalendar")?.scrollIntoView({ behavior: d.malkoDvizhenie ? "auto" : "smooth", block: "start" });
    }, 60);
  };

  return (
    <div className={e.klipove}>
      <section className={e.viber} aria-labelledby="viber-z">
        <h3 id="viber-z" className={e.viberZ}>
          Пращате във Viber <small>3 примерни клипа от залата</small>
        </h3>
        <div className={e.klipIzbor}>
          {KLIPOVE.map((k) => {
            const praten = d.prateni.includes(k.id);
            return (
              <button
                key={k.id}
                type="button"
                className={`${e.klipBtn} ${praten ? e.klipPraten : ""}`}
                onClick={() => d.prati(k.id)}
                disabled={praten || Boolean(d.aktiven)}
                aria-label={praten ? `${k.ime}: пратен` : `Пратете клипа „${k.ime}“`}
              >
                <KlipKadar k={k} mal gotovi={d.gotovi.includes(k.id) ? 2 : 0} />
                <span className={e.klipIme}>{k.ime}</span>
                <span className={e.klipDeistvie}>{praten ? (d.gotovi.includes(k.id) ? "✓ готов" : "пратен") : "Пратете ➤"}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className={e.kontroli}>
        {d.aktiven ? (
          <button type="button" className={e.btnMal} onClick={() => d.setPauza(!d.pauza)}>
            {d.pauza ? "▶ Продължете" : "⏸ Пауза"}
          </button>
        ) : null}
        {!vseGotovi ? (
          <button type="button" className={e.btnMal} onClick={pokajiKraya}>
            Покажете края
          </button>
        ) : null}
        <span className={e.broyach}>
          Готови: {d.gotovi.length} от {KLIPOVE.length}
        </span>
      </div>

      <div className={e.rabota} aria-live="polite">
        {tekusht ? (
          <>
            <KlipKadar key={tekusht.id} k={tekusht} gotovi={minali} />
            <div className={e.etapi}>
              <ol className={e.etapiSpisak}>
                {ETAPI.map((ime, i) => {
                  const sost = i < minali ? "gotov" : i === minali && d.aktiven ? "sega" : "posle";
                  return (
                    <li key={ime} className={`${e.etap} ${sost === "gotov" ? e.etapGotov : sost === "sega" ? e.etapSega : ""}`}>
                      <span className={e.etapZnak} aria-hidden="true">
                        {sost === "gotov" ? "✓" : sost === "sega" ? "" : i + 1}
                      </span>
                      {ime}
                      {sost === "sega" ? <span className={e.srMsg}> (сега)</span> : null}
                    </li>
                  );
                })}
              </ol>
              {minali >= 3 ? (
                <div className={e.postTekst}>
                  <p className={e.postGlava}>
                    Текст под поста <span className={e.aiEt}>🤖 текст с AI</span>
                  </p>
                  <p>{tekusht.tekst}</p>
                  <p className={e.heshtagove}>{tekusht.heshtagove}</p>
                </div>
              ) : null}
              {minali >= 4 ? (
                <p className={e.vKalendara}>
                  ✓ В календара: {kalendar([tekusht.id], [tekusht.id], false)[tekusht.den].ime}, {tekusht.chas} · Facebook + Instagram
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <p className={e.prazno}>Натиснете „Пратете ➤“ под някой клип. След 12 секунди той е готов пост.</p>
        )}
      </div>

      <section id="xs-kalendar" className={e.kalendar} aria-labelledby="kal-z">
        <h3 id="kal-z" className={e.kalZ}>
          Седмицата 04–10.01 <small>Facebook + Instagram</small>
        </h3>
        <ul className={e.dni}>
          {dni.map((x) => (
            <li key={x.den} className={`${e.denRed} ${x.klip ? e.denSPost : ""}`}>
              <span className={e.denIme}>{x.ime}</span>
              {x.klip && x.status ? (
                <span className={e.denPost}>
                  <span className={e.denKlip}>
                    {x.klip.chas} · {x.status === "chaka" ? x.klip.ime : x.klip.korica}
                  </span>
                  <span className={`${e.st} ${e[`st_${x.status}`]}`}>{STATUS_TEKST[x.status]}</span>
                </span>
              ) : (
                <span className={e.denPrazen}>без пост</span>
              )}
            </li>
          ))}
        </ul>
        {d.odobreno ? (
          <div className={e.gotovoSedmica}>
            <b>Готово за седмицата ✓</b>
            <span>
              {d.gotovi.length} {d.gotovi.length === 1 ? "рийл излиза" : "рийла излизат"} по график. Всеки пост можете да спрете до часа му.
            </span>
          </div>
        ) : (
          <button type="button" className={`${e.btnOdobri} ${vseGotovi ? e.svetva : ""}`} onClick={d.odobri} disabled={!d.gotovi.length || Boolean(d.aktiven)}>
            ✓ Одобрете седмицата
            <small>{d.gotovi.length === 1 ? "1 готов рийл" : d.gotovi.length ? `${d.gotovi.length} готови рийла` : "първо пратете клип"}</small>
          </button>
        )}
      </section>
    </div>
  );
}
