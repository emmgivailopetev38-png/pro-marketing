import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне във Viber/WhatsApp: без лично име, без цена, без телефон. */

export const alt = "AI в счетоводната кантора: документите се въвеждат сами, примерни данни";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const REDOVE = [
  "Документи: 7 въведени",
  "2 чакат твоята проверка",
  "НАП: 8 фирми проверени",
  "Писмата чакат одобрение",
];

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#f6f4ef",
          color: "#16212e",
          fontFamily: "Noto Sans",
          padding: 56,
          alignItems: "center",
          justifyContent: "space-between",
          borderLeft: "22px solid #0f6b55",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 620 }}>
          <div style={{ display: "flex", fontSize: 26, color: "#4f5a66" }}>▶ Симулация · примерни данни</div>
          <div style={{ display: "flex", fontSize: 64, lineHeight: 1.08, marginTop: 18 }}>Документите се въвеждат сами</div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 18, color: "#0f6b55" }}>Ти само ги проверяваш</div>
          <div style={{ display: "flex", fontSize: 24, marginTop: 40, color: "#4f5a66" }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 400, background: "#16212e", borderRadius: 44, padding: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", background: "#ffffff", borderRadius: 28, padding: 24 }}>
            <div style={{ display: "flex", fontSize: 22, color: "#0f6b55" }}>Отчет · 8:00</div>
            {REDOVE.map((r) => (
              <div key={r} style={{ display: "flex", fontSize: 22, marginTop: 14, lineHeight: 1.2 }}>
                {r}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
