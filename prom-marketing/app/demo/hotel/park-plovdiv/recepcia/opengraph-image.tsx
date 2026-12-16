import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: заглавието и един кратък примерен разговор с AI рецепцията.
   Без името на лийда, без лого и снимки на хотела, без емоджи (иначе satori тегли шрифт отвън). */

export const alt = "Примерен разговор: гост пита за стая за Нова година, AI рецепцията отговаря и записва запитването";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const bal = { display: "flex", padding: "12px 16px", borderRadius: 16, fontSize: 23, marginTop: 12, lineHeight: 1.3 } as const;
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
          background: "#12392c",
          color: "#f6f1e6",
          fontFamily: "Noto Sans",
          borderBottom: "18px solid #d6a548",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#e7c77f" }}>Демо · AI глас</div>
          <div style={{ display: "flex", fontSize: 64, lineHeight: 1.1, marginTop: 16 }}>AI рецепция за хотел</div>
          <div style={{ display: "flex", fontSize: 29, lineHeight: 1.35, color: "#d6e1db", marginTop: 22 }}>
            Отговаря денем и нощем, на езика на госта. Говорете с нея с едно натискане.
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#c9d6cf", marginTop: 34 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 420,
            padding: 22,
            background: "#0c2a20",
            border: "3px solid #1f4d3d",
            borderRadius: 28,
          }}
        >
          <div style={{ display: "flex", fontSize: 19, color: "#c9d6cf" }}>Входящо обаждане · 23:40 · примерно</div>
          <div style={{ ...bal, background: "#f6ead0", color: "#2e2005", alignSelf: "flex-end" }}>Търсим стая за Нова година.</div>
          <div style={{ ...bal, background: "#fffdf8", color: "#1b221e" }}>Тридневният пакет е 696 евро. На какво име да запиша?</div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 16, padding: 12, borderRadius: 12, background: "#d6a548", color: "#2e2005", fontSize: 23 }}>
            Запитването е при рецепцията
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, weight: 700, style: "normal" }] },
  );
}
