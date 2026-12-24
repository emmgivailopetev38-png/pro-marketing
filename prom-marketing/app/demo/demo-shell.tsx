import { Exo_2, Manrope, JetBrains_Mono } from "next/font/google";

/* Шрифтовете и цветовете на демотата: общи за /demo и за версията на търговец (/t/<slug>/demo/<бранш>).
   preload: false (24.12.2026, скорост): Turbopack слива CSS-а на всички демота и /demo предзареждаше
   24 шрифта (676 KB). Шрифтът на таблото идва миг по-късно (display: swap), видът е същият. */
const display = Exo_2({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700", "800"],
  variable: "--d-display",
  display: "swap",
  preload: false,
});

const body = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--d-body",
  display: "swap",
  preload: false,
});

const mono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "700"],
  variable: "--d-mono",
  display: "swap",
  preload: false,
});

export function DemoShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${display.variable} ${body.variable} ${mono.variable}`}
      style={
        {
          "--d-bg": "#04060d",
          "--d-bg2": "#070c18",
          "--d-panel": "rgba(13, 21, 38, 0.72)",
          "--d-panel-solid": "#0a1120",
          "--d-line": "rgba(120, 165, 220, 0.14)",
          "--d-line-bright": "rgba(34, 211, 238, 0.4)",
          "--d-cyan": "#22d3ee",
          "--d-sky": "#38bdf8",
          "--d-blue": "#3b82f6",
          "--d-violet": "#8b5cf6",
          "--d-pink": "#ec4899",
          "--d-emerald": "#34d399",
          "--d-amber": "#fbbf24",
          "--d-gold": "#f5c542",
          "--d-red": "#fb7185",
          "--d-text": "#eaf4ff",
          "--d-dim": "#90a6c4",
          "--d-faint": "#566984",
          background: "#04060d",
          color: "#eaf4ff",
          minHeight: "100vh",
          fontFamily: "var(--d-body), system-ui, sans-serif",
          overflowX: "hidden",
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}
