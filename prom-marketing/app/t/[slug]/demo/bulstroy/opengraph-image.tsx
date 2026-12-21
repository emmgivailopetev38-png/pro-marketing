import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: запитване от сайта → готова оферта. Без лого, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Сайт с цени, оферти и поръчки за строителна фирма";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FON = "#f3f1ec";
const PANEL = "#ffffff";
const MASTILO = "#1d2430";
const ZELENO = "#c2410c";
const SIVO = "#5d6672";

const OBYAVI = [
  { t: "Демонтаж и фолио", k: "1 080 €" },
  { t: "Нови керемиди", k: "2 520 €" },
  { t: "Обшивка на 2 комина", k: "180 €" },
];

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "56px 64px", background: FON, color: MASTILO, fontFamily: "Noto Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", fontSize: 26, color: ZELENO, marginBottom: 18 }}>Строителство · Русе · демо</div>
          <div style={{ display: "flex", fontSize: 58, lineHeight: 1.08, letterSpacing: -1 }}>Запитване от сайта, оферта за минути</div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: SIVO, marginTop: 22 }}>Цени, оферти, поръчки и новата сграда</div>
          <div style={{ display: "flex", fontSize: 20, color: SIVO, marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 460, padding: 24, background: PANEL, borderRadius: 28, border: "2px solid #ddd6c8", boxShadow: `-14px 14px 0 ${ZELENO}` }}>
          <div style={{ display: "flex", fontSize: 22, color: SIVO, marginBottom: 14 }}>Оферта · покрив · примерно</div>
          {OBYAVI.map((o) => (
            <div key={o.t} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", marginBottom: 10, borderRadius: 12, background: FON, borderLeft: `6px solid ${ZELENO}` }}>
              <span style={{ fontSize: 24 }}>{o.t}</span>
              <span style={{ fontSize: 20, color: SIVO }}>{o.k}</span>
            </div>
          ))}
          <div style={{ display: "flex", fontSize: 24, color: "#fff", background: ZELENO, borderRadius: 999, padding: "8px 20px", marginTop: 8, alignSelf: "flex-start" }}>Готова за одобрение ✓</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
