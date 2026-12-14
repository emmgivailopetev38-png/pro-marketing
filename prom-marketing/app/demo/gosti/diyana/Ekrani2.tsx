"use client";

import { useEffect, useState } from "react";
import st from "./gosti.module.css";
import { NAPUSKANE, NASTANYAVANE, otchet, type Sastoyanie } from "./danni";
import { VAPROSI_GOSTI, dzhakuziOtgovor, privetstvie } from "./tekstove";
import { Ezikche, Izbor, Mehurche, PrevodBtn, Primerno, Telefon, maloDvizhenie, type Deistvie } from "./obshti";

/* Стъпка 4: нова резервация → приветствието тръгва само, с часовете от „Какво знае“. */
export function Privetstvie({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  return (
    <div className={st.dvePoleta}>
      <div className={st.strana}>
        <div className={st.rezervacia}>
          <small>Booking · 22:30</small>
          <b>Нова резервация · Ап. 2</b>
          <p>Андрея · 19–20.12 · 2 гости</p>
          <Ezikche e="ro" />
        </div>
        <ol className={st.verigaRedove}>
          <li>Резервацията идва</li>
          <li>Асистентът пише на езика на госта</li>
          <li>Часовете идват от „Какво знае“: смени ги там и се сменят и тук</li>
        </ol>
        <PrevodBtn bg={s.bg} smeni={(v) => d({ t: "bg", v })} />
      </div>
      <Telefon zaKogo="какво получава Андрея в 22:30" chas="22:30">
        <Mehurche b={privetstvie(s)} bg={s.bg} ime="Андрея" />
      </Telefon>
    </div>
  );
}

/* Стъпка 5: тя сменя правило и отговорът на госта се сменя веднага. */
export function Znanie({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  const q = VAPROSI_GOSTI[s.vapros];
  const o = q.otgovor(s);
  return (
    <div className={st.dvePoleta}>
      <div className={st.strana}>
        <div className={st.nastroiki}>
          <b className={st.nastroikiZ}>
            Правилата на апартаментите <Primerno />
          </b>
          <Izbor etiket="Настаняване от" stoinosti={NASTANYAVANE} izbrano={s.nastanyavane} smeni={(v) => d({ t: "nastanyavane", v })} />
          <Izbor etiket="Напускане до" stoinosti={NAPUSKANE} izbrano={s.napuskane} smeni={(v) => d({ t: "napuskane", v })} />
          <Izbor
            etiket="Домашни любимци"
            stoinosti={["ne", "malko", "da"]}
            imena={{ ne: "Не", malko: "Малко куче", da: "Да" }}
            izbrano={s.lyubimci}
            smeni={(v) => d({ t: "lyubimci", v })}
          />
        </div>
        <p className={st.belezhkaMalka}>
          Освен това качваш веднъж: адреса и пина, как се стига, къде е ключът за паркомястото, упътванията на уредите.
        </p>
      </div>
      <div className={st.strana}>
        <div className={st.chipove} role="group" aria-label="Въпрос от гост">
          {VAPROSI_GOSTI.map((v, i) => (
            <button key={v.gost} type="button" aria-pressed={s.vapros === i} onClick={() => d({ t: "vapros", v: i })}>
              {v.vaprosBg}
            </button>
          ))}
        </div>
        <Telefon zaKogo={`разговорът с ${q.gost}`} chas="10:14">
          <Mehurche b={{ koi: "gost", chas: "10:14", tekst: q.vapros, bg: q.vaprosBg }} bg ime={q.gost} />
          <div aria-live="polite" key={o.tekst}>
            <Mehurche b={{ koi: "asistent", chas: "10:14", tekst: o.tekst, bg: o.bg }} bg ime={q.gost} />
          </div>
        </Telefon>
        <p className={st.belezhkaMalka}>Отговорът зависи от „{q.zavisiOt}“. Смени го отляво.</p>
      </div>
    </div>
  );
}

type Sab = { id: string; tekst: string; dzhakuziBtn?: boolean; krai?: boolean };

function saobshteniya(s: Sastoyanie): Sab[] {
  const o = otchet(s);
  const list: Sab[] = [
    { id: "zdr", tekst: "☀️ Добро утро! Нощта на двата апартамента, сряда, 16.12 (примерна нощ)." },
    { id: "vap", tekst: `💬 Въпроси от гости: ${o.vaprosi}. Отговорени без теб: ${o.sami}. Езици: ${o.ezici.length}.` },
    { id: "rez", tekst: "🏠 Нова резервация: Ап. 2, 19–20.12 (Booking). Приветствието е пратено." },
    {
      id: "net",
      tekst:
        s.kogaTarsi === "vsichko"
          ? "🔔 Интернетът в Ап. 1 не тръгна след рестарт. Писах ти в 23:27."
          : "🔔 Интернетът в Ап. 1 не тръгна след рестарт. Йонас знае, че ще му пишеш сутринта.",
    },
    { id: "dzh", tekst: "❓ Майкъл (Ап. 2) пита до колко може джакузито. Не знаех правилото. Отговори с едно натискане:", dzhakuziBtn: true },
    { id: "chi", tekst: `🧹 Днес Ап. 1 се освобождава в ${s.napuskane}.` },
  ];
  if (s.dzhakuzi) {
    list.push(
      { id: "dzhOk", tekst: `✓ Пратих на Майкъл на английски: „${dzhakuziOtgovor(s.dzhakuzi).tekst}“ Запомних правилото: следващия път отговарям сам.` },
      { id: "krai", tekst: "Готово за нощта ✓", krai: true },
    );
  }
  return list;
}

/* Стъпка 6 (краят): отчетът в 8:00 като чат на телефона. */
export function Otchet({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  const list = saobshteniya(s);
  // Екранът се рисува само в браузъра (след натискане), затова проверката за движение е още при началото.
  const [pokazani, setPokazani] = useState(() => (maloDvizhenie() ? 99 : 1));
  const vidimi = maloDvizhenie() ? list.length : Math.min(pokazani, list.length);
  const pishe = vidimi < list.length;

  useEffect(() => {
    if (!pishe) return;
    const t = window.setTimeout(() => setPokazani((n) => n + 1), 900);
    return () => window.clearTimeout(t);
  }, [pishe, vidimi]);

  return (
    <div className={st.dvePoleta}>
      <Telefon zaKogo="твоят телефон в 8:00" chas="08:00">
        <div className={st.chatGlava}>🤖 Асистентът на апартаментите</div>
        <div aria-live="polite">
          {list.slice(0, vidimi).map((m) => (
            <div key={m.id} className={m.krai ? st.otchetKrai : st.otchetRed}>
              <p>{m.tekst}</p>
              {m.dzhakuziBtn && !s.dzhakuzi && !pishe && (
                <div className={st.otgovori}>
                  {["22:00", "23:00"].map((h) => (
                    <button key={h} type="button" className={`${st.btn} ${st.btnGlaven} ${st.puls}`} onClick={() => d({ t: "dzhakuzi", v: h })}>
                      До {h}
                    </button>
                  ))}
                </div>
              )}
              {m.dzhakuziBtn && s.dzhakuzi && <small className={st.natisnato}>Ти: до {s.dzhakuzi} ✓</small>}
            </div>
          ))}
          {pishe && <div className={st.pishe}>Пише…</div>}
        </div>
      </Telefon>
      <div className={st.strana}>
        <dl className={st.fakti}>
          <div>
            <dt>Колко ти отне</dt>
            <dd>Да прочетеш 6 реда и едно натискане.</dd>
          </div>
          <div>
            <dt>Каквото не знаеше</dt>
            <dd>Въпросът за джакузито. Отговори ти веднъж и асистентът вече го знае.</dd>
          </div>
          <div>
            <dt>Каквото е за теб</dt>
            <dd>Интернетът в Ап. 1. Ремонтите и почистването са си ваши, както досега.</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
