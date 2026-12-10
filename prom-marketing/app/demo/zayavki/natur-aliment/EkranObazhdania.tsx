"use client";

import {
  ART,
  chasNaDena,
  faza,
  hhmm,
  kg,
  mmss,
  napredak,
  redoveDuma,
  sabitiaOtObazhdane,
  type Faza,
  type Slot,
} from "./danni";
import { Lenta } from "./Lenta";
import {
  Balon,
  FirmaChip,
  PLAY,
  skroliDo,
  Valna,
  VidChip,
  ZelenaTochka,
} from "./obshti";
import { Pleyar } from "./Pleyar";
import type { Sistema } from "./tipove";
import st from "./zayavki.module.css";

/** Екран 2: таблото на живо. Обажданията вървят едно след друго, броячите и лентата се пълнят. */
export function EkranObazhdania({ s }: { s: Sistema }) {
  const { slotove, ms } = s;
  const gotovi = slotove.filter((x) => ms >= x.krai);
  const vsichkiGotovi = slotove.length > 0 && gotovi.length === slotove.length;
  const sega = slotove.find((x) => ms >= x.start && ms < x.krai);

  const zayavki = gotovi.filter((x) => x.k.sc.redove.length > 0);
  const redoveN = zayavki.reduce((a, x) => a + x.k.sc.redove.length, 0);
  const kgN = zayavki.reduce(
    (a, x) => a + x.k.sc.redove.reduce((b, r) => b + r.kg, 0),
    0,
  );

  const sabitia = [
    ...gotovi.flatMap(sabitiaOtObazhdane),
    ...(vsichkiGotovi ? s.choveshki : []),
  ];

  // Картата: избраното обаждане; ако няма избрано, следва това, което върви сега, или последното готово.
  const pokazano =
    (s.izbrano ? slotove.find((x) => x.k.id === s.izbrano) : undefined) ??
    sega ??
    gotovi[gotovi.length - 1] ??
    null;

  const izberi = (id: string) => {
    s.izberi(id);
    if (window.matchMedia("(max-width: 899px)").matches)
      skroliDo("karta-obazhdane", !s.namaleno, "start");
  };

  let glavenBtn: { tekst: string; na: () => void };
  if (vsichkiGotovi)
    glavenBtn = { tekst: "↺ Пусни сутринта пак", na: s.pusniPak };
  else if (s.teche) glavenBtn = { tekst: "Пауза", na: s.pauza };
  else if (ms > 0)
    glavenBtn = { tekst: `${PLAY} Продължи`, na: s.pusniSutrinta };
  else glavenBtn = { tekst: `${PLAY} Пусни сутринта`, na: s.pusniSutrinta };

  return (
    <div className={st.ekranTyalo}>
      <p className={st.ekranUvod}>
        Сутринта агентът звъни на клиентите от списъка, един след друг. Натисни
        обаждане, за да видиш разговора.
      </p>

      {slotove.length === 0 ? (
        <p className={st.praznoEkran}>
          Няма клиенти за обаждане. Сложи поне един на „📞 Агентът“ в{" "}
          <button
            type="button"
            className={st.vrazka}
            onClick={() => s.idi("spisak")}
          >
            Списък за утре
          </button>
          .
        </p>
      ) : (
        <>
          <div className={st.tablo}>
            <div className={st.taboloGlava}>
              <p className={st.taboloChas}>
                {s.teche ? (
                  <ZelenaTochka />
                ) : (
                  <span className={st.sivaTochka} aria-hidden="true" />
                )}
                <span>
                  Вторник, <b>{hhmm(chasNaDena(slotove, ms))}</b>
                </span>
              </p>
              {s.namaleno ? (
                <p className={st.taboloBelezhka}>
                  Движението е изключено в настройките ти, затова сутринта е
                  показана завършена.
                </p>
              ) : (
                <div className={st.taboloButoni}>
                  <button
                    type="button"
                    className={`${st.btn} ${st.btnGlaven} ${st.btnTablo}`}
                    onClick={glavenBtn.na}
                  >
                    {glavenBtn.tekst}
                  </button>
                  {!vsichkiGotovi ? (
                    <button
                      type="button"
                      className={`${st.btn} ${st.btnTabloTih}`}
                      onClick={s.napravoKraya}
                    >
                      Покажи края
                    </button>
                  ) : null}
                </div>
              )}
            </div>
            <dl className={st.broyachi} aria-live="polite">
              <div>
                <dt>обаждания</dt>
                <dd>
                  {gotovi.length}
                  <span className={st.broyachOt}> от {slotove.length}</span>
                </dd>
              </div>
              <div data-akcent="1">
                <dt>взети заявки</dt>
                <dd key={`z${zayavki.length}`}>{zayavki.length}</dd>
              </div>
              <div>
                <dt>реда</dt>
                <dd key={`r${redoveN}`}>{redoveN}</dd>
              </div>
              <div>
                <dt>кг</dt>
                <dd key={`k${kgN}`}>{kg(kgN)}</dd>
              </div>
            </dl>
          </div>

          <div className={st.taboloMrezha}>
            <div className={st.taboloLyavo}>
              <ol className={st.obazhdania} aria-label="Обажданията за деня">
                {slotove.map((x) => (
                  <RedObazhdane
                    key={x.k.id}
                    x={x}
                    f={faza(x, ms)}
                    sek={napredak(x, ms).sek}
                    izbrano={pokazano?.k.id === x.k.id}
                    na={() => izberi(x.k.id)}
                  />
                ))}
              </ol>
              <Lenta
                sabitia={sabitia}
                prazno="Тук се появява всичко, което свърши агентът. Пусни сутринта."
              />
            </div>
            <KartaObazhdane s={s} x={pokazano} />
          </div>
        </>
      )}
      <p className={st.dreben}>
        Симулация с примерни клиенти. Така изглежда екранът, докато агентът
        звъни.
      </p>
    </div>
  );
}

function Rezultat({ x }: { x: Slot }) {
  const n = x.k.sc.redove.length;
  switch (x.k.sc.ishod) {
    case "zayavka":
      return (
        <>
          ✅ Заявка, {n} {redoveDuma(n)}
        </>
      );
    case "malka":
      return (
        <>
          ⚠️ Заявка, {n} {redoveDuma(n)}, по-малка
        </>
      );
    case "ne_vdigna":
      return <>🔁 Не вдигна, пак в 09:15</>;
    case "po_kasno":
      return <>📅 Да звъннем в четвъртък</>;
  }
}

function RedObazhdane({
  x,
  f,
  sek,
  izbrano,
  na,
}: {
  x: Slot;
  f: Faza;
  sek: number;
  izbrano: boolean;
  na: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={st.obRed}
        data-faza={f}
        data-ishod={x.k.sc.ishod}
        aria-pressed={izbrano}
        onClick={na}
      >
        <span className={st.obChas}>{hhmm(x.denStart)}</span>
        <span className={st.obIme}>{x.k.ime}</span>
        <span className={st.obStatus}>
          {f === "chaka" ? "чака" : null}
          {f === "zvani" ? (
            <>
              <span className={st.zvaniIkona} aria-hidden="true">
                📞
              </span>
              звъни…
            </>
          ) : null}
          {f === "govori" ? (
            <>
              <Valna broi={3} />
              говори {mmss(sek)}
            </>
          ) : null}
          {f === "gotovo" ? <Rezultat x={x} /> : null}
        </span>
      </button>
    </li>
  );
}

function KartaObazhdane({ s, x }: { s: Sistema; x: Slot | null }) {
  if (!x) {
    return (
      <aside
        id="karta-obazhdane"
        className={st.kartaOb}
        aria-label="Картата на обаждането"
      >
        <p className={st.kartaObPrazno}>
          Тук излиза картата на всяко обаждане: какво поръча клиентът, какво
          подсети агентът и какво остава за търговеца.
        </p>
      </aside>
    );
  }
  const f = faza(x, s.ms);
  const { k } = x;
  const { f: dial, sek } = napredak(x, s.ms);
  const gotovo = f === "gotovo";
  const zhivi = Math.ceil(dial * k.sc.prepis.length);

  return (
    <aside
      id="karta-obazhdane"
      className={st.kartaOb}
      aria-labelledby="karta-ob-z"
      data-faza={f}
    >
      <header className={st.kartaObGlava}>
        <h4 id="karta-ob-z">{k.ime}</h4>
        <p>
          Обаждане {x.nomer} от {s.slotove.length}, {hhmm(x.denStart)}
        </p>
      </header>

      {f === "chaka" ? (
        <p className={st.kartaObPrazno}>
          Още не е дошъл редът на това обаждане.
        </p>
      ) : null}
      {f === "zvani" ? (
        <p className={st.kartaObZhivo}>
          <span className={st.zvaniIkona} aria-hidden="true">
            📞
          </span>
          Звъни…
        </p>
      ) : null}
      {f === "govori" ? (
        <>
          <p className={st.kartaObZhivo}>
            <ZelenaTochka />В разговор, {mmss(sek)}
          </p>
          <div className={st.prepis}>
            {k.sc.prepis.slice(0, zhivi).map((r, i) => (
              <Balon key={i} koi={r.koi} tekst={r.tekst} />
            ))}
          </div>
        </>
      ) : null}

      {gotovo ? (
        <>
          <dl className={st.kartaObPoleta}>
            <div>
              <dt>Резултат</dt>
              <dd className={st.kartaObRezultat} data-ishod={k.sc.ishod}>
                <Rezultat x={x} />
              </dd>
            </div>
            {k.sc.redove.length > 0 ? (
              <div>
                <dt>Какво поръча</dt>
                <dd>
                  <ul className={st.porachka}>
                    {k.sc.redove.map((r) => (
                      <li key={r.art}>
                        <span>
                          <b>{ART[r.art].ime}</b>{" "}
                          <span className={st.kg}>{r.kg} кг</span>
                        </span>
                        <span className={st.chipove}>
                          <VidChip v={ART[r.art].vid} />
                          <FirmaChip f={ART[r.art].firma} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ) : null}
            {k.sc.podseteno ? (
              <div>
                <dt>Подсетено</dt>
                <dd>🔔 {k.sc.podseteno}</dd>
              </div>
            ) : null}
            {k.sc.promo ? (
              <div>
                <dt>Промоция</dt>
                <dd>🏷 {k.sc.promo}</dd>
              </div>
            ) : null}
            {k.sc.zadacha ? (
              <div>
                <dt>Задача за търговеца</dt>
                <dd className={st.kartaObZadacha}>🚗 {k.sc.zadacha}</dd>
              </div>
            ) : null}
            {k.sc.sledva ? (
              <div>
                <dt>Следва</dt>
                <dd>{k.sc.sledva}</dd>
              </div>
            ) : null}
            <div>
              <dt>
                {k.sc.ishod === "ne_vdigna" ? "Звънене" : "Продължителност"}
              </dt>
              <dd>{mmss(k.sc.sek)}</dd>
            </div>
          </dl>

          <div className={st.kartaObPrepis}>
            <h5 className={st.kartaObPodZ}>Препис</h5>
            {k.sc.zapis ? (
              <Pleyar razgovor={s.razgovor} namaleno={s.namaleno} />
            ) : k.sc.prepis.length === 0 ? (
              <p className={st.dreben}>Няма разговор. Клиентът не вдигна.</p>
            ) : (
              <>
                <div className={st.prepis}>
                  {k.sc.prepis.map((r, i) => (
                    <Balon key={i} koi={r.koi} tekst={r.tekst} />
                  ))}
                </div>
                <p className={st.dreben}>
                  Запис има за първото обаждане. Останалите са показани като
                  текст.
                </p>
              </>
            )}
          </div>
          <p className={st.zapisanoOt}>записано от AI агента</p>
        </>
      ) : null}
    </aside>
  );
}
