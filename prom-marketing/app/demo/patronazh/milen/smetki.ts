/* Сметките на демото: всичко се смята от KLIENTI + списъка с промени.
   Смениш ли нещо на едно място (обаждане, „Опитай сам“, настройка), числото се
   сменя навсякъде: маршрутите, кухнята, сутрешното съобщение и отчета. */

import {
  BELEZHKI_SKRITI,
  CEL,
  DIETI,
  DNES,
  KLIENTI,
  OBAZHDANIA_DEN,
  OPITAI,
  PREDADENI_DRUGI,
  SABITIA,
  SHOFYORI,
  UTRE,
  type Dieta,
  type Klient,
  type OpitVid,
  type PredavaPri,
  type Prichina,
  type Promyana,
  type Shofyor,
} from "./danni";

export type Red = {
  k: Klient;
  shofyor: Shofyor;
  adres: string;
  belezhki: string[];
  aktiven: boolean;
  /** Промени по човека от днес (за телефона на шофьора). */
  etiketi: string[];
};

const nula = (): Record<Dieta, number> => ({ obshto: 0, diabet: 0, yazva: 0, hipertonia: 0 });

/** Невидимите клиенти: целта минус видимите (за да е 300 общо в началото). */
const SKRITI: Record<Shofyor, Record<Dieta, number>> = (() => {
  const r = { angel: { ...CEL.angel }, hristo: { ...CEL.hristo }, dimo: { ...CEL.dimo } };
  for (const k of KLIENTI) r[k.shofyor][k.dieta] -= 1;
  return r;
})();

/** Състоянието на всеки видим клиент за даден ден от декември. */
export function klientiZa(promeni: Promyana[], den: number): Red[] {
  const novi = promeni.flatMap((p) => (p.vid === "nov" ? [p] : []));
  const vsichki = [...KLIENTI, ...novi.map((n) => n.klient)];
  return vsichki.map((k) => {
    const r: Red = { k, shofyor: k.shofyor, adres: k.adres, belezhki: k.belezhka ? [k.belezhka] : [], aktiven: true, etiketi: [] };
    for (const p of promeni) {
      if (p.vid === "nov") {
        if (p.klient.id !== k.id) continue;
        r.aktiven = den >= p.ot;
        r.etiketi.push("нов · от утре");
        continue;
      }
      if (p.klient !== k.id) continue;
      if (p.vid === "otpisan") {
        if (den >= p.ot) r.aktiven = false;
        r.etiketi.push(p.prichina === "pochinal" ? "отписан" : "отказал се");
      } else if (p.vid === "spira") {
        if (den >= p.ot && den <= p.do) r.aktiven = false;
        r.etiketi.push(`спира ${p.ot}–${p.do}.12 · ${PRICHINI[p.prichina]}`);
      } else if (p.vid === "premestvane") {
        if (den >= p.ot && den <= p.do) {
          r.shofyor = p.kam;
          r.adres = p.adres;
        }
        r.etiketi.push(`от ${p.ot}.12 при ${SHOFYORI.find((s) => s.id === p.kam)?.ime}`);
      } else if (p.vid === "belezhka") {
        if (!r.belezhki.includes(p.belezhka)) r.belezhki.push(p.belezhka);
        r.etiketi.push(`ново: ${p.belezhka}`);
      } else if (p.vid === "adres") {
        r.adres = p.adres;
        r.etiketi.push(`нов адрес: ${p.adres}`);
      }
    }
    return r;
  });
}

export type Broevi = {
  obshto: number;
  dieti: Record<Dieta, number>;
  shofyori: Record<Shofyor, number>;
  belezhki: Record<string, number>;
};

export function broevi(promeni: Promyana[], den: number): Broevi {
  const shofyori: Record<Shofyor, number> = { angel: 0, hristo: 0, dimo: 0 };
  const dieti = nula();
  for (const s of SHOFYORI) {
    for (const d of DIETI) {
      shofyori[s.id] += SKRITI[s.id][d.id];
      dieti[d.id] += SKRITI[s.id][d.id];
    }
  }
  const belezhki: Record<string, number> = { ...BELEZHKI_SKRITI };
  for (const r of klientiZa(promeni, den)) {
    if (!r.aktiven) continue;
    shofyori[r.shofyor] += 1;
    dieti[r.k.dieta] += 1;
    for (const b of r.belezhki) if (b in belezhki) belezhki[b] += 1;
  }
  const obshto = shofyori.angel + shofyori.hristo + shofyori.dimo;
  return { obshto, dieti, shofyori, belezhki };
}

export const PRICHINI: Record<Prichina, string> = {
  pochinal: "починал",
  bolnica: "болница",
  gosti: "гости за празниците",
  premestil: "преместил се",
  kachestvo: "качество на храната",
  drugo: "друго",
};

export const PREDAVA: { id: PredavaPri; ime: string; zaklyucheno?: boolean }[] = [
  { id: "oplakvane", ime: "оплакване от храната" },
  { id: "pochinal", ime: "починал клиент" },
  { id: "alergia", ime: "нов клиент с алергия" },
  { id: "nesiguren", ime: "когато не е сигурен" },
  { id: "chovek", ime: "всеки, който поиска човек", zaklyucheno: true },
];

export type Predava = Record<PredavaPri, boolean>;
export const PREDAVA_NACHALO: Predava = { oplakvane: true, pochinal: true, alergia: true, nesiguren: true, chovek: true };

/** Обобщението на деня: от показаните обаждания, „Опитай сам“ и настройките. */
export function denObobshtenie(hodove: number, opiti: number, predava: Predava) {
  const pokazani = SABITIA.slice(0, hodove);
  const predadeni = PREDADENI_DRUGI + pokazani.filter((s) => s.predadeno && predava[s.predadeno.pri]).length;
  const obazhdania = OBAZHDANIA_DEN + opiti;
  return { obazhdania, predadeni, sami: obazhdania - predadeni };
}

/** Сутрешното съобщение за вторник, 22.12 (утре в симулацията). */
export function sutrin(promeni: Promyana[], hodove: number, opiti: number, predava: Predava) {
  const b = broevi(promeni, UTRE);
  const d = denObobshtenie(hodove, opiti, predava);
  return { b, d };
}

/* ---------- Кухнята ---------- */

export const MENU_UTRE: { yastie: string; dieti: Record<Dieta, string> }[] = [
  {
    yastie: "Супа",
    dieti: { obshto: "Пилешка супа", diabet: "Пилешка супа без застройка", yazva: "Крем супа от тиквички", hipertonia: "Пилешка супа без сол" },
  },
  {
    yastie: "Основно",
    dieti: { obshto: "Свинско с ориз", diabet: "Свинско със зеленчуци", yazva: "Кюфтета на пара с пюре", hipertonia: "Свинско с ориз, без сол" },
  },
  {
    yastie: "Десерт",
    dieti: { obshto: "Мляко с ориз", diabet: "Печена ябълка без захар", yazva: "Мляко с ориз", hipertonia: "Печена ябълка" },
  },
];

/** Килограми за седмицата на една порция от менюто (примерно меню). */
export const METRO: { id: string; ime: string; kgNaPorcia: number }[] = [
  { id: "svinsko", ime: "Свинско плешка", kgNaPorcia: 0.495 },
  { id: "pileshko", ime: "Пилешко филе", kgNaPorcia: 0.62 },
  { id: "kartofi", ime: "Картофи", kgNaPorcia: 1.18 },
  { id: "oriz", ime: "Ориз", kgNaPorcia: 0.21 },
  { id: "morkovi", ime: "Моркови", kgNaPorcia: 0.34 },
  { id: "tikvichki", ime: "Тиквички", kgNaPorcia: 0.27 },
  { id: "mlyako", ime: "Прясно мляко (л)", kgNaPorcia: 0.73 },
  { id: "yabalki", ime: "Ябълки", kgNaPorcia: 0.44 },
];

export const kg = (porcii: number, naPorcia: number) => Math.round(porcii * naPorcia);

/* ---------- Дневниците ---------- */

export type Hladilnik = { id: string; ime: string; norma: string; min: number; max: number; stoinost?: number };

export const HLADILNICI: Hladilnik[] = [
  { id: "h1", ime: "Камера месо", norma: "0–4 °C", min: 0, max: 4, stoinost: 2.1 },
  { id: "h2", ime: "Камера зеленчуци", norma: "2–6 °C", min: 2, max: 6, stoinost: 4.4 },
  { id: "h3", ime: "Хладилник млечни 1", norma: "0–4 °C", min: 0, max: 4, stoinost: 3.2 },
  { id: "h4", ime: "Хладилник млечни 2", norma: "0–4 °C", min: 0, max: 4, stoinost: 2.8 },
  { id: "h5", ime: "Хладилник млечни 3", norma: "0–4 °C", min: 0, max: 4, stoinost: 7.8 },
  { id: "h6", ime: "Фризер 1", norma: "до −18 °C", min: -40, max: -18, stoinost: -19.5 },
  { id: "h7", ime: "Фризер 2", norma: "до −18 °C", min: -40, max: -18, stoinost: -21 },
  { id: "h8", ime: "Фризер 3", norma: "до −18 °C", min: -40, max: -18, stoinost: -18.6 },
  { id: "h9", ime: "Витрина готова храна", norma: "0–4 °C", min: 0, max: 4, stoinost: 3.6 },
  { id: "h10", ime: "Хладилник яйца", norma: "0–8 °C", min: 0, max: 8, stoinost: 5.1 },
  { id: "h11", ime: "Хладилник сосове", norma: "0–4 °C", min: 0, max: 4, stoinost: 1.9 },
  { id: "h12", ime: "Камера полуфабрикати", norma: "0–4 °C", min: 0, max: 4, stoinost: 3.4 },
  { id: "h13", ime: "Хладилник десерти", norma: "0–4 °C", min: 0, max: 4, stoinost: 2.5 },
  { id: "h14", ime: "Кухня 2 · хладилник 1", norma: "0–4 °C", min: 0, max: 4, stoinost: 3.9 },
  { id: "h15", ime: "Кухня 2 · хладилник 2", norma: "0–4 °C", min: 0, max: 4, stoinost: 2.2 },
  { id: "h16", ime: "Кухня 2 · фризер", norma: "до −18 °C", min: -40, max: -18 },
  { id: "h17", ime: "Кухня 2 · камера", norma: "0–4 °C", min: 0, max: 4 },
];

/** Бутоните за бързо въвеждане (2 натискания: хладилник, после стойност). */
export const BARZI: Record<string, number[]> = {
  "0–4 °C": [2.4, 3.1, 3.8],
  "до −18 °C": [-18.4, -19.2, -20.5],
};

/* ---------- Месечният отчет ---------- */

export const MESEC = {
  porciiNoemvri: 9640,
  porciiDekemvri: 9287,
  noviBaza: 22,
  otpisaniBaza: { gosti: 13, bolnica: 5, pochinal: 2, premestil: 2, kachestvo: 2, drugo: 3 } as Record<Prichina, number>,
};

export function mesechen(promeni: Promyana[]) {
  const prichini = { ...MESEC.otpisaniBaza };
  let novi = MESEC.noviBaza;
  for (const p of promeni) {
    if (p.vid === "nov") novi += 1;
    if (p.vid === "otpisan" || p.vid === "spira") prichini[p.prichina] += 1;
  }
  const otpisani = Object.values(prichini).reduce((a, x) => a + x, 0);
  return { novi, prichini, otpisani };
}

export const DNES_DEN = DNES;

/** „Опитай сам“: промяната, която записва асистентът. */
export function opitPromyana(klient: string, vid: OpitVid): Promyana | null {
  const o = OPITAI.find((x) => x.id === klient);
  if (!o) return null;
  if (vid === "bolnica") return { vid: "spira", klient, ot: UTRE, do: UTRE + 2, prichina: "bolnica" };
  if (vid === "spira") return { vid: "spira", klient, ot: UTRE, do: 31, prichina: "drugo" };
  return { vid: "premestvane", klient, kam: o.kam, adres: o.adres, ot: UTRE, do: 99 };
}
