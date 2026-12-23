"use client";

import type { Sabitie } from "./tipove";
import t from "./tuhli.module.css";

/* „Какво стана“: събитията с час, най-новото отгоре, новият ред светва за малко. */

export function Lenta({ redove, zaglavie = "Какво стана", prazno }: { redove: readonly Sabitie[]; zaglavie?: string; /** „Утре: още няма заявки, асистентът започва в 07:30.“ */ prazno: string }) {
  return (
    <section className={t.panel} aria-label={zaglavie}>
      <header className={t.panelGlava}>
        <h4>{zaglavie}</h4>
      </header>
      {redove.length ? (
        <ol className={t.lenta}>
          {redove
            .map((r, i) => (
              <li key={`${r.chas}-${i}`} className={r.vid === "chovek" ? t.redChovek : r.vid === "greshka" ? t.redGreshka : undefined}>
                <time>{r.chas}</time>
                <span>
                  {r.ikona ? `${r.ikona} ` : ""}
                  {r.tekst}
                </span>
              </li>
            ))
            .reverse()}
        </ol>
      ) : (
        <p className={t.prazno}>{prazno}</p>
      )}
    </section>
  );
}
