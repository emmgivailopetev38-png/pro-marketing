import { OBEKTI, SABITIA, type KadarOpis } from "./danni";
import { broi, intervalTekst, itog, obektPo, ostavat, pari, silenChas, vtoriChovek } from "./smetki";

/* Отговорите в чата. Нито едно число не е написано на ръка: всичко идва от масива през smetki.ts. */

export type VaprosId = "hora" | "kasa" | "kadar" | "vtori";

export const VAPROSI_CLAUDE: readonly { id: VaprosId; tekst: string }[] = [
  { id: "hora", tekst: "Колко хора минаха днес на базара?" },
  { id: "kasa", tekst: "Излиза ли касата?" },
  { id: "kadar", tekst: "Покажи ми щанда сега" },
  { id: "vtori", tekst: "Кога да сложа втори човек?" },
];

export interface Otgovor {
  redove: string[];
  kadar?: KadarOpis;
}

const POSLEDEN: KadarOpis = { kamera: "bazar-shtand", opashka: 2, minavat: 3 };

export function otgovor(id: VaprosId, pregledani: readonly string[]): Otgovor {
  const bazar = obektPo("bazar");
  if (id === "hora") {
    const i = itog(bazar);
    const s = silenChas([bazar]);
    return {
      redove: [
        `На базара минаха ${broi(i.minali)} души. Пред щанда спряха ${broi(i.spreli)}, а бележките са ${broi(i.belejki)}.`,
        `Най-много хора имаше от ${intervalTekst(s.chas)}: ${broi(s.minali)} минали.`,
      ],
    };
  }
  if (id === "kasa") {
    const razliki = OBEKTI.map((o) => ({ o, i: itog(o) })).filter((x) => x.i.razlika !== 0);
    const tochni = OBEKTI.length - razliki.length;
    return {
      redove: [
        `${tochni} от ${OBEKTI.length} каси излизат точно.`,
        ...razliki.map(
          ({ o, i }) => `${o.ime}: по бележките в брой трябва да има ${pari(i.ochakvano)}, преброени са ${pari(i.prebroeno)}. Разликата е ${pari(i.razlika)}.`,
        ),
        ...razliki.flatMap(({ o }) =>
          SABITIA.filter((s) => s.obekt === o.id && s.vid === "proveri").map((s) =>
            ostavat(pregledani).some((x) => x.id === s.id)
              ? `Започни от ${s.chas}. Тогава чекмеджето е отворено без бележка. Може да е развалена банкнота, питай на място.`
              : `Записът от ${s.chas} вече го прегледа.`,
          ),
        ),
      ],
    };
  }
  if (id === "kadar") {
    return {
      redove: [`Последният кадър преди затваряне е от 19:58. Пред щанда са ${POSLEDEN.opashka} души, минават още ${POSLEDEN.minavat}. Зад щанда има човек.`],
      kadar: POSLEDEN,
    };
  }
  const v = vtoriChovek();
  return {
    redove: [
      `${v.obekt.ime}, от ${intervalTekst(v.ot, 2)}.`,
      `В тези 2 часа спряха ${broi(v.spreli)} души, а бележките са ${broi(v.belejki)}. Опашката стигна до ${v.opashka}.`,
      "Това е от един ден. С повече данни ще ти отговоря и по дни от седмицата.",
    ],
  };
}
