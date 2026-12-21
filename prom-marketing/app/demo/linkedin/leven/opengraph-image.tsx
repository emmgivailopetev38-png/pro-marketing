import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: бележката става публикация. Без цени, без лични
   данни, без името на човека (решението за името е на Ивайло).
   Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Бележка от 2 изречения и готова публикация за LinkedIn";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MASTILO = "#16293a";
const TYURKOAZ = "#0b6e69";

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "#f3f6f7",
          color: MASTILO,
          fontFamily: "Noto Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 540 }}>
          <div style={{ fontSize: 26, color: TYURKOAZ, marginBottom: 18 }}>LinkedIn машината</div>
          <div style={{ fontSize: 60, lineHeight: 1.08, letterSpacing: -1 }}>Публикация от 2 изречения</div>
          <div style={{ fontSize: 28, lineHeight: 1.35, color: "#3e5263", marginTop: 22 }}>
            Бележка след обекта, готов текст, одобрение от телефона
          </div>
          <div style={{ fontSize: 20, color: "#566977", marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 470 }}>
          <div
            style={{
              display: "flex",
              padding: "16px 20px",
              background: MASTILO,
              color: "#eef3f5",
              borderRadius: 18,
              fontSize: 22,
              lineHeight: 1.35,
            }}
          >
            „В събота обиколих всички обекти. Столовете изправени, бюрата подредени.“
          </div>
          <div style={{ display: "flex", justifyContent: "center", fontSize: 34, color: TYURKOAZ, margin: "10px 0" }}>↓</div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "18px 22px",
              background: "#fff",
              border: "2px solid #d3dde2",
              borderRadius: 18,
            }}
          >
            <div style={{ display: "flex", fontSize: 26, lineHeight: 1.25, background: "#e9f26b", padding: "2px 6px" }}>
              Всяка събота обикалям обектите си лично.
            </div>
            <div style={{ display: "flex", fontSize: 19, color: "#3e5263", marginTop: 10, lineHeight: 1.4 }}>
              Просто искам в понеделник сутрин всичко да е на мястото си…
            </div>
            <div style={{ display: "flex", fontSize: 16, color: "#566977", marginTop: 12 }}>
              Примерна публикация · AI текст
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }],
    },
  );
}
