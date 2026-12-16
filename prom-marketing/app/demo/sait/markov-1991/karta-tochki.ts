/* Пътят Видин – Монтана – София, схематично (приблизителни координати на селищата по пътя). */
export type Tochka = { ime: string; lat: number; lng: number; nash?: "magazin" | "blagovo" | "sofia" };

export const PAT: Tochka[] = [
  { ime: "Видин", lat: 43.99, lng: 22.875 },
  { ime: "Димово", lat: 43.742, lng: 22.727 },
  { ime: "Ружинци", lat: 43.62, lng: 22.83 },
  { ime: "Студено буче", lat: 43.4585, lng: 23.1907, nash: "magazin" },
  { ime: "Монтана", lat: 43.4125, lng: 23.225 },
  { ime: "Благово", lat: 43.3523, lng: 23.2176, nash: "blagovo" },
  { ime: "Берковица", lat: 43.2366, lng: 23.1255 },
  { ime: "Петрохан", lat: 43.118, lng: 23.13 },
  { ime: "Костинброд", lat: 42.817, lng: 23.215 },
  { ime: "София", lat: 42.677, lng: 23.2855, nash: "sofia" },
];

/** В SVG: ширината на градус дължина е cos(43,4°) ≈ 0,727 от тази на ширината. */
export function svg(lat: number, lng: number) {
  const k = 300;
  return { x: 40 + (lng - 22.6) * k * 0.727, y: 30 + (44.05 - lat) * k };
}
