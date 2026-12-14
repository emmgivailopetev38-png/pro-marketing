import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: заглавието и един разговор с гост (въпрос → отговор → „Решено“).
   Без суми, без лични данни, без името на лийда. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Симулация с примерен гост: пише, че котлонът не се включва, AI асистентът отговаря и проблемът е решен без домакинята";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const meh = { display: "flex", padding: "12px 16px", borderRadius: 16, fontSize: 24, marginTop: 12 } as const;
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
          background: "#f4efe6",
          color: "#0f2a3a",
          fontFamily: "Noto Sans",
          borderBottom: "18px solid #0f5e73",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 620 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#3d5563" }}>▶ Симулация · примерни гости</div>
          <div style={{ display: "flex", fontSize: 62, lineHeight: 1.1, marginTop: 16, letterSpacing: -1 }}>
            Гостите получават отговор по всяко време
          </div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: "#3d5563", marginTop: 22 }}>
            На техния език, денем и нощем. При теб идва само важното.
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#52687a", marginTop: 34 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 380,
            padding: 22,
            background: "#ffffff",
            border: "4px solid #0f2a3a",
            borderRadius: 28,
          }}
        >
          <div style={{ display: "flex", fontSize: 20, color: "#52687a" }}>21:52 · гост · Ап. 1</div>
          <div style={{ ...meh, background: "#e9eef1" }}>Die Kochplatte geht nicht an.</div>
          <div style={{ ...meh, background: "#0f5e73", color: "#fff" }}>🤖 Отговор след 8 секунди</div>
          <div style={{ ...meh, background: "#e9eef1" }}>Funktioniert, danke!</div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 16, padding: 12, borderRadius: 12, background: "#f2b84b", fontSize: 24 }}>
            ✓ Решено без теб
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, weight: 700, style: "normal" }] },
  );
}
