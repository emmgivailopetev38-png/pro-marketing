import { broi, chislo, evro } from "@/lib/viz/format";
import { nikoyNeDoyde, zhiviteDnes, type Dnes } from "./dnes";
import { duma, poNaGolyamo, slovomDni } from "./obshto";
import type { Pari } from "./pari";
import type { Tesnina } from "./reka";

export type Zaglavie = { vid: "tesnina" | "susha" | "chakat" | "nared" | "prazno"; tekst: string; pod: string[] };

/** От колко дни без лийд нататък се казва. */
export const SUSHA_OT = 2;

const TESNINI = [
  { ot: "контакта", nyama: "разговор" },
  { ot: "разговора", nyama: "среща" },
  { ot: "срещи", nyama: "оферта" },
];

/** Последната стъпка е отделно: след офертата има и отказали, и в преговори, затова не е „без отговор“. */
function tekstTesnina({ sled, spreni, predi }: Tesnina): string {
  const ot = `${chislo(spreni)} от ${chislo(predi)}`;
  const t = TESNINI[sled];
  return t ? `${ot} ${t.ot} още ${duma(spreni, "няма", "нямат")} ${t.nyama}` : `${ot} души с оферта още ${duma(spreni, "не е клиент", "не са клиенти")}`;
}

function zaDenya(d: Dnes): string {
  const dnes = zhiviteDnes(d);
  const n = dnes.length;
  if (!n) return d.dnes.length ? `${nikoyNeDoyde(d.dnes.length)}.` : "Днес няма срещи.";
  const sledva = dnes.find((s) => s.minutiDo >= 0);
  if (!sledva) return n === 1 ? "Срещата за днес мина." : `Днешните ${chislo(n)} срещи минаха.`;
  if (n === 1) return `Днес имаш среща в ${sledva.chas}.`;
  return dnes[0] === sledva ? `Днес имаш ${broi(n, "среща", "срещи")}, първата е в ${sledva.chas}.` : `Днес имаш ${broi(n, "среща", "срещи")}, следващата е в ${sledva.chas}.`;
}

function zaParite(p: Pari): string | null {
  const { mesec, polucheni, razhodi } = p.tozi;
  if (polucheni === 0 && razhodi === 0) return p.minal ? `За ${mesec} още няма записани плащания.` : null;
  if (razhodi > polucheni) return `${poNaGolyamo(mesec)} е на минус с ${evro(razhodi - polucheni)}.`;
  return `През ${mesec} са влезли ${evro(polucheni)}${p.minal ? `, при ${evro(p.minal.polucheni)} за целия ${p.minal.mesec}` : ""}.`;
}

/** Главното изречение на таблото: най-важното сега, по твърд ред и само от сметнати числа. */
export function narediZaglavie(v: {
  /** всички нови контакти за 30 дни: първата стъпка на реката */ kontakti30: number; tesnina: Tesnina | null;
  /** преди колко дни е дошъл последният лийд */ posleden: number | null;
  /** нови лийдове за последните 7 дни */ novi7: number;
  dnes: Dnes | null; pari: Pari | null;
}): Zaglavie {
  const chakat = v.dnes?.zaChuvane ?? 0;
  const susha = v.posleden !== null && v.posleden >= SUSHA_OT ? v.posleden : 0;
  const glavno = (): Omit<Zaglavie, "pod"> => {
    if (v.kontakti30 === 0) return { vid: "prazno", tekst: "Още няма нови контакти за последните 30 дни" };
    if (v.tesnina) return { vid: "tesnina", tekst: tekstTesnina(v.tesnina) };
    if (susha) return { vid: "susha", tekst: `${slovomDni(susha)} без нов лийд` };
    if (chakat > 0) return { vid: "chakat", tekst: `${chislo(chakat)} ${duma(chakat, "човек чака", "души чакат")} обаждане` };
    return { vid: "nared", tekst: v.novi7 > 0 ? `Всичко върви: ${chislo(v.novi7)} ${duma(v.novi7, "нов лийд", "нови лийда")} за 7 дни` : "Всичко върви: никой не чака обаждане" };
  };
  const g = glavno();
  const pod = [
    susha && g.vid === "tesnina" ? `${slovomDni(susha)} няма нов лийд.` : null,
    v.dnes ? zaDenya(v.dnes) : null,
    v.pari ? zaParite(v.pari) : null,
  ].filter((x): x is string => !!x);
  return { ...g, pod: pod.slice(0, 2) };
}
