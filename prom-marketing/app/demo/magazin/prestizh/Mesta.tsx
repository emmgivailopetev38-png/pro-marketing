import { Telefon } from "@/components/demo-kit";
import { ARTIKULI, evro } from "./smetki";
import s from "./prestizh.module.css";

/* Двете места пред клиента: сайтът на магазина (рамка на браузър) и приложението (телефон). */

export type Karta = { ikona: string; ime: string; tsena: string; predi: string; dokoga: string };
type Yastie = { ikona: string; ime: string; tsena: string };
type Mesto = { karta?: Karta; menyu?: Yastie[] };

/** Табелката от рафта: жълта, с едра цена. Тя е едно и също нещо навсякъде. */
function Tabelka({ k }: { k: Karta }) {
  return (
    <div className={s.tabelka}>
      <span className={s.tabIme}>{k.ikona} {k.ime}</span>
      <strong>{k.tsena}</strong>
      <span className={s.tabDrebno}><s>{k.predi}</s> {k.dokoga}</span>
    </div>
  );
}

function Redove({ redove }: { redove: Yastie[] }) {
  return (
    <ul className={s.redove}>
      {redove.map((r) => (
        <li key={r.ime}>
          <span>{r.ikona} {r.ime}</span>
          <b>{r.tsena}</b>
        </li>
      ))}
    </ul>
  );
}

/** Обикновените артикули под промоцията, за да личи, че мястото живее и без нея. */
const drugi = (bez?: string) => ARTIKULI.filter((a) => a.ime !== bez).slice(1, 3).map((a) => ({ ikona: a.ikona, ime: a.ime, tsena: evro(a.tsena) }));

const Sadarzhanie = ({ karta, menyu }: Mesto) =>
  menyu ? (
    <div className={s.izliza}>
      <b className={s.zagl}>Топла точка днес</b>
      <Redove redove={menyu} />
    </div>
  ) : (
    <>
      {karta ? <Tabelka k={karta} /> : null}
      <Redove redove={drugi(karta?.ime)} />
    </>
  );

export function Sait(m: Mesto) {
  return (
    <div className={s.sait} role="group" aria-label="Сайтът на магазина">
      <div className={s.saitLenta}>
        <i aria-hidden="true" />
        <span>сайтът на „Престиж“</span>
      </div>
      <div className={s.vatre}>
        <Sadarzhanie {...m} />
      </div>
    </div>
  );
}

export function Prilozhenie({ karta, menyu }: Mesto) {
  const izvestie = karta ? `${karta.ime} ${karta.tsena} ${karta.dokoga}` : menyu ? "менюто на топлата точка" : "";
  return (
    <div className={s.prilozhenie} role="group" aria-label="Приложението при клиента">
      <Telefon ime="Приложението">
        <div className={s.vatre}>
          {izvestie ? (
            <p className={s.izvestie}>🔔 <b>Ново в „Престиж“:</b> {izvestie}</p>
          ) : null}
          <Sadarzhanie karta={karta} menyu={menyu} />
        </div>
      </Telefon>
    </div>
  );
}
