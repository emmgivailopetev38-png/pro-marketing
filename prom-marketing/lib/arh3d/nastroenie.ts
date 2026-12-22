// Светлината на всеки стил. A: ясна сутрин. B: късен следобед, тихо и контрастно.
// C: златен час. Числата са физически свързани: слънцето и небето осветяват
// и сцената, и светлинния обем, затова стаите си остават в баланс.

export type Nastroenie = {
  ekspOtvoreno: number; // отгоре (без таван)
  celVatre: number; // колко светла да е стаята при разходка
  slance: string;
  slanceSila: number;
  slanceVatre: number;
  visochina: number; // градуси над хоризонта
  visochinaVatre: number;
  nebe: [number, number, number];
  lampa: [number, number, number];
  lampaSila: number;
  fon: string; // студиото зад макета
  nebeGore: string;
  nebeDolu: string;
};

export const NASTROENIYA: Record<"A" | "B" | "C", Nastroenie> = {
  A: {
    ekspOtvoreno: 0.8,
    celVatre: 2.1,
    slance: "#fff1dc",
    slanceSila: 3.4,
    slanceVatre: 4.6,
    visochina: 50,
    visochinaVatre: 38,
    nebe: [0.78, 0.85, 0.95],
    lampa: [1, 0.82, 0.6],
    lampaSila: 0.35,
    fon: "#e4e1db",
    nebeGore: "#9fc0dc",
    nebeDolu: "#eef2f2",
  },
  B: {
    ekspOtvoreno: 0.8,
    celVatre: 1.55,
    slance: "#ffdcb0",
    slanceSila: 3.6,
    slanceVatre: 3.2,
    visochina: 42,
    visochinaVatre: 28,
    nebe: [0.66, 0.72, 0.84],
    lampa: [1, 0.74, 0.47],
    lampaSila: 1.1,
    fon: "#d3cfc8",
    nebeGore: "#8ea6bf",
    nebeDolu: "#ecdfcd",
  },
  C: {
    ekspOtvoreno: 0.76,
    celVatre: 1.95,
    slance: "#ffd3a0",
    slanceSila: 3.9,
    slanceVatre: 5.2,
    visochina: 44,
    visochinaVatre: 30,
    nebe: [0.82, 0.8, 0.82],
    lampa: [1, 0.76, 0.5],
    lampaSila: 0.7,
    fon: "#e6dccd",
    nebeGore: "#a9c0d2",
    nebeDolu: "#f6e6cf",
  },
};
