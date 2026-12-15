"use client";

import { useState } from "react";
import type { Lice, Sastoyanie } from "@/lib/demo-firma/tipove";
import { Glava, Prevkluchvatel } from "./obshto";
import st from "./stil";

/* Стъпки 3, 5, 6 и 7. Всички числа идват от данните на лицето и от състоянието. */

export function Napomnyaniya({ lice, firma, s, dnes }: { lice: Lice; firma: string; s: Sastoyanie; dnes: Date }) {
  const n = lice.napomnyaniya;
  const varianti = n.varianti(firma, s, dnes);
  const [izbor, setIzbor] = useState(varianti[0].id);
  const v = varianti.find((x) => x.id === izbor) ?? varianti[0];
  const spisak = n.spisak?.(s);
  return (
    <section className={st.sekciya} aria-labelledby="nap-z">
      <Glava nomer={3} zaKogo={n.zaKogo} id="nap-z" zaglavie={n.zaglavie} />
      <p className={st.uvod}>{n.uvod}</p>
      <Prevkluchvatel ime="Кое напомняне" izbor={izbor} varianti={varianti} priSmyana={setIzbor} />
      <div className={st.napomnyane} aria-live="polite">
        <p className={st.napomnyaneMeta}>
          <span>{v.komu}</span>
          <span>тръгва: {v.koga}</span>
        </p>
        <div className={`${st.balon} ${st.balonAi}`} key={v.id}>
          <p>{v.tekst}</p>
        </div>
      </div>
      {spisak && n.spisakZaglavie && (
        <div className={st.spisak}>
          <p>
            {n.spisakZaglavie} ({spisak.length}, примерни клиенти):
          </p>
          <ul>
            {spisak.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
      <p className={st.belezhka}>{n.belezhka}</p>
    </section>
  );
}

export function Roli({ lice }: { lice: Lice }) {
  const r = lice.roli;
  const [izbor, setIzbor] = useState(r.roli[0].id);
  const rolya = r.roli.find((x) => x.id === izbor) ?? r.roli[0];
  return (
    <section className={st.sekciya} aria-labelledby="roli-z">
      <Glava nomer={5} zaKogo="за екипа" id="roli-z" zaglavie="Кой какво вижда" />
      <p className={st.uvod}>{r.uvod}</p>
      <Prevkluchvatel
        ime="Роля"
        izbor={izbor}
        varianti={r.roli.map((x) => ({ id: x.id, etiket: x.ime }))}
        priSmyana={setIzbor}
      />
      <ul className={st.roliSpisak} aria-live="polite">
        {rolya.vizhda.map((x) => (
          <li key={`v-${x}`}>
            <span aria-hidden>✓</span> {x}
          </li>
        ))}
        {rolya.neVizhda.map((x) => (
          <li key={`n-${x}`} className={st.zaklyucheno}>
            <span aria-hidden>🔒</span> не вижда {x}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Poluchavate({ lice }: { lice: Lice }) {
  return (
    <section className={st.sekciya} aria-labelledby="pol-z">
      <Glava nomer={6} zaKogo="накратко" id="pol-z" zaglavie="Какво получавате" />
      <ul className={st.otmetki}>
        {lice.poluchavate.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      {lice.doverie && <p className={st.doverie}>🔐 {lice.doverie}</p>}
    </section>
  );
}

export function Prizov({
  lice,
  firma,
  s,
  dnes,
  link,
}: {
  lice: Lice;
  firma: string;
  s: Sastoyanie;
  dnes: Date;
  link: string;
}) {
  return (
    <section className={`${st.sekciya} ${st.prizov}`} aria-labelledby="priz-z">
      <Glava nomer={7} zaKogo="следващата стъпка" id="priz-z" zaglavie={`Запишете си безплатна консултация, за да го видим с ${lice.prizovS}`} />
      <div className={st.otchetMalak}>
        <p className={st.otchetZaglavie}>{firma} · всяка сутрин в 8:00</p>
        <ul className={st.otchetRedove}>
          {lice.otchet(s, dnes).map((r) => (
            <li key={r.tekst}>
              <span aria-hidden>{r.ikona}</span> {r.tekst}
            </li>
          ))}
        </ul>
        <p className={st.gotovo}>Готово за деня ✓</p>
      </div>
      <a className={st.btnGlaven} href={link}>
        Запишете си час
      </a>
      <p className={st.belezhka}>На консултацията показваме демото с Вашия случай и отговаряме на въпросите Ви. Онлайн е и е безплатна.</p>
    </section>
  );
}
