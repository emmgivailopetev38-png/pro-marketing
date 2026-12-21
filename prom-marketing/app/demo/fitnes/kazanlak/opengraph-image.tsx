import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: заглавието, бутонът „Одобри“ и зелената светлина на вратата.
   Без цени, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Фитнесът пуска само одобрените: молба, „Одобри“ от телефона, вратата светва зелено";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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
          background: "#e3e8eb",
          color: "#15202b",
          fontFamily: "Noto Sans",
          borderBottom: "18px solid #15202b",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#3f4d59" }}>▶ Симулация · примерни хора</div>
          <div style={{ display: "flex", fontSize: 66, lineHeight: 1.08, marginTop: 16, letterSpacing: -1 }}>
            Фитнесът пуска само одобрените
          </div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: "#3f4d59", marginTop: 22 }}>
            Молба със селфи, „Одобри“ от телефона, вход с QR код
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#56636e", marginTop: 34 }}>
            ProMarketing · AI автоматизации за фирми
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 380,
            padding: 22,
            background: "#ffffff",
            border: "4px solid #15202b",
            borderRadius: 26,
            boxShadow: "12px 12px 0 #15202b",
          }}
        >
          <div style={{ display: "flex", padding: "12px 16px", borderRadius: 14, background: "#15202b", color: "#fff", fontSize: 24 }}>
            🔔 Нова молба
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 18 }}>
            <div style={{ display: "flex", width: 76, height: 76, borderRadius: 16, background: "#cfd8de", alignItems: "center", justifyContent: "center", fontSize: 28, color: "#15202b" }}>
              МК
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 16 }}>
              <div style={{ display: "flex", fontSize: 28 }}>Мартин К.</div>
              <div style={{ display: "flex", fontSize: 20, color: "#56636e" }}>иска месечна карта</div>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 18, padding: 14, borderRadius: 12, background: "#137a43", color: "#fff", fontSize: 26 }}>
            ✅ Одобри
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 18 }}>
            <div style={{ display: "flex", width: 18, height: 54, borderRadius: 6, background: "#22c06a", boxShadow: "0 0 24px #22c06a" }} />
            <div style={{ display: "flex", marginLeft: 16, fontSize: 24 }}>Вратата го пуска</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, weight: 700, style: "normal" }] },
  );
}
