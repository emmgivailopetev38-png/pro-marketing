import {
  BUKVI, CHASOVE, DNI, IMENA_ZAETI, KLIENTI, MAJSTORI, SALONI, USLUGI_ZAETI, ZAETOST,
  type ChipId, type DenId, type MajstorId, type SalonId, type UslugaId,
} from "./danni";

export type Ton = "ti" | "vie";
export type Zaet = { klient: string; usluga: UslugaId; kak: "staro" | "ai" | "izchakvane" };
export type Grafik = Record<string, Zaet>;
export type Slot = { den: DenId; majstor: MajstorId; chas: number };
export type Plan = { chip: ChipId; slot?: Slot; svobodni?: number[]; broi?: number };

export const klyuch = (den: DenId, majstor: MajstorId, chas: number) => `${den}|${majstor}|${chas}`;
export const otKlyuch = (k: string): Slot => {
  const [den, majstor, chas] = k.split("|");
  return { den: den as DenId, majstor: majstor as MajstorId, chas: Number(chas) };
};
export const majstorPo = (id: MajstorId) => MAJSTORI.find((m) => m.id === id) ?? MAJSTORI[0];
export const salonPo = (id: SalonId) => SALONI.find((s) => s.id === id) ?? SALONI[0];
export const salonNaMajstor = (id: MajstorId) => salonPo(majstorPo(id).salon);
export const chasTekst = (c: number) => `${c}:00`;

/* Началният график: низовете от danni, с примерни имена на клиенти. */
export function nachalenGrafik(): Grafik {
  const g: Grafik = {};
  let i = 0;
  for (const d of DNI) {
    for (const m of MAJSTORI) {
      ZAETOST[d.id][m.id].split("").forEach((c, idx) => {
        if (c !== "x") return;
        const ime = `${IMENA_ZAETI[i % IMENA_ZAETI.length]} ${BUKVI[(i * 7 + Math.floor(i / 20)) % BUKVI.length]}.`;
        g[klyuch(d.id, m.id, CHASOVE[idx])] = { klient: ime, usluga: USLUGI_ZAETI[i % USLUGI_ZAETI.length], kak: "staro" };
        i += 1;
      });
    }
  }
  for (const k of KLIENTI) {
    if (!k.sledvasht) continue;
    const key = klyuch(k.sledvasht.den, k.sledvasht.majstor, k.sledvasht.chas);
    if (g[key]) g[key] = { klient: k.ime, usluga: k.usluga, kak: "staro" };
  }
  return g;
}

export const svobodniNaMajstor = (g: Grafik, den: DenId, m: MajstorId) =>
  CHASOVE.filter((c) => !g[klyuch(den, m, c)]);

export function broiSvobodni(g: Grafik, den: DenId, salon: SalonId, otChas = 0) {
  let n = 0;
  for (const m of MAJSTORI) {
    if (m.salon !== salon) continue;
    n += svobodniNaMajstor(g, den, m.id).filter((c) => c >= otChas).length;
  }
  return n;
}

/* Най-ранният свободен час: първо по час, после по реда на майсторите. */
export function parviSvoboden(g: Grafik, den: DenId, majstori?: MajstorId[], otChas = 0): Slot | undefined {
  const spisak = majstori ?? MAJSTORI.map((m) => m.id);
  for (const chas of CHASOVE) {
    if (chas < otChas) continue;
    for (const majstor of spisak) {
      if (!g[klyuch(den, majstor, chas)]) return { den, majstor, chas };
    }
  }
  return undefined;
}

export function planirai(chip: ChipId, g: Grafik): Plan {
  if (chip === "nasko") {
    const sv = svobodniNaMajstor(g, "sry", "nasko").filter((c) => c >= 18);
    return { chip, svobodni: sv, slot: sv.length ? { den: "sry", majstor: "nasko", chas: sv[0] } : undefined };
  }
  if (chip === "kombo") return { chip, slot: parviSvoboden(g, "sry") };
  if (chip === "citypark") return { chip, broi: broiSvobodni(g, "sry", "citypark") };
  return { chip };
}

export const usluga4 = (chip: ChipId): UslugaId => (chip === "kombo" ? "kombo" : "mazhko");

export function sloveSvobodni(n: number) {
  return n === 1 ? "1 свободен час" : `${n} свободни часа`;
}
