"use client";

import { KLIENT, evro, obshto, redoveOferta, usluga } from "./danni";
import { ETAPI_OFERTA, STATUSI, type Bs } from "./useBulstroy";
import e from "./ekrani.module.css";

/* Уау-то: запитването става оферта по Вашите цени пред очите Ви, ред по ред.
   По 2,3 s на етап, без цикъл; „Покажете края“ и ⏸ от първата секунда. После одобрение и статусите. */

export function EkranOferti({ d }: { d: Bs }) {
  const u = usluga(d.uslugaId);
  const r = redoveOferta(d.uslugaId, d.plosht);
  const minali = d.etap;
  const vidimiRedove = minali >= 2 ? r.length : minali >= 1 ? Math.max(1, r.length - 2) : 0;
  const sega = Math.min(minali, ETAPI_OFERTA.length - 1);

  return (
    <div className={e.oferti}>
      <div className={e.kontroli}>
        <p className={e.etapRed} aria-live="polite">
          {d.gotova ? (
            <b>Офертата е готова ✓</b>
          ) : (
            <>
              <span className={e.vartene} aria-hidden="true" /> Етап {sega + 1} от {ETAPI_OFERTA.length}: <b>{ETAPI_OFERTA[sega]}</b>
            </>
          )}
        </p>
        {d.pravi ? (
          <button type="button" className={e.btnMal} onClick={() => d.setPauza(!d.pauza)}>
            {d.pauza ? "▶ Продължете" : "⏸ Пауза"}
          </button>
        ) : null}
        {!d.gotova ? (
          <button type="button" className={e.btnMal} onClick={d.pokajiKrayaOferta}>
            Покажете края
          </button>
        ) : null}
      </div>

      <article className={e.dokument} aria-label="Офертата за Стефан">
        <header className={e.dokGlava}>
          <span>
            <b>Оферта · {u.ime}</b>
            <small>
              за {KLIENT.ime}, {KLIENT.kvartal} · {KLIENT.kashta} · {d.plosht} кв.м
            </small>
          </span>
          <span className={e.dokNomer}>№ 014</span>
        </header>

        {vidimiRedove ? (
          <table className={e.tablica}>
            <thead>
              <tr>
                <th scope="col">Какво</th>
                <th scope="col">Колко</th>
                <th scope="col">Сума</th>
              </tr>
            </thead>
            <tbody>
              {r.slice(0, vidimiRedove).map((x) => (
                <tr key={x.ime} className={`${e.svetne} ${x.ime.includes("комин") ? e.redKomin : ""}`}>
                  <td>{x.ime}</td>
                  <td>
                    {x.kolichestvo} {x.edinica}
                  </td>
                  <td>{evro(x.suma)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={e.prazno}>Смята се по Вашия ценоразпис…</p>
        )}

        {minali >= 2 && d.uslugaId !== "ploask" ? (
          <p className={`${e.hvanato} ${e.svetne}`}>
            <b>⚠ Хванато по снимката:</b> покривът има 2 комина, а Стефан не ги е писал. Добавих обшивката и Ви я отбелязах за огледа.
          </p>
        ) : null}

        {minali >= 3 ? (
          <div className={`${e.dokTekst} ${e.svetne}`}>
            <p>
              Здравейте, Стефан! Благодарим за запитването. Ето офертата за {u.ime.toLowerCase()} на Вашата къща. Точната цена потвърждаваме на огледа, а работата е с гаранция {d.garancia} години.
            </p>
            <span className={e.aiEt}>🤖 текст с AI, одобрява се от Вас</span>
          </div>
        ) : null}

        {minali >= 2 ? (
          <p className={`${e.dokObshto} ${e.svetne}`}>
            Общо: <b>{evro(obshto(r))}</b> <small>примерно, по примерни цени</small>
          </p>
        ) : null}
      </article>

      <div className={e.nastroika}>
        <p className={e.malZ}>
          Вашата настройка <small>гаранцията в офертите и в сайта</small>
        </p>
        <div className={e.chipove}>
          {([5, 10] as const).map((g) => (
            <button key={g} type="button" className={`${e.chipBtn} ${d.garancia === g ? e.chipAkt : ""}`} aria-pressed={d.garancia === g} onClick={() => d.setGarancia(g)}>
              {g} години
            </button>
          ))}
        </div>
      </div>

      {d.gotova && !d.odobrena ? (
        <button type="button" className={`${e.btnOdobri} ${e.svetva}`} onClick={d.odobri}>
          ✓ Одобрете и пратете на Стефан
          <small>по SMS и имейл, с линк към офертата</small>
        </button>
      ) : null}

      {d.odobrena ? (
        <ol className={e.statusi} aria-live="polite">
          {STATUSI.map((s, i) => (
            <li key={s} className={i < d.statusi ? `${e.statusGotov} ${e.svetne}` : e.statusChaka}>
              <span aria-hidden="true">{i < d.statusi ? "✓" : "…"}</span> {s}
            </li>
          ))}
          {d.prieta ? (
            <li className={`${e.gotovoBlok} ${e.svetne}`}>
              <b>Влезе в Поръчките ✓</b>
              <span>Стефан е в списъка с оглед и начало. Вижте го в „Поръчките“.</span>
            </li>
          ) : null}
        </ol>
      ) : null}
    </div>
  );
}
