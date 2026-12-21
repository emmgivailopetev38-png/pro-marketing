"use client";

import { DIETI, KLIENTI, SABITIA, SHOFYORI, UTRE, imeShofyor, type Promyana, type Shofyor } from "./danni";
import { AI, Broi } from "./obshti";
import { OpitaiSam } from "./OpitaiSam";
import { broevi, denObobshtenie } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Уау-то: таблото с обажданията за един ден. Всяко обаждане сменя маршрута
   на шофьора и бройките за кухнята за утре, пред очите ти. */

type Chip = { id: string; s: Shofyor; t: string; ton: "minus" | "plus" | "info" };

const ime = (id: string, promeni: Promyana[]) =>
  KLIENTI.find((k) => k.id === id)?.ime ?? promeni.flatMap((p) => (p.vid === "nov" && p.klient.id === id ? [p.klient.ime] : []))[0] ?? "";

function chipove(promeni: Promyana[]): Chip[] {
  const r: Chip[] = [];
  promeni.forEach((p, i) => {
    const id = `c${i}`;
    if (p.vid === "nov") {
      r.push({ id, s: p.klient.shofyor, t: `+ ${p.klient.ime} · нов, от утре`, ton: "plus" });
      return;
    }
    const k = KLIENTI.find((x) => x.id === p.klient);
    if (!k) return;
    if (p.vid === "otpisan") r.push({ id, s: k.shofyor, t: `✕ ${k.ime} · отписан`, ton: "minus" });
    if (p.vid === "spira") r.push({ id, s: k.shofyor, t: `⏸ ${k.ime} · спира ${p.ot}–${p.do}.12`, ton: "minus" });
    if (p.vid === "belezhka") r.push({ id, s: k.shofyor, t: `✎ ${k.ime} · ${p.belezhka}`, ton: "info" });
    if (p.vid === "adres") r.push({ id, s: k.shofyor, t: `⌂ ${k.ime} · ${p.adres}`, ton: "info" });
    if (p.vid === "premestvane") {
      r.push({ id, s: k.shofyor, t: `→ ${k.ime} · към ${imeShofyor(p.kam)}`, ton: "minus" });
      r.push({ id: `${id}b`, s: p.kam, t: `← ${k.ime} · от ${imeShofyor(k.shofyor)}`, ton: "plus" });
    }
  });
  return r;
}

export function EkranObazhdania({ d }: { d: Den }) {
  const b = broevi(d.promeni, UTRE);
  const ob = denObobshtenie(d.hodove, d.opiti.length, d.predava);
  const sab = d.hod >= 0 && d.hod < SABITIA.length ? SABITIA[d.hod] : null;
  const priklyucheno = sab ? d.faza >= sab.replika.length : false;
  const chips = chipove(d.promeni);
  const firma = d.firma.trim() || "домашния патронаж";
  const lenta = [
    ...SABITIA.slice(0, d.hodove).map((s) => ({ id: s.id, chas: s.chas, koi: "ai" as const, t: s.lenta, predadeno: !!s.predadeno && d.predava[s.predadeno.pri] })),
    ...d.opiti.map((o) => ({ id: o.id, chas: "ти", koi: "ti" as const, t: `${ime(o.klient, d.promeni)}: ${opitTekst(o.promyana)}`, predadeno: false })),
  ].reverse();

  return (
    <div className={e.obazh}>
      <p id="den-start" className={e.nomera}>
        <span aria-hidden="true">☎</span> Твоите 7 номера водят до асистента. Вдига на всяко обаждане.
      </p>

      <div className={e.kontroli}>
        {d.hod < 0 ? (
          <button type="button" className={e.btnPusni} onClick={d.pusni}>
            ▶ Пусни един ден
          </button>
        ) : (
          <>
            {!d.gotovo ? (
              <button type="button" className={e.btnMal} onClick={() => d.setPauza(!d.pauza)} aria-pressed={d.pauza}>
                {d.pauza ? "▶ Продължи" : "⏸ Пауза"}
              </button>
            ) : null}
            {!d.gotovo ? (
              <button type="button" className={e.btnMal} onClick={d.pokajiKraya}>
                Покажи края
              </button>
            ) : null}
            <button type="button" className={e.btnMal} onClick={d.pusni}>
              ⟲ Отначало
            </button>
          </>
        )}
        <span className={e.broyach}>
          Обаждане {Math.min(d.hodove + (sab && !priklyucheno ? 1 : 0), SABITIA.length)} от {SABITIA.length} показани
        </span>
      </div>

      <div className={e.obazhMrezha}>
        <aside className={e.utre} aria-label="Утре: кухнята и маршрутите">
          <p className={e.utreZ}>
            Кухнята за утре <small>(примерно)</small>
          </p>
          <p className={e.utreGolyamo}>
            <Broi n={b.obshto} /> <span>порции</span>
          </p>
          <ul className={e.utreDieti}>
            {DIETI.filter((x) => x.id !== "obshto").map((x) => (
              <li key={x.id} data-dieta={x.id}>
                {x.ime} <Broi n={b.dieti[x.id]} />
              </li>
            ))}
          </ul>
          <ul className={e.utreShofyori}>
            {SHOFYORI.map((s) => (
              <li key={s.id}>
                🚚 {s.ime} <Broi n={b.shofyori[s.id]} />
              </li>
            ))}
          </ul>
        </aside>

        <div className={e.razgovor}>
          {d.hod < 0 ? (
            <div className={e.prazno}>
              <p>
                <b>06:30.</b> Денят още не е започнал.
              </p>
              <p>Натисни „▶ Пусни един ден“. 9 обаждания минават за около 35 секунди.</p>
            </div>
          ) : null}

          {sab ? (
            <article key={sab.id} className={e.kartaObazh} aria-live="polite">
              <p className={e.obazhGlava}>
                <b>📞 {sab.chas}</b> · {sab.koi}
              </p>
              <p className={e.repAi}>
                <AI /> Здравейте, AI асистентът на {firma} е. С какво да помогна?
              </p>
              {sab.replika.slice(0, d.faza).map((r, i) => (
                <p key={i} className={r.ot === "ai" ? e.repAi : e.repChovek}>
                  {r.ot === "ai" ? <AI /> : null} {r.t}
                </p>
              ))}
              {priklyucheno ? (
                <div className={e.rezultat}>
                  {sab.rezultat.map((t) => (
                    <span key={t} className={e.rezChip}>
                      ✓ {t}
                    </span>
                  ))}
                  {sab.vrazka ? <span className={e.vrazka}>{sab.vrazka}</span> : null}
                  {sab.predadeno ? (
                    d.predava[sab.predadeno.pri] ? (
                      <span className={e.predadeno}>{sab.predadeno.tekst}</span>
                    ) : (
                      <span className={e.rezChip}>Записано само. Ще го видиш в отчета.</span>
                    )
                  ) : null}
                  {sab.popravka?.map((t) => (
                    <span key={t} className={e.popravka}>
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </article>
          ) : null}

          {d.gotovo ? (
            <div className={e.kraiDen}>
              <p className={e.kraiChisla}>
                Днес: <b>{ob.obazhdania}</b> обаждания · <b>{ob.sami}</b> записани сами · <b>{ob.predadeni}</b> предадени на теб · <b>0</b> забравени
              </p>
              <p className={e.kraiGotovo}>Готово за утре ✓ · 15:00</p>
              <p>Маршрутите за утре са в телефоните на Ангел, Христо и Димо. Листът за кухнята е готов.</p>
              <p className={e.dreben}>Показаните 9 обаждания са част от тези {ob.obazhdania}. Числата са примерни.</p>
            </div>
          ) : null}

          <div className={e.pateki} aria-label="Маршрутите: промените за утре">
            {SHOFYORI.map((s) => {
              const moi = chips.filter((c) => c.s === s.id).reverse().slice(0, 3);
              return (
                <div key={s.id} className={e.pateka}>
                  <p className={e.patekaZ}>
                    {s.ime} <small>утре</small> <Broi n={b.shofyori[s.id]} ton="tamen" />
                  </p>
                  {moi.length === 0 ? <p className={e.patekaPrazno}>Още няма промени.</p> : null}
                  {moi.map((c) => (
                    <p key={c.id} className={`${e.chip} ${e[`chip_${c.ton}`]}`}>
                      {c.t}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <section className={e.lenta} aria-labelledby="lenta-z">
        <h3 id="lenta-z" className={e.lentaZ}>
          Какво стана
        </h3>
        <ol className={e.lentaRedove} role="log" aria-live="polite">
          {lenta.length === 0 ? <li className={e.patekaPrazno}>Още нищо. Първото обаждане е в 06:40.</li> : null}
          {lenta.map((x) => (
            <li key={x.id} className={e.lentaRed}>
              <span className={e.lentaChas}>{x.chas}</span>
              <span>
                {x.koi === "ai" ? <AI /> : <span className={e.tiZnak}>Опита ти</span>} {x.t}
                {x.predadeno ? <span className={e.predadenoMal}> · предадено на теб</span> : null}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <OpitaiSam d={d} />

      <p className={e.dreben}>Обажданията са показани като текст. Гласът е 🤖 AI глас на български.</p>
    </div>
  );
}

export function opitTekst(p: Promyana) {
  if (p.vid === "spira") return p.prichina === "bolnica" ? `спира ${p.ot}–${p.do}.12, болница` : `спира ${p.ot}–${p.do}.12`;
  if (p.vid === "premestvane") return `нов адрес, от утре при ${imeShofyor(p.kam)}`;
  return "";
}
