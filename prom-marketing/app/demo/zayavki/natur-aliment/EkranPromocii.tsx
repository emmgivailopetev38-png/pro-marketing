"use client";

import { KATALOG, cenaOk, cenaVid, izbroi } from "./danni";
import type { Sistema } from "./tipove";
import st from "./zayavki.module.css";

/** Екран 5: промоциите за седмицата. Сменят се от едно място и агентът ги казва от следващото обаждане. */
export function EkranPromocii({ s }: { s: Sistema }) {
  const na = KATALOG.filter((a) => s.promo[a.id].na);
  const chasti = na.map((a, i) => {
    const c = s.promo[a.id].cena;
    const cena = cenaOk(c)
      ? ` по ${cenaVid(c)} €${i === 0 ? " за килограм" : ""}`
      : "";
    return `${a.vIzrechenie}${cena}`;
  });
  const izrechenie =
    na.length === 0
      ? "Тази седмица нямаме промоции."
      : `Тази седмица на промоция са ${izbroi(chasti)}.`;

  const smeni = (
    id: (typeof KATALOG)[number]["id"],
    promqna: Partial<{ na: boolean; cena: string }>,
  ) => s.setPromo({ ...s.promo, [id]: { ...s.promo[id], ...promqna } });

  return (
    <div className={st.ekranTyalo}>
      <p className={st.ekranUvod}>
        Отмяташ кои артикули са на промоция и пишеш цената. Агентът ги казва на
        всеки клиент от следващото обаждане, без никой да го учи наново.
      </p>
      <div className={st.dvoyno}>
        <div className={st.karta}>
          <h4 className={st.kartaGlava}>Артикули и промоции, примерни цени</h4>
          <ul className={st.promoSpisak}>
            {KATALOG.map((a) => {
              const p = s.promo[a.id];
              const losha = p.na && !cenaOk(p.cena);
              return (
                <li
                  key={a.id}
                  className={st.promoRed}
                  data-na={p.na ? "1" : undefined}
                >
                  <label className={st.promoOtmetka}>
                    <input
                      type="checkbox"
                      checked={p.na}
                      onChange={(e) => smeni(a.id, { na: e.target.checked })}
                    />
                    <span>
                      <b>{a.ime}</b>
                      <span className={st.spisakMeta}>
                        {a.vid === "zamr" ? "❄ замразено" : "охладено"}, Фирма{" "}
                        {a.firma}
                      </span>
                    </span>
                  </label>
                  <label className={st.promoCena}>
                    <span className={st.skrito}>
                      Цена за {a.ime}, евро за килограм
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={p.cena}
                      disabled={!p.na}
                      aria-invalid={losha || undefined}
                      aria-describedby={losha ? `cena-${a.id}` : undefined}
                      onChange={(e) => smeni(a.id, { cena: e.target.value })}
                    />
                    <span aria-hidden="true">€/кг</span>
                  </label>
                  {losha ? (
                    <p id={`cena-${a.id}`} className={st.promoGreshka}>
                      Напиши цената с цифри, например 9,40.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
        <div className={st.kolonaDeistvie}>
          <figure className={st.agentShteKazhe}>
            <figcaption>Утре агентът ще каже:</figcaption>
            <blockquote aria-live="polite">
              <p>„{izrechenie}“</p>
            </blockquote>
          </figure>
          <p className={st.dreben}>
            Днешните обаждания са с промоциите, които важаха сутринта. Новите
            влизат от следващото обаждане.
          </p>
        </div>
      </div>
    </div>
  );
}
