// Агентът: от чертежа и отговорите на човека до проекта в метри (чиста функция, без случайност).
// Помещенията и стените (по чертежа) → материалите на варианта → мебелите в мащаб → проверките.

import { KOTI_KASHTA, OTVORI } from "./danni";
import { chislo, kvm, metri, sm } from "./format";
import { r3, sglobiStai, sglobiSteni } from "./proekt-osnova";
import { sglobiVrati } from "./proekt-prostor";
import { izberi, sglobiMateriali } from "./proekt-materiali";
import { mx, sglobiBanya } from "./proekt-banya";
import { sglobiDnevna } from "./proekt-dnevna";
import { sglobiDrugiStai } from "./proekt-stai";
import type { Etiket, Kota, Proekt, ProektStaia, Proverka, Vhod } from "./tipove";

export function sglobiProekt(vhod: Vhod): Proekt {
  const stai = sglobiStai();
  const steni = sglobiSteni();
  const vrati = sglobiVrati(steni);
  const { izbor, marki } = izberi(vhod);
  const materiali = sglobiMateriali(vhod, izbor);
  const plochka = izbor.plochkiStena.razmer ?? { sh: 0.3, v: 0.6 };

  const banya = sglobiBanya(vhod.mivka, stai, steni, vrati, plochka);
  const dnevna = sglobiDnevna(vhod, stai.find((s) => s.id === "dnevna") as ProektStaia, steni, vrati);
  const drugi = sglobiDrugiStai(stai, steni, vrati);

  const proverki: Proverka[] = [...banya.proverki];
  // ламперията се брои в дъски от широчината на стената зад леглото
  const akcentVid = izbor.akcent.vid;
  if (akcentVid && akcentVid.tip === "lamperia" && drugi.akcentStena) {
    const dalzh = drugi.akcentStena.dalzh;
    const del = dalzh / akcentVid.sh;
    const n = Math.ceil(del - 1e-6);
    const tochno = Math.abs(del - Math.round(del)) < 1e-6;
    proverki.push({
      id: "lamperia",
      tekst: `Ламперия ${sm(akcentVid.sh)}: стена ${metri(dalzh)} ÷ ${metri(akcentVid.sh)} = ${tochno ? n : `${chislo(del, 1)} → ${n}`} дъски`,
      podrobno: "стената зад леглото в спалня 2",
      ok: true,
    });
  }
  proverki.push(...dnevna.proverki, ...drugi.proverki);

  // размерите на помещенията (по частите им) и етикетите
  const koti: Kota[] = [...banya.koti];
  const etiketi: Etiket[] = [...banya.etiketi];
  for (const s of stai) {
    if (s.id === "banya") continue;
    s.chasti.forEach((r, i) => {
      const w = r3(r.x1 - r.x0);
      const d = r3(r.y1 - r.y0);
      koti.push({ id: `${s.id}-${i}-sh`, a: [r.x0, r.y0], b: [r.x1, r.y0], z: 2.45, tekst: metri(w), grupa: "stai" });
      if (d >= 0.9) koti.push({ id: `${s.id}-${i}-d`, a: [r.x0, r.y0], b: [r.x0, r.y1], z: 2.45, tekst: metri(d), grupa: "stai" });
    });
    const r = s.r;
    const razmer = s.chasti.length > 1 ? kvm(s.plosht) : mx(r3(r.x1 - r.x0), r3(r.y1 - r.y0));
    etiketi.push({ id: `e-${s.id}`, tekst: `${s.ime} · ${razmer}`, poz: [r3((r.x0 + r.x1) / 2), r3((r.y0 + r.y1) / 2), 2.0], grupa: "stai" });
  }
  for (const k of KOTI_KASHTA) koti.push({ ...k, z: 0.05, grupa: "kashta" });

  const pod = izbor.pod.ime.split(" · ")[0];
  const kuche =
    vhod.kuche === "da"
      ? `Подът стана ${pod.charAt(0).toLowerCase()}${pod.slice(1)}${dnevna.kupichki ? `, купичките са ${dnevna.kupichki}` : ""}`
      : `${pod} в сухите помещения`;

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
    peralnyaVKilera: true,
    plosht,
  };
}
