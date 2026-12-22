"use client";

import { OTCHET, SALONI } from "./danni";
import ss from "./sekcii.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Началото: над заглавието за кого е, H1, един бутон към уау-то и
   билет с готовия резултат (сутрешният отчет, примерни числа от danni). */

export function Nachalo({ pusni }: { pusni: () => void }) {
  const sbor = (k: "chasove" | "neyavili" | "novi" | "varnati") => SALONI.reduce((a, s) => a + OTCHET.saloni[s.id][k], 0);
  return (
    <header className={ss.nachalo}>
      <div className={ss.nachaloLyavo}>
        <p className={ss.nad}>За собственика на GRIT Barber Studio · Пловдив · 2 салона · 7 майстори</p>
        <h1 className={ss.h1}>
          GRIT <span>работи</span> и докато режеш
        </h1>
        <DemoDiorama tema="barber" ton="tamno" kade="telefon" className={dk.podH1} />
        <p className={ss.podzagl}>Целият барбършоп в една система с AI.</p>
        <p className={ss.uvod}>
          Говорихме за обучение по AI. Ето какво може да прави AI в самия GRIT. Всичко е примерно, но с твоите услуги и майстори.
        </p>
        <button type="button" className={ss.btnGolyam} onClick={pusni}>
          ▶ Пусни AI рецепциониста
        </button>
        <p className={ss.sledvashta}>Следващата стъпка: 60 минути с Ивайло, за да решим какво пускаме първо.</p>
      </div>
      <div className={dk.kolona}>
        <DemoDiorama tema="barber" ton="tamno" kade="desktop" />
        <aside className={ss.bilet} aria-label="Готовият резултат: сутрешният отчет">
        <p className={ss.biletGlava}>
          <span>📊 Сутрин в 8:00</span>
          <em>▶ Симулация</em>
        </p>
        <p className={ss.biletDen}>Отчет за вчера, {OTCHET.den} · примерно</p>
        <dl className={ss.biletChisla}>
          <div>
            <dt>Часове</dt>
            <dd>{sbor("chasove")}</dd>
          </div>
          <div>
            <dt>Нови клиенти</dt>
            <dd>{sbor("novi")}</dd>
          </div>
          <div>
            <dt>Върнати</dt>
            <dd>{sbor("varnati")}</dd>
          </div>
          <div>
            <dt>Неявили се</dt>
            <dd>{sbor("neyavili")}</dd>
          </div>
        </dl>
        <p className={ss.biletKraj}>Готово за деня ✓</p>
      </aside>
      </div>
    </header>
  );
}
