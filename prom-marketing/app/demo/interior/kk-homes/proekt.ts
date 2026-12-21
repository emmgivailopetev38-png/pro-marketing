// Агентът: от отговорите на човека до проекта в метри (чиста функция, без случайност).
// Стаите и стените → материалите на варианта → мебелите в мащаб → проверките.

import { OTVORI } from "./danni";
import { chislo, kvm, metri, sm } from "./format";
import { banyaPo, r3, sglobiStai, sglobiSteni } from "./proekt-osnova";
import { sglobiVrati } from "./proekt-prostor";
import { izberi, sglobiMateriali } from "./proekt-materiali";
import { mx, sglobiBanya } from "./proekt-banya";
import { sglobiDnevna } from "./proekt-dnevna";
import { sglobiDrugiStai } from "./proekt-stai";
import type { Etiket, Kota, Proekt, Proverka, Vhod } from "./tipove";

export function sglobiProekt(vhod: Vhod): Proekt {
  const b = banyaPo(vhod.banya);
  const stai = sglobiStai(b);
  const steni = sglobiSteni(stai);
  const vrati = sglobiVrati(steni);
  const { izbor, marki } = izberi(vhod);
  const materiali = sglobiMateriali(vhod, izbor);
  const plochka = izbor.plochkiStena.razmer ?? { sh: 0.3, v: 0.6 };

  const banya = sglobiBanya(b, stai, steni, vrati, plochka);
  const dnevna = sglobiDnevna(vhod, steni, vrati);
  const drugi = sglobiDrugiStai(steni, vrati);

  const proverki: Proverka[] = [...banya.proverki];
  // ламперията се брои в дъски от истинската дължина на стената
  const akcentVid = izbor.akcent.vid;
  const akcentS = drugi.akcentStena ? steni.find((s) => s.id === drugi.akcentStena?.stenaId) : undefined;
  if (akcentVid && akcentVid.tip === "lamperia" && akcentS) {
    const dalzh = r3(akcentS.os === "v" ? akcentS.r.y1 - akcentS.r.y0 : akcentS.r.x1 - akcentS.r.x0);
    const del = dalzh / akcentVid.sh;
    const n = Math.ceil(del - 1e-6);
    const tochno = Math.abs(del - Math.round(del)) < 1e-6;
    proverki.push({
      id: "lamperia",
      tekst: `Ламперия ${sm(akcentVid.sh)}: стена ${metri(dalzh)} ÷ ${metri(akcentVid.sh)} = ${tochno ? n : `${chislo(del, 1)} → ${n}`} дъски`,
      podrobno: "стената зад леглото в спалнята",
      ok: true,
    });
  }
  proverki.push(...dnevna.proverki, ...drugi.proverki);

  // размерите на стаите и етикетите им
  const koti: Kota[] = [...banya.koti];
  const etiketi: Etiket[] = [...banya.etiketi];
  for (const s of stai) {
    if (s.id === "banya") continue;
    const r = s.r;
    const w = r3(r.x1 - r.x0);
    const d = r3(r.y1 - r.y0);
    koti.push({ id: `${s.id}-sh`, a: [r.x0, r.y0], b: [r.x1, r.y0], z: 2.45, tekst: metri(w), grupa: "stai" });
    koti.push({ id: `${s.id}-d`, a: [r.x0, r.y0], b: [r.x0, r.y1], z: 2.45, tekst: metri(d), grupa: "stai" });
    const razmer = s.chasti.length > 1 ? kvm(s.plosht) : `${mx(w, d)}`;
    etiketi.push({ id: `e-${s.id}`, tekst: `${s.ime} · ${razmer}`, poz: [r3((r.x0 + r.x1) / 2), r3((r.y0 + r.y1) / 2), 2.0], grupa: "stai" });
  }

  const pod = izbor.pod.ime.split(" · ")[0];
  const kuche =
    vhod.kuche === "da"
      ? `Подът стана ${pod.charAt(0).toLowerCase()}${pod.slice(1)}${dnevna.kupichki ? `, купичките са ${dnevna.kupichki}` : ""}`
      : `${pod} в сухите стаи`;

  const plosht = r3(stai.reduce((a, s) => a + s.plosht, 0));
  return {
    vhod,
    stai,
    steni,
    otvori: OTVORI,
    mebeli: [...dnevna.mebeli, ...drugi.mebeli, ...banya.mebeli],
    materiali,
    akcentStena: drugi.akcentStena,
    koti,
    etiketi,
    proverki,
    popravki: [...banya.popravki, ...dnevna.popravki],
    belezhki: { gotvene: dnevna.gotvene, gosti: dnevna.gosti, kuche, banya: banya.belezhka, marki },
    peralnyaVKilera: banya.peralnyaVKilera,
    plosht,
  };
}
