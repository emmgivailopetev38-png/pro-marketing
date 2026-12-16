"use client";

import { useState } from "react";
import type { ZalaKey } from "../_zali3d/tipove";
import pk from "../park.module.css";
import { kam } from "../obshti";
import { useRazgovor } from "../useRazgovor";
import { AiKompyutar } from "./AiKompyutar";
import { Predlozhenie } from "./Predlozhenie";
import { Chuhme, DolnaLenta, GornaLenta, Krai, Nachalo } from "./Ramka";
import { Recepcia } from "./Recepcia";
import { SaitDemo } from "./SaitDemo";
import st from "./ramka.module.css";

/* Новата страница за Ваня: демото на новия сайт (уау-то са 3D залите), какво ще върши AI на
   компютрите на екипа, AI рецепцията като една карта, предложението и краят. */

export function Stranica() {
  const razgovor = useRazgovor();
  const [zala, setZala] = useState<ZalaKey>("puldin");
  const [vlez, setVlez] = useState(0);

  function vlezVPuldin() {
    setZala("puldin");
    setVlez((n) => n + 1);
    kam("zali");
  }

  function govori() {
    razgovor.start();
    kam("recepcia");
  }

  return (
    <div className={`${pk.koren} ${st.stranica}`}>
      <GornaLenta />
      <Nachalo vlez={vlezVPuldin} kamAi={() => kam("ai")} />
      <Chuhme />
      <SaitDemo zala={zala} setZala={setZala} vlez={vlez} setVlez={setVlez} govori={govori} />
      <AiKompyutar />
      <Recepcia r={razgovor} />
      <Predlozhenie />
      <Krai vlez={vlezVPuldin} />
      <DolnaLenta />
    </div>
  );
}
