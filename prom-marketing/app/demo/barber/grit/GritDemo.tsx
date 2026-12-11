"use client";

import { useRef, useState } from "react";
import { Nachalo } from "./Nachalo";
import { Rama } from "./Rama";
import { Chuhme, DnesSGrit, Najdobrite, Nakratko } from "./SekciiA";
import { Dolna, KartaObuchenie, Kraj, TriDni, Vaprosi } from "./SekciiB";
import { useNamalenoDvizhenie } from "./hooks";
import { useGrit } from "./useGrit";
import ss from "./sekcii.module.css";

/* Страница А: примерната система „GRIT OS“ за собственика на GRIT Barber Studio. */

function Sistema({ otnachalo }: { otnachalo: () => void }) {
  const g = useGrit();
  const rama = useRef<HTMLDivElement>(null);
  const namaleno = useNamalenoDvizhenie();
  const povedenie = namaleno ? "auto" : "smooth";

  const pusni = () => {
    g.otvori("recepcionist");
    rama.current?.scrollIntoView({ block: "start", behavior: povedenie });
  };
  const kamKraya = () => document.getElementById("nakratko")?.scrollIntoView({ block: "start", behavior: povedenie });

  return (
    <main className={ss.korin}>
      <div className={ss.pruzhina} aria-hidden="true" />
      <Nachalo pusni={pusni} />
      <Chuhme />
      <Rama g={g} ramaRef={rama} kamKraya={kamKraya} />
      <Nakratko />
      <Najdobrite />
      <DnesSGrit />
      <TriDni />
      <KartaObuchenie />
      <Vaprosi />
      <Kraj g={g} otnachalo={otnachalo} />
      <Dolna />
    </main>
  );
}

export function GritDemo() {
  const [pusk, setPusk] = useState(0);
  return (
    <Sistema
      key={pusk}
      otnachalo={() => {
        setPusk((p) => p + 1);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}
