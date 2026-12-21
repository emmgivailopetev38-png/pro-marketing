import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: 8 седмици, черно, бяло и червено. Без цена. */

export const alt = "Обучението по AI за GRIT Barber Studio: 8 седмици, всяка със задача за GRIT";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const R = "#e30613";

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const tochki = [1, 2, 3, 4, 5, 6, 7, 8];
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 70px", background: "#0a0a0a", color: "#f4f1ea", fontFamily: "Noto Sans", borderBottom: `16px solid ${R}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", fontSize: 54, letterSpacing: 10 }}>GRIT</div>
        <div style={{ display: "flex", fontSize: 24, padding: "8px 20px", border: "2px solid #f4f1ea" }}>Примерна програма</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 30, color: "#ff5a52", letterSpacing: 4 }}>ОБУЧЕНИЕТО ПО AI</div>
        <div style={{ display: "flex", fontSize: 84, lineHeight: 1.04, marginTop: 14 }}>8 седмици. Всяка със задача за GRIT.</div>
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        {tochki.map((n) => (
          <div key={n} style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 58, height: 58, background: n <= 3 ? R : "#0a0a0a", border: `4px solid ${n <= 3 ? R : "#555"}`, fontSize: 28 }}>{n}</div>
            {n < 8 ? <div style={{ display: "flex", width: 46, height: 4, background: "#555" }} /> : null}
          </div>
        ))}
      </div>
    </div>,
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
