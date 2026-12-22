"use client";

import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { LICA, NACHALNO, REDA_LICA } from "@/lib/demo-firma/lica";
import type { Bransh, Sastoyanie } from "@/lib/demo-firma/tipove";
import { REZERVNA_DATA, datum } from "@/lib/demo-firma/vreme";
import { useDnes, useNamalenoDvizhenie } from "./hooks";
import { Napomnyaniya, Poluchavate, Prizov, Roli } from "./Sekcii";
import { Telefon } from "./Telefon";
import { Uau } from "./Uau";
import { Vaprosi } from "./Vaprosi";
import st from "./stil";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";
import { TEMA_FIRMA } from "@/components/scena3d/demo/raztvorki";

/* Генералното демо: една рамка, три лица. Личният вид идва със фирма от
   lib/demo-firma/firmi.ts (името е само оттам). Общият вид има превключвател. */

export type FirmaZaDemo = { ime: string; grad: string; bransh: Bransh } | null;

export function FirmaDemo({ firma, link }: { firma: FirmaZaDemo; link: string }) {
  const [bransh, setBransh] = useState<Bransh>(firma?.bransh ?? "schetovodstvo");
  const [sast, setSast] = useState<Record<Bransh, Sastoyanie>>({
    schetovodstvo: NACHALNO,
    magazin: NACHALNO,
    advokat: NACHALNO,
  });
  const dnesIstinska = useDnes();
  const dnes = dnesIstinska ?? REZERVNA_DATA;
  const namaleno = useNamalenoDvizhenie();
  const uauButon = useRef<HTMLButtonElement>(null);

  const lice = LICA[bransh];
  const s = sast[bransh];
  const ime = firma?.ime ?? lice.vasheIme;
  // В съобщенията към краен клиент AI асистентът казва „кантората“ / „магазина“, не „Вашата кантора“.
  const imeZaKlient = firma?.ime ?? lice.kraenIme;
  const grad = firma?.grad ?? "Пловдив";
  const uauGotovo = useCallback(() => setSast((x) => ({ ...x, [bransh]: { uauGotovo: true } })), [bransh]);

  function kamUau(e: React.MouseEvent) {
    e.preventDefault();
    document.getElementById("uau")?.scrollIntoView({ behavior: namaleno ? "auto" : "smooth", block: "start" });
    uauButon.current?.focus({ preventScroll: true });
  }

  function strelki(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = REDA_LICA.indexOf(bransh);
    const sled = REDA_LICA[(i + (e.key === "ArrowRight" ? 1 : REDA_LICA.length - 1)) % REDA_LICA.length];
    setBransh(sled);
    document.getElementById(`tab-${sled}`)?.focus();
  }

  return (
    <div className={st.koren} style={{ "--f-akcent": lice.akcent } as CSSProperties}>
      <div className={st.gornaLenta}>
        <span className={st.marka}>ProMarketing</span>
        <span className={st.simulaciya}>▶ Симулация</span>
      </div>

      <section className={st.nachalo} aria-labelledby="h1">
        <div className={`${st.nachaloTekst} ${dk.gore}`}>
          <h1 id="h1" className={st.h1}>
            {ime} · така изглежда сутринта Ви с AI
          </h1>
          <DemoDiorama tema={TEMA_FIRMA[bransh]} ton="svetlo" kade="telefon" className={dk.podH1} />
          <p className={st.podred}>{firma ? `${lice.vid} · ${firma.grad}` : `${lice.vid} · пример`}</p>

          {!firma && (
            <div className={st.tabove} role="tablist" aria-label="Изберете бранша" onKeyDown={strelki}>
              {REDA_LICA.map((b) => (
                <button
                  key={b}
                  id={`tab-${b}`}
                  type="button"
                  role="tab"
                  aria-selected={b === bransh}
                  tabIndex={b === bransh ? 0 : -1}
                  className={b === bransh ? st.tabAktiven : undefined}
                  style={{ "--f-tab": LICA[b].akcent } as CSSProperties}
                  onClick={() => setBransh(b)}
                >
                  {LICA[b].tab}
                </button>
              ))}
            </div>
          )}

          <p className={st.uvodGolyam}>{lice.uvodOtchet}</p>
          <a href="#uau" className={st.btnGlaven} onClick={kamUau}>
            Пипнете го сами
          </a>
          <p className={st.belezhka}>{lice.kanalOtchet}</p>
        </div>
        <div className={dk.kolona}>
          <DemoDiorama tema={TEMA_FIRMA[bransh]} ton="svetlo" kade="desktop" />
          <Telefon
          key={bransh}
          firma={ime}
          datum={dnesIstinska ? datum(dnesIstinska) : null}
          redove={lice.otchet(s, dnes)}
        />
        </div>
      </section>

      <div key={bransh} className={st.stapki}>
        <Uau ref={uauButon} lice={lice} firma={imeZaKlient} grad={grad} dnes={dnes} veche={s.uauGotovo} priKraj={uauGotovo} />
        <Napomnyaniya lice={lice} firma={imeZaKlient} s={s} dnes={dnes} />
        <Vaprosi lice={lice} firma={imeZaKlient} glava={ime} s={s} dnes={dnes} />
        <Roli lice={lice} />
        <Poluchavate lice={lice} />
        <Prizov lice={lice} firma={ime} s={s} dnes={dnes} link={link} />
      </div>

      <footer className={st.dolnaLenta}>
        ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw
      </footer>
    </div>
  );
}
