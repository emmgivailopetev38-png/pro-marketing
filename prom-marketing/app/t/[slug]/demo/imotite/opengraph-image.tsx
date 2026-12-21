import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: обявите на агенцията в собствен сайт, подредени.
   Без лого, без цени, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Обявите на агенцията в собствен сайт";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FON = "#f6f3ec";
const PANEL = "#ffffff";
const MASTILO = "#16263a";
const ZELENO = "#0e6b5c";
const SIVO = "#5d6672";

const OBYAVI = [
  { t: "Двустаен в Центъра", k: "Продажба" },
  { t: "Къща с двор", k: "Продажба" },
  { t: "Тристаен под наем", k: "Наем" },
];

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "56px 64px", background: FON, color: MASTILO, fontFamily: "Noto Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", fontSize: 26, color: ZELENO, marginBottom: 18 }}>Имоти · Русе · демо</div>
          <div style={{ display: "flex", fontSize: 58, lineHeight: 1.08, letterSpacing: -1 }}>Всяка обява в собствения Ви сайт</div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: SIVO, marginTop: 22 }}>И пред хората в Русе още същия ден</div>
          <div style={{ display: "flex", fontSize: 20, color: SIVO, marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 460, padding: 24, background: PANEL, borderRadius: 28, border: "2px solid #ddd6c8", boxShadow: `-14px 14px 0 ${ZELENO}` }}>
          <div style={{ display: "flex", fontSize: 22, color: SIVO, marginBottom: 14 }}>Сайтът · всички обяви</div>
          {OBYAVI.map((o) => (
            <div key={o.t} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", marginBottom: 10, borderRadius: 12, background: FON, borderLeft: `6px solid ${ZELENO}` }}>
              <span style={{ fontSize: 24 }}>{o.t}</span>
              <span style={{ fontSize: 20, color: SIVO }}>{o.k}</span>
            </div>
          ))}
          <div style={{ display: "flex", fontSize: 24, color: "#fff", background: ZELENO, borderRadius: 999, padding: "8px 20px", marginTop: 8, alignSelf: "flex-start" }}>В сайта · Facebook · Instagram</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
