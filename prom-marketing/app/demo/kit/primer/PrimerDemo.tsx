"use client";

import { useMemo, useState } from "react";
import { DemoStranica, OtchetChat, OtchetMini, useDen } from "@/components/demo-kit";
import { DANNI, FIRMA, denZa, smetni, type Speshni } from "./danni";
import { Nastroiki, Poseshtenia } from "./Ekrani";
import { Uau } from "./Uau";

/* Сглобката на примера: състоянието на демото и съдържанието на екраните. Редът на страницата е в комплекта. */

export function PrimerDemo() {
  const [firma, setFirma] = useState("");
  const [speshni, setSpeshni] = useState<Speshni>("ti");
  const [gotovi, setGotovi] = useState<string[]>([]);
  const [znae, setZnae] = useState(false);
  const sabitia = useMemo(() => denZa(firma.trim(), speshni), [firma, speshni]);
  const den = useDen(sabitia);
  const b = smetni(sabitia);

  const redove = [
    { ikona: "📞", tekst: `${b.obshto} обаждания, всички вдигнати. ${b.izvun} от тях извън работно време.` },
    { ikona: "📅", tekst: `${b.vlezli} посещения влязоха в графика на двата екипа.` },
    { ikona: "✅", tekst: gotovi.length ? `Екипите отбелязаха готови: ${gotovi.length}.` : "Екипите още не са отбелязали готово посещение." },
    { ikona: "👤", tekst: speshni === "ti" ? "Спешният случай в Лозенец дойде при теб." : "Спешния случай в Лозенец пое дежурният техник." },
    { ikona: "🎓", tekst: znae ? "Научих какво е „машина на тавана“. Благодаря!" : "Един въпрос не беше ясен. Чака те в „Посещенията“." },
  ];

  return (
    <DemoStranica
      danni={DANNI}
      tema="hladna"
      den={den}
      priOtnachalo={() => {
        setFirma("");
        setSpeshni("ti");
        setGotovi([]);
        setZnae(false);
      }}
      kartina={
        <OtchetMini
          ime={FIRMA}
          chas="сряда, 08:00"
          chisla={[
            { n: b.obshto, t: "обаждания вчера" },
            { n: b.vlezli, t: "влязоха в графика" },
            { n: b.predadeni, t: "стигнаха до човек" },
          ]}
        />
      }
      ekrani={{
        uau: <Uau den={den} firma={firma} />,
        poseshtenia: <Poseshtenia priNauchi={() => setZnae(true)} sabitia={sabitia} speshni={speshni} gotovi={gotovi} gotovo={(id) => setGotovi((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]))} />,
        otchet: <OtchetChat ime={firma || FIRMA} pod="08:00 · сряда, 13.01" pozdrav="Добро утро! Вчера, вторник:" redove={redove} />,
        nastroiki: <Nastroiki firma={firma} setFirma={setFirma} speshni={speshni} setSpeshni={setSpeshni} />,
      }}
    />
  );
}
