import { OBEKTI } from "./danni";
import { Kadar } from "./Kadar";
import { broi, itog, itogVsichki, pari } from "./smetki";
import m from "./mini.module.css";

/* Малките картинки на готовия резултат: телефонът с трите обекта (горе) и отчетът (в края). */

const KADRI = {
  bazar: { kamera: "bazar-shtand", opashka: 4, minavat: 1 },
  magazin: { kamera: "magazin-vhod", opashka: 0, minavat: 3 },
  karavana: { kamera: "karavana-opashka", opashka: 3, minavat: 2 },
} as const;

export function TelefonMini() {
  return (
    <figure className={m.telefon}>
      <p className={m.lenta}>
        <b>Трите обекта</b>
        <span>20:15</span>
      </p>
      <ul>
        {OBEKTI.map((o) => {
          const i = itog(o);
          return (
            <li key={o.id}>
              <span className={m.kadar}>
                <Kadar opis={KADRI[o.id]} alt={`Рисуван кадър: ${o.ime}`} mini />
              </span>
              <span className={m.red}>
                <b>{o.kratko}</b>
                <span>{broi(i.minali)} минали</span>
                <span>{pari(i.oborot)}</span>
              </span>
              <span className={i.razlika === 0 ? m.ok : m.proveri}>{i.razlika === 0 ? "касата излиза ✓" : `провери ${pari(i.razlika)}`}</span>
            </li>
          );
        })}
      </ul>
      <figcaption>Рисувани кадри, примерни числа</figcaption>
    </figure>
  );
}

export function OtchetMini() {
  const v = itogVsichki();
  return (
    <figure className={m.belejka}>
      <p className={m.belGlava}>
        <b>20:15</b> Отчет за деня
      </p>
      <dl>
        <div>
          <dt>Минали</dt>
          <dd>{broi(v.minali)}</dd>
        </div>
        <div>
          <dt>Бележки</dt>
          <dd>{broi(v.belejki)}</dd>
        </div>
        <div>
          <dt>Оборот</dt>
          <dd>{pari(v.oborot)}</dd>
        </div>
        <div>
          <dt>Разлика в касите</dt>
          <dd>{pari(v.razlika)}</dd>
        </div>
      </dl>
      <p className={m.pechat}>Готово за деня ✓</p>
      <figcaption>Числата са от демото горе</figcaption>
    </figure>
  );
}
