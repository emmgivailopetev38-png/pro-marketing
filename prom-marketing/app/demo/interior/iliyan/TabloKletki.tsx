import { imeMarka, type Produkt, type Variant } from "./danni";
import { cvyatOtVid } from "./obshti";
import type { Izbor } from "./proekt-materiali";
import tb from "./tablo.module.css";

/* Клетките на таблото, в реда на неговото табло STYLE 06:
   Плоскости · Плот · Плочки · Обзавеждане и оборудване · Санитария и смесители ·
   Настилки · Стени · Дограма. Всяка позиция: мостра, марка, артикул. */

type Poziciya = { ime: string; marka: string; artikul: string; cvyat?: string; bezKolichestva?: boolean };

const ot = (ime: string, p: Produkt, cvyat = true): Poziciya => ({
  ime,
  marka: imeMarka(p),
  artikul: p.ime,
  cvyat: cvyat && p.vid ? cvyatOtVid(p.vid) : undefined,
});

export function kletki(v: Variant, iz: Izbor): { ime: string; poz: Poziciya[] }[] {
  const frontove =
    iz.frontDolen.id === iz.frontGoren.id
      ? [ot("Фронтове", iz.frontDolen)]
      : [ot("Долни фронтове", iz.frontDolen), ot("Горни фронтове", iz.frontGoren)];
  const [dogMarka, ...dogOpis] = v.dograma.split(" · ");
  const [urMarka, ...urOpis] = v.uredi.split(" · ");
  return [
    { ime: "Плоскости", poz: [...frontove, ot("Корпуси", iz.korpus), ot("Мебели по поръчка", iz.dekor)] },
    { ime: "Плот", poz: [ot("Кухненски плот", iz.plot)] },
    { ime: "Плочки", poz: [ot("Стени в банята", iz.plochkiStena), ot("Под в банята", iz.podBanya)] },
    {
      ime: "Обзавеждане и оборудване",
      poz: [
        ot("Механизми", iz.chekmedzhe, false),
        ot("Интериорни врати", iz.vrata),
        ot("Кухненска мивка", iz.kuhnyaMivka, false),
        ot("Кухненски смесител", iz.smesitelKuhnya, false),
        { ime: "Уреди", marka: urMarka, artikul: urOpis.join(" · ") || "по избор", bezKolichestva: true },
        { ime: "Мека мебел и спални", marka: "Кармен", artikul: "по избор", bezKolichestva: true },
      ],
    },
    {
      ime: "Санитария и смесители",
      poz: [
        ot("Тоалетна", iz.wc),
        ot("Структура с бутон", iz.ramkaWc, false),
        ot("Смесител за мивка", iz.smesitelMivka),
        ot("Душ система", iz.smesitelDush, false),
      ],
    },
    { ime: "Настилки", poz: [ot("Сухите стаи", iz.pod), ot("Баня и мокро помещение", iz.podBanya)] },
    { ime: "Стени", poz: [ot("Боя", iz.boyaStena), ot("Стената зад леглото", iz.akcent), ot("Таван", iz.boyaTavan)] },
    { ime: "Дограма", poz: [{ ime: "Прозорци", marka: dogMarka, artikul: dogOpis.join(" · ") || "по избор", bezKolichestva: true }] },
  ];
}

export function TabloKletki({ v, izbor }: { v: Variant; izbor: Izbor }) {
  return (
    <div className={tb.kletki}>
      {kletki(v, izbor).map((k) => (
        <section key={k.ime} className={tb.kletka} aria-label={k.ime}>
          <h5>{k.ime}</h5>
          <ul>
            {k.poz.map((p) => (
              <li key={p.ime}>
                {p.cvyat ? <i className={tb.mostrichka} style={{ background: p.cvyat }} aria-hidden="true" /> : null}
                <span>
                  <small>{p.ime}</small>
                  <b>{p.marka}</b> {p.artikul}
                  {p.bezKolichestva ? <em> · без количества в демото</em> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
