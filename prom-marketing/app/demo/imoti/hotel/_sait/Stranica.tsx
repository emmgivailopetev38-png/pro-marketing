"use client";

import { useState } from "react";
import type { ZalaKey } from "../_zali3d/tipove";
import pk from "../hotel.module.css";
import { kam } from "../obshti";
import { AiKompyutar } from "./AiKompyutar";
import { Chuhme, DolnaLenta, GornaLenta, Krai, Nachalo } from "./Ramka";
import { Recepcia } from "./Recepcia";
import { SaitDemo } from "./SaitDemo";
import st from "./ramka.module.css";

/* Анонимното демо за хотел: новият сайт (уау-то са 3D залите), какво ще върши AI на
   компютрите на екипа, AI рецепцията като една карта (примерен разговор) и краят. */

export function Stranica() {
  const [zala, setZala] = useState<ZalaKey>("evropa");
  const [vlez, setVlez] = useState(0);
  const [primer, setPrimer] = useState(0);

  function vlezVEvropa() {
    setZala("evropa");
    setVlez((n) => n + 1);
    kam("zali");
  }

  function govori() {
    setPrimer((n) => n + 1);
    kam("recepcia");
  }

  return (
    <div className={`${pk.koren} ${st.stranica}`}>
      <GornaLenta />
      <Nachalo vlez={vlezVEvropa} kamAi={() => kam("ai")} />
      <Chuhme />
      <SaitDemo zala={zala} setZala={setZala} vlez={vlez} setVlez={setVlez} govori={govori} />
      <AiKompyutar />
      <Recepcia primer={primer} pusni={() => setPrimer((n) => n + 1)} />
      <Krai vlez={vlezVEvropa} />
      <DolnaLenta />
    </div>
  );
}
