import type { Viewport } from "next";
import "../na-zhivo.css";
import "./razgovor.css";
import { montserrat } from "../obshto";

/**
 * /na-zhivo/razgovor (чистият адрес е ivailopetev.com/razgovor) — зелената тема
 * на фунията (.nz + Montserrat), по модела на ../podaraci/layout.tsx.
 * Без UebinarSledene: проследяването на страницата остава точно каквото беше
 * (браузърният PageView + събитията при записване в RazgovorPicker).
 */
export const viewport: Viewport = {
  themeColor: "#123d24",
  colorScheme: "light",
};

export default function RazgovorLayout({ children }: { children: React.ReactNode }) {
  return <div className={`nz rz ${montserrat.variable}`}>{children}</div>;
}
