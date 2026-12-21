/**
 * Знаците на фирмите като чиста геометрия — едни и същи пътища рисуват
 * знака в приложението (SVG), в PDF-а (react-pdf) и във фавиконата.
 *
 * ТИСОФТ НЕТ: ⚠️ ПРЕДЛОЖЕНИЕ — нямат публично лого (07.12.2026). Щит с пламък
 * и сигнални дъги в техните цветове; сменя се с тяхното лого за минута —
 * само пътищата тук.
 */

export type ZnakElement = {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
};

export type Znak = { viewBox: string; shirina: number; visochina: number; elementi: ZnakElement[] };

const SHTIT = "M32 2.5 L58.5 11.8 V32.5 C58.5 50.6 47.2 63 32 69.5 C16.8 63 5.5 50.6 5.5 32.5 V11.8 Z";

export function tisoftZnak(osnoven = "#0B2545", akcent = "#D62828"): Znak {
  return {
    viewBox: "0 0 64 72",
    shirina: 64,
    visochina: 72,
    elementi: [
      { d: SHTIT, fill: osnoven },
      // пламъкът
      {
        d: "M32 15.5 C34.2 22.5 42.5 27.2 42.5 38.6 C42.5 46.4 37.8 52 32 52 C26.2 52 21.5 46.4 21.5 38.6 C21.5 33.2 24.3 29.4 26.9 26.6 C27.1 30.6 28.7 33.4 30.9 34.4 C29.7 27.6 30.1 20.8 32 15.5 Z",
        fill: akcent,
      },
      {
        d: "M32 33.5 C34 37.3 37 39.4 37 43.6 C37 46.9 34.8 49.2 32 49.2 C29.2 49.2 27 46.9 27 43.8 C27 40.8 29 38.6 30.4 36.6 C30.7 38.7 31.5 40 32.4 40.4 C31.8 38.1 31.6 35.6 32 33.5 Z",
        fill: "#FFF4E8",
      },
      // сигналните дъги
      { d: "M19.42 30.83 A15 15 0 0 0 19.42 47.17", stroke: "#FFFFFF", strokeWidth: 2.4 },
      { d: "M14.81 27.84 A20.5 20.5 0 0 0 14.81 50.16", stroke: "#FFFFFF", strokeWidth: 2.4 },
      { d: "M44.58 30.83 A15 15 0 0 1 44.58 47.17", stroke: "#FFFFFF", strokeWidth: 2.4 },
      { d: "M49.19 27.84 A20.5 20.5 0 0 1 49.19 50.16", stroke: "#FFFFFF", strokeWidth: 2.4 },
    ],
  };
}

/** Неутралният знак на общото демо: щит с отметка — „тук стои логото ви“. */
export function neutralenZnak(osnoven = "#1F2937"): Znak {
  return {
    viewBox: "0 0 64 72",
    shirina: 64,
    visochina: 72,
    elementi: [
      { d: SHTIT, fill: osnoven },
      { d: "M20.5 37.5 L28.6 45.6 L44 30.2", stroke: "#FFFFFF", strokeWidth: 4.6 },
    ],
  };
}

export function znakNaFirma(f: { logo: "tisoft" | null; tema: { osnoven: string; akcent: string } }): Znak {
  return f.logo === "tisoft" ? tisoftZnak(f.tema.osnoven, f.tema.akcent) : neutralenZnak(f.tema.osnoven);
}

/** Целият знак като SVG текст (за фавиконата). */
export function znakSvgTekst(z: Znak): string {
  const el = z.elementi
    .map((e) =>
      e.stroke
        ? `<path d="${e.d}" fill="none" stroke="${e.stroke}" stroke-width="${e.strokeWidth ?? 2}" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<path d="${e.d}" fill="${e.fill ?? "#000"}"/>`
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${z.viewBox}">${el}</svg>`;
}

export function znakDataUrl(z: Znak): string {
  return `data:image/svg+xml,${encodeURIComponent(znakSvgTekst(z))}`;
}
