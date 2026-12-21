"use client";

import { useState } from "react";
import { USLUGI, type UslugaId } from "./danni";
import { BalonAi, Glava } from "./obshto";
import st from "./ekrani.module.css";

/* GRIT Клуб: месечен абонамент за редовните. Цената я въвеждаш ти и картата се сменя веднага. */

export function EkranKlub() {
  const [cena, setCena] = useState("");
  const [broi, setBroi] = useState(2);
  const [vklyucheni, setVklyucheni] = useState<UslugaId[]>(["mazhko", "brada"]);
  const imena = USLUGI.filter((u) => vklyucheni.includes(u.id)).map((u) => u.ime.toLowerCase());
  const cenaTekst = cena ? `${cena} € на месец` : "цената я решаваш ти";
  const prevkl = (id: UslugaId) =>
    setVklyucheni((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));

  return (
    <div>
      <Glava ikona="💳" ime="GRIT Клуб" zaKogo="редовните клиенти · цената я решаваш ти" ai />
      <div className={st.golyamoChislo}>
        <b>+20 %</b>
        <span>растеж на членствата в барбършопите през 2025. Zenoti, отчет 2026, по техни данни.</span>
      </div>
      <div className={st.klubSetka}>
        <div>
          <label className={st.pole}>
            <span>Цена на месец в € (твоя, примерно поле)</span>
            <input
              type="text"
              inputMode="decimal"
              maxLength={5}
              value={cena}
              placeholder="твоята цена"
              onChange={(e) => setCena(e.target.value.replace(/[^0-9,]/g, ""))}
            />
          </label>
          <p className={st.pole}>
            <span>Посещения на месец</span>
          </p>
          <div className={st.tabove} role="group" aria-label="Посещения на месец">
            {[1, 2, 4].map((n) => (
              <button key={n} type="button" className={`${st.tab} ${broi === n ? st.tabAktiven : ""}`} aria-pressed={broi === n} onClick={() => setBroi(n)}>
                {n}
              </button>
            ))}
          </div>
          <p className={st.pole}>
            <span>Какво влиза (услугите са от сайта на GRIT)</span>
          </p>
          <div className={st.chipoveMalki} role="group" aria-label="Услуги в клуба">
            {USLUGI.map((u) => (
              <button key={u.id} type="button" className={`${st.chipMalyk} ${vklyucheni.includes(u.id) ? st.chipVklyuchen : ""}`} aria-pressed={vklyucheni.includes(u.id)} onClick={() => prevkl(u.id)}>
                {vklyucheni.includes(u.id) ? "✓ " : ""}
                {u.ime}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className={st.chlenskaKarta} aria-label="Членската карта">
            <p className={st.chlenskaZ}>GRIT КЛУБ</p>
            <p className={st.chlenskaCena}>{cenaTekst}</p>
            <p>{broi === 1 ? "1 посещение" : `${broi} посещения`} на месец</p>
            <p>{imena.length ? imena.join(", ") : "избери поне една услуга"}</p>
            <small>примерна карта</small>
          </div>
          <BalonAi kdo="🤖 AI · чернова за редовен клиент">
            Здравей! Аз съм AI асистентът на GRIT 🤖. За редовните имаме GRIT Клуб: {broi === 1 ? "1 посещение" : `${broi} посещения`} месечно, {izbroi(imena)}, {cenaTekst}. Искаш ли да влезеш?
          </BalonAi>
        </div>
      </div>
    </div>
  );
}

function izbroi(imena: string[]) {
  return imena.length ? imena.join(", ") : "услугите по твой избор";
}
