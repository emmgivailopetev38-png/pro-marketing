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
          /* 24.12.2026: демотата минаха в зелената гама на сайта (app/v2/zeleno.css). Тези
             променливи ги четат само таблото (demo-hub.tsx) и браншовите демота
             (vertical-demo.tsx). Личните демота под /demo имат свои цветове. */
          "--d-bg": "#f0f7f1",
          "--d-bg2": "#ffffff",
          "--d-panel": "#ffffff",
          "--d-panel-solid": "#ffffff",
          "--d-line": "#cfe5d3",
          "--d-line-bright": "#8fbf9c",
          "--d-cyan": "#17693a",
          "--d-sky": "#17693a",
          "--d-blue": "#17693a",
          "--d-violet": "#0f4d2a",
          "--d-pink": "#0f4d2a",
          "--d-emerald": "#17693a",
          "--d-amber": "#8a5a00",
          "--d-gold": "#0f4d2a",
          "--d-red": "#8a5a00",
          "--d-text": "#1c1917",
          "--d-dim": "#3f3b38",
          "--d-faint": "#57534e",
          /* Фонът и цветът на самата обвивка остават: личните демота под /demo ги наследяват,
             а таблото и браншовите демота си задават свои. */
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
