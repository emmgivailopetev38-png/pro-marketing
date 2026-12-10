"use client";

import { useState } from "react";
import {
  ART,
  KLIENT,
  KLIENTI,
  kg,
  listProizvodstvo,
  razberi,
  redoveDuma,
  type FirmaN,
  type Red,
} from "./danni";
import { Lenta } from "./Lenta";
import { FirmaChip, VidChip } from "./obshti";
import type { Sistema } from "./tipove";
import st from "./zayavki.module.css";

const PRIMER = "кайма 15, свински врат 10, бутчета замразени 20";

/** Екран 3: офисът. Общата таблица за двете фирми, телефонът на търговеца и листът за производството. */
export function EkranZayavki({ s }: { s: Sistema }) {
  const [filtar, setFiltar] = useState<0 | FirmaN>(0);

  const vidimi = s.redove.filter(
    (r) => filtar === 0 || ART[r.art].firma === filtar,
  );
  const kgVidimi = vidimi.reduce((a, r) => a + r.kg, 0);
  const zaPotvarzhdane = vidimi.filter((r) => !s.potvardeni.includes(r.id));
  const list = listProizvodstvo(s.redove);

  const FILTRI: { f: 0 | FirmaN; ime: string }[] = [
    { f: 0, ime: "Двете фирми" },
    { f: 1, ime: "Фирма 1" },
    { f: 2, ime: "Фирма 2" },
  ];

  return (
    <div className={st.ekranTyalo}>
      <p className={st.ekranUvod}>
        Заявките от агента и от търговците са на едно място. Системата знае кой
        артикул от коя фирма е и ги разделя сама. Офисът само ги потвърждава.
      </p>

      <div className={st.karta}>
        <div className={st.tablicaGlava}>
          <h4 id="tablica-z" className={st.tablicaZ}>
            Заявки за утре
          </h4>
          <div
            className={st.filtri}
            role="group"
            aria-label="Покажи заявките на"
          >
            {FILTRI.map((x) => (
              <button
                key={x.f}
                type="button"
                aria-pressed={filtar === x.f}
                onClick={() => setFiltar(x.f)}
              >
                {x.ime}
              </button>
            ))}
          </div>
        </div>

        {s.redove.length === 0 ? (
          <p className={st.praznoEkran}>
            Още няма заявки. Пусни сутринта в „Обаждания“ или изпрати заявка от
            телефона на търговеца.
          </p>
        ) : (
          // Широката таблица се скролва в собствената си рамка, страницата не прелива.
          <div
            className={st.tablicaSkrol}
            tabIndex={0}
            role="region"
            aria-labelledby="tablica-z"
          >
            <table className={st.tablica}>
              <thead>
                <tr>
                  <th scope="col">Клиент</th>
                  <th scope="col">Артикул</th>
                  <th scope="col" className={st.kgKol}>
                    Кг
                  </th>
                  <th scope="col">Охл./замр.</th>
                  <th scope="col">Фирма</th>
                  <th scope="col">Откъде</th>
                  <th scope="col">Статус</th>
                </tr>
              </thead>
              <tbody>
                {vidimi.map((r, i) => {
                  const ok = s.potvardeni.includes(r.id);
                  const parvi =
                    i === 0 || vidimi[i - 1].klientId !== r.klientId;
                  return (
                    <tr
                      key={r.id}
                      data-nov={r.ot === "targovec" ? "1" : undefined}
                      data-parvi={parvi ? "1" : undefined}
                    >
                      <td data-l="Клиент">{KLIENT[r.klientId].ime}</td>
                      <td data-l="Артикул">
                        <b>{ART[r.art].ime}</b>
                      </td>
                      <td className={st.kgKol} data-l="Кг">
                        {kg(r.kg)}
                      </td>
                      <td data-l="Охл./замр.">
                        <VidChip v={r.vid} />
                      </td>
                      <td data-l="Фирма">
                        <FirmaChip f={ART[r.art].firma} />
                      </td>
                      <td className={st.otkade} data-l="Откъде">
                        {r.ot === "agent" ? "📞 агентът" : "🚗 търговец"}
                      </td>
                      <td data-l="Статус">
                        <span
                          key={ok ? "ok" : "nov"}
                          className={st.hape}
                          data-ok={ok ? "1" : undefined}
                        >
                          {ok ? "потвърдена" : "нова"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={st.tablicaDolu}>
          <p className={st.sbor} aria-live="polite">
            {vidimi.length} {redoveDuma(vidimi.length)}, {kg(kgVidimi)} кг
          </p>
          <button
            type="button"
            className={`${st.btn} ${st.btnGlaven} ${st.btnMalak}`}
            disabled={zaPotvarzhdane.length === 0}
            onClick={() => s.potvardi(zaPotvarzhdane.map((r) => r.id))}
          >
            {zaPotvarzhdane.length === 0 && vidimi.length > 0
              ? "Всички са потвърдени"
              : `Потвърди всички (${zaPotvarzhdane.length})`}
          </button>
        </div>
      </div>

      <div className={st.ofisMrezha}>
        <TelefonTargovec s={s} />
        <ListProizvodstvo list={list} />
      </div>

      <Lenta
        sabitia={[...s.sabitiaAgent, ...s.choveshki]}
        prazno="Още нищо не е станало."
        kratka={4}
      />
      <p className={st.dreben}>
        Как редовете влизат в програмата ви зависи от нея. Гледаме го заедно още
        в началото.
      </p>
    </div>
  );
}

/* ───────── телефонът на търговеца: истинско поле, разбор на живо ───────── */

function TelefonTargovec({ s }: { s: Sistema }) {
  const naTargovec = KLIENTI.filter((k) => !s.agent[k.id]);
  const [izbranKlient, setIzbranKlient] = useState<string>("");
  const [tekst, setTekst] = useState(PRIMER);
  const [prateno, setPrateno] = useState<string | null>(null);

  const klientId = naTargovec.some((k) => k.id === izbranKlient)
    ? izbranKlient
    : (naTargovec[0]?.id ?? "");
  const razb = razberi(tekst);
  const dobri = razb.flatMap((r) => (r.tip === "red" ? [r] : []));
  const poFirmi: Record<FirmaN, typeof dobri> = {
    1: dobri.filter((r) => r.art.firma === 1),
    2: dobri.filter((r) => r.art.firma === 2),
  };
  const loshi = razb.filter((r) => r.tip !== "red");

  const izprati = () => {
    if (!klientId || dobri.length === 0) return;
    const redove: Red[] = dobri.map((r, i) => ({
      id: `${klientId}-t${i}`,
      klientId,
      art: r.art.id,
      kg: r.kg,
      vid: r.vid,
      ot: "targovec",
    }));
    s.izpratiTargovec(klientId, redove);
    setPrateno(
      `Изпратена: ${KLIENT[klientId].ime}, ${redove.length} ${redoveDuma(redove.length)}. Виж я в таблицата горе.`,
    );
  };

  return (
    <div className={st.malakTel}>
      <p className={st.malakTelGlava}>Телефонът на търговеца</p>
      {naTargovec.length === 0 ? (
        <p className={st.telPrazno}>
          Всички клиенти са на агента. Върни някого на „🚗 Търговец“ в „Списък
          за утре“, за да пишеш заявка.
        </p>
      ) : (
        <>
          <label className={st.telPole}>
            <span>Клиент</span>
            <select
              value={klientId}
              onChange={(e) => {
                setIzbranKlient(e.target.value);
                setPrateno(null);
              }}
            >
              {naTargovec.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.ime}
                </option>
              ))}
            </select>
          </label>
          <label className={st.telPole}>
            <span>Заявка</span>
            <textarea
              value={tekst}
              rows={3}
              onChange={(e) => {
                setTekst(e.target.value);
                setPrateno(null);
              }}
            />
          </label>
          <p className={st.telPodskazka}>
            Пробвай: напиши или издиктувай с микрофона на клавиатурата.
          </p>

          <div className={st.razpoznato} aria-live="polite">
            {dobri.length === 0 && loshi.length === 0 ? (
              <p className={st.telPodskazka}>
                Напиши артикул и килограми, например „кайма 15“.
              </p>
            ) : null}
            {([1, 2] as FirmaN[]).map((f) =>
              poFirmi[f].length > 0 ? (
                <div key={f} className={st.razpFirma}>
                  <FirmaChip f={f} />
                  <ul>
                    {poFirmi[f].map((r, i) => (
                      <li key={i}>
                        {r.art.ime} <b>{kg(r.kg)} кг</b>
                        {r.vid === "zamr" ? " ❄" : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            {loshi.map((r, i) => (
              <p key={i} className={st.nepoznat}>
                {r.tip === "bez_kg"
                  ? `Няма килограми за „${r.izvor}“. Добави число.`
                  : `Не го познах: „${r.izvor}“. Ще питам офиса.`}
              </p>
            ))}
          </div>

          <button
            type="button"
            className={`${st.btn} ${st.btnGlaven}`}
            onClick={izprati}
            disabled={dobri.length === 0}
          >
            Изпрати заявката
          </button>
          <p className={st.telStatus} role="status">
            {prateno ?? ""}
          </p>
        </>
      )}
    </div>
  );
}

/* ───────── листът за производството: като за печат ───────── */

function ListProizvodstvo({
  list,
}: {
  list: ReturnType<typeof listProizvodstvo>;
}) {
  return (
    <section className={st.list} aria-labelledby="list-z">
      <header className={st.listGlava}>
        <h4 id="list-z">За производството утре</h4>
        <p>Сряда, сбор от всички заявки</p>
      </header>
      {([1, 2] as FirmaN[]).map((f) => {
        const redove = list[f];
        const obshto = redove.reduce((a, r) => a + r.kg, 0);
        return (
          <div key={f} className={st.listFirma}>
            <h5>Фирма {f}</h5>
            {redove.length === 0 ? (
              <p className={st.dreben}>Няма заявки за тази фирма.</p>
            ) : (
              <table className={st.listTablica}>
                <thead>
                  <tr>
                    <th scope="col">Артикул</th>
                    <th scope="col">Охл./замр.</th>
                    <th scope="col" className={st.kgKol}>
                      Общо кг
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {redove.map((r) => (
                    <tr key={`${r.art.id}-${r.vid}`}>
                      <td>{r.art.ime}</td>
                      <td>{r.vid === "zamr" ? "❄ замразено" : "охладено"}</td>
                      <td className={st.kgKol}>{kg(r.kg)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" colSpan={2}>
                      Общо за фирма {f}
                    </th>
                    <td className={st.kgKol}>{kg(obshto)}</td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        );
      })}
      <p className={st.listDolu}>
        Това е листът, който днес някой събира на ръка.
      </p>
    </section>
  );
}
