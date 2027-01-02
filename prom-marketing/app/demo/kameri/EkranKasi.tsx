"use client";

import { useState } from "react";
import { OBEKTI, type Zapis } from "./danni";
import { Kadar } from "./Kadar";
import { broi, itog, pari, zaProverka, zapisiNa } from "./smetki";
import type { Den } from "./useKameri";
import st from "./ekrani.module.css";
import k from "./kasi.module.css";

/* Стъпка 3: касовият апарат до кадъра, после затварянето на трите каси. */

const vidTekst = (z: Zapis) => (z.vid === "belejka" ? "Бележка" : z.vid === "storno" ? "Сторно" : "Чекмедже без бележка");

export function EkranKasi({ d }: { d: Den }) {
  const [izbran, setIzbran] = useState<string | null>("m4");
  const [oId, setOId] = useState<string>("magazin");
  const o = OBEKTI.find((x) => x.id === oId) ?? OBEKTI[1];
  const it = itog(o);
  const zapisi = zapisiNa(o.id);
  const z = zapisi.find((x) => x.id === izbran) ?? zapisi[0];
  const kasa = o.kameri.find((x) => x.vid === "kasa") ?? o.kameri[0];
  const pregledan = (x: Zapis) => Boolean(x.sabitie && d.pregledani.includes(x.sabitie));
  const obyasnenie = z.vid === "belejka" ? "Бележката и кадърът съвпадат." : z.vid === "storno" ? "Бележката е сторнирана. Клиентът от 16:42 вече го няма." : "Чекмеджето е отворено, а бележка няма.";

  return (
    <div className={k.kasi}>
      <div className={st.tabove} role="group" aria-label="Обект">
        {OBEKTI.map((x) => (
          <button
            key={x.id}
            type="button"
            className={`${st.tab} ${x.id === o.id ? st.tabAkt : ""}`}
            aria-pressed={x.id === o.id}
            onClick={() => {
              setOId(x.id);
              setIzbran(zapisiNa(x.id).find(zaProverka)?.id ?? null);
            }}
          >
            {x.kratko}
          </button>
        ))}
      </div>
      <dl className={k.troika}>
        <div>
          <dt>Оборот</dt>
          <dd>{pari(it.oborot)}</dd>
        </div>
        <div>
          <dt>Бележки</dt>
          <dd>{broi(it.belejki)}</dd>
        </div>
        <div>
          <dt>Средна бележка</dt>
          <dd>{pari(Math.round(it.oborot / it.belejki))}</dd>
        </div>
      </dl>

      <div className={k.sverka}>
        <figure className={k.kadarKasa}>
          <Kadar
            opis={KADAR[z.vid === "chekmedje" ? "chekmedje" : z.chovek ? "klient" : "prazno"](kasa.id)}
            alt={`Рисуван кадър от касата в ${z.chas}: ${z.chovek ? "има клиент" : "няма клиент"}`}
          />
          <figcaption aria-live="polite">
            <b>{z.chas}</b> {obyasnenie}
            {z.sabitie ? (
              <button type="button" className={st.btnMal} onClick={() => z.sabitie && d.pregledai(z.sabitie)}>
                {pregledan(z) ? "Прегледано ✓ (върни)" : "✓ Прегледах го"}
              </button>
            ) : null}
          </figcaption>
        </figure>

        <div className={k.lenta}>
          <p className={k.lentaGlava}>
            Касов софтуер
            <small>
              {zapisi.length} от записите за деня
            </small>
          </p>
          <ul>
            {zapisi.map((x) => (
              <li key={x.id}>
                <button type="button" className={`${k.zapis} ${x.id === z.id ? k.zapisAkt : ""}`} aria-pressed={x.id === z.id} onClick={() => setIzbran(x.id)}>
                  <span className={k.zapisChas}>{x.chas}</span>
                  <span className={k.zapisVid}>
                    {vidTekst(x)}
                    <small>{x.chovek ? "има клиент" : "няма клиент"}</small>
                  </span>
                  <span className={k.zapisSuma}>
                    {x.suma === null ? "няма сума" : pari(x.suma)}
                    {zaProverka(x) ? (
                      <small className={pregledan(x) ? st.znakOk : st.znakProveri}>{pregledan(x) ? "прегледано ✓" : "за проверка"}</small>
                    ) : (
                      <small className={st.znakOk}>съвпада ✓</small>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h3 className={st.h3}>Затваряне на касите</h3>
      <Zatvaryane />
      <p className={st.dreben}>Очакваното е платеното в брой по бележките, без парите за ресто от сутринта. Преброеното го въвежда човек.</p>
    </div>
  );
}

/* Постоянни обекти: кадърът се прерисува само при смяна на записа. */
const pomni = (nov: (kamera: string) => Parameters<typeof Kadar>[0]["opis"]) => {
  const zapomneni = new Map<string, ReturnType<typeof nov>>();
  return (kamera: string) => {
    const ima = zapomneni.get(kamera) ?? nov(kamera);
    zapomneni.set(kamera, ima);
    return ima;
  };
};
const KADAR = {
  klient: pomni((kamera) => ({ kamera, opashka: 1 })),
  prazno: pomni((kamera) => ({ kamera, opashka: 0 })),
  chekmedje: pomni((kamera) => ({ kamera, opashka: 0, chekmedje: true })),
};

/** В таблицата знакът е в заглавието, за да се побере на телефон. */
const bezZnak = (centove: number) => pari(centove).slice(0, -2);

/** Очаквано, преброено и разлика за трите каси. Същата таблица е и в отчета. */
export function Zatvaryane() {
  return (
    <table className={k.zatvaryane}>
      <thead>
        <tr>
          <th scope="col">Каса, €</th>
          <th scope="col">Очаквано</th>
          <th scope="col">Преброено</th>
          <th scope="col">Разлика</th>
        </tr>
      </thead>
      <tbody>
        {OBEKTI.map((o) => {
          const i = itog(o);
          return (
            <tr key={o.id}>
              <th scope="row">{o.kratko}</th>
              <td>{bezZnak(i.ochakvano)}</td>
              <td>{bezZnak(i.prebroeno)}</td>
              <td className={i.razlika === 0 ? k.nula : k.razlika}>{bezZnak(i.razlika)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
