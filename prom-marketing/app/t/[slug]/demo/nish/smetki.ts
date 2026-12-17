import { SABITIA, SEDMICA, SPECIALISTI, ZAPISI, denDalgo, usluga, type SpecId, type UslugaId, type Zapis } from "./danni";

/* Всичко се смята от ZAPISI (+ опитите Ви): броячите, свободните часове, отчетът. */

export const min = (chas: string) => {
  const [h, m] = chas.split(":").map(Number);
  return h * 60 + m;
};
export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export type Napomnyane = "den" | "2ch";
export type Nastroiki = { online: Record<UslugaId, boolean>; dalzh: Record<UslugaId, number>; napomnyane: Napomnyane };

export const NASTROIKI_NACHALO: Nastroiki = {
  online: { pediatar: true, karmene: true, masazh: true, pluvane: true, logoped: true, psiholog: true },
  dalzh: { pediatar: 30, karmene: 60, masazh: 30, pluvane: 30, logoped: 45, psiholog: 60 },
  napomnyane: "den",
};

/** Докъде е стигнал денят: най-късният край на показаните събития. */
export function doKade(hodove: number): number {
  return SABITIA.slice(0, hodove).reduce((m, s) => Math.max(m, min(s.do)), -1);
}

/** Часовете, които в момента стоят в графика (без отменените). */
export function aktivni(hodove: number, opiti: Zapis[]): Zapis[] {
  const doM = doKade(hodove);
  const vidim = (z: Zapis) => {
    if (z.otmenen) return false;
    if (z.otmenenPri !== undefined && hodove > z.otmenenPri) return false;
    if (z.sabitie !== undefined) return hodove > z.sabitie;
    if (z.zapisanoV) return min(z.zapisanoV) <= doM;
    return true;
  };
  return [...ZAPISI.filter(vidim), ...opiti];
}

/** Записаните днес, които вече се виждат (новото е отгоре). */
export function zapisaniDnes(hodove: number, opiti: Zapis[]): Zapis[] {
  const doM = doKade(hodove);
  const dnes = ZAPISI.filter((z) => z.zapisanoV && (z.sabitie !== undefined ? hodove > z.sabitie : min(z.zapisanoV) <= doM));
  dnes.sort((a, b) => min(b.zapisanoV!) - min(a.zapisanoV!));
  return [...[...opiti].reverse(), ...dnes];
}

export function broyachi(hodove: number, opiti: Zapis[]) {
  const dnes = zapisaniDnes(hodove, opiti);
  const sled = dnes.filter((z) => z.zapisanoV && min(z.zapisanoV) >= min("18:30")).length;
  const otmeneniDnes = ZAPISI.filter((z) => z.otmenenPri !== undefined && hodove > z.otmenenPri).length;
  const zapalneniDnes = dnes.filter((z) => z.otChakashti).length;
  return { dnes: dnes.length, sled1830: sled, otmeneni: otmeneniDnes, zapalneni: zapalneniDnes, prekasvania: 0 };
}

export const VSICHKI_SABITIA = SABITIA.length;

/** Свободните часове за услуга в ден, смятани от графика (и от продължителността в Настройки). */
export function svobodni(u: UslugaId, den: number, dalzh: number, zaeti: Zapis[], otMin = -1): { chas: string; spec: SpecId }[] {
  const r = new Map<string, SpecId>();
  for (const sid of usluga(u).specove) {
    const s = SPECIALISTI.find((x) => x.id === sid)!;
    const rab = s.rabota[den];
    if (!rab) continue;
    const zaetiTuk = zaeti.filter((z) => z.spec === sid && z.den === den).map((z) => [min(z.chas), min(z.chas) + z.dalzh]);
    for (let t = min(rab[0]); t + dalzh <= min(rab[1]); t += dalzh) {
      if (t <= otMin) continue;
      if (zaetiTuk.some(([a, b]) => t < b && a < t + dalzh)) continue;
      const k = hhmm(t);
      if (!r.has(k)) r.set(k, sid);
    }
  }
  return [...r.entries()].sort((a, b) => min(a[0]) - min(b[0])).map(([chas, spec]) => ({ chas, spec }));
}

/** Кога идва напомнянето, като ред в потвърждението. */
export function napomnyaneTekst(z: Pick<Zapis, "den">, n: Napomnyane, denNaSimulacia = 0) {
  if (n === "2ch") return "Ще Ви напомним 2 часа преди часа.";
  if (z.den === denNaSimulacia) return "";
  return "Ще Ви напомним предния ден в 18:00.";
}

/** Потвърждението, което родителят получава (като съобщение във Viber). */
export function potvarzhdenie(z: Zapis, n: Napomnyane) {
  const u = usluga(z.usluga);
  const nap = napomnyaneTekst(z, n);
  return `Часът Ви е запазен: ${u.ime}, ${denDalgo(z.den)}, ${z.chas}. Център за детско здраве „Ниш“, ул. „Ниш“ 32. Ако не можете да дойдете, сменете часа тук.${nap ? ` ${nap}` : ""}`;
}

/** Утрешният ден (вт 12.01): колко семейства, колко напомняния, колко потвърдиха. */
export function utre(zaeti: Zapis[]) {
  const z = zaeti.filter((x) => x.den === 1);
  return { semeistva: z.length, potvardili: z.filter((x) => x.status === "potvarden").length };
}

export function napomnyaniaRed(zaeti: Zapis[], n: Napomnyane) {
  const u = utre(zaeti);
  return n === "den"
    ? `Утре имат час ${u.semeistva} семейства. Напомнянията тръгнаха, ${u.potvardili} вече потвърдиха.`
    : `Утре имат час ${u.semeistva} семейства. Напомнянията тръгват 2 часа преди всеки час.`;
}

/** Целият ден е минал: обобщението (23 · 9 · 1 → 1 · 0) и пълният график. */
export const celiyDen = (opiti: Zapis[]) => aktivni(SABITIA.length, opiti);

export const GRUPI: { ime: string; specove: SpecId[] }[] = [
  { ime: "Педиатри", specove: ["ped1", "ped2"] },
  { ime: "Кърмене", specove: ["karm"] },
  { ime: "Масаж", specove: ["masazh"] },
  { ime: "Логопед", specove: ["logo"] },
  { ime: "Психолог", specove: ["psih"] },
  { ime: "Плуване", specove: ["pluv"] },
];

/** Отчетът в понеделник, 18.01, за седмицата 11–16.01. */
export function sedmica(opiti: Zapis[]) {
  const vse = celiyDen(opiti).filter((z) => SEDMICA.includes(z.den));
  const otmeneni = ZAPISI.filter((z) => SEDMICA.includes(z.den) && (z.otmenen || z.otmenenPri !== undefined)).length;
  return {
    obshto: vse.length,
    poGrupi: GRUPI.map((g) => ({ ime: g.ime, n: vse.filter((z) => g.specove.includes(z.spec)).length })),
    novi: vse.filter((z) => z.novo).length,
    otmeneni,
    zapalneni: vse.filter((z) => z.otChakashti).length,
    facebook: vse.filter((z) => z.iztochnik === "facebook").length,
    napomnyania: vse.length,
    potvardeni: vse.filter((z) => z.status === "potvarden").length,
    sled1830: ZAPISI.filter((z) => z.zapisanoV && min(z.zapisanoV) >= min("18:30")).length,
    opiti: opiti.length,
  };
}

/** Колко часа за деня има всеки специалист (за малката картинка на графика). */
export function denPoSpec(zaeti: Zapis[], den: number) {
  return SPECIALISTI.filter((s) => s.rabota[den]).map((s) => ({
    s,
    chasove: zaeti.filter((z) => z.spec === s.id && z.den === den).sort((a, b) => min(a.chas) - min(b.chas)),
  }));
}
