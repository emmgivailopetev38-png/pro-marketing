import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: едно обаждане сменя маршрута и кухнята.
   Без цени, без лични имена, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Едно обаждане сменя маршрута и кухнята";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ZELENO = "#0f4423";
const LAIM = "#95bc38";
const ORANZHEVO = "#e94c28";
const KREM = "#eef0be";

const BROYACHI = [
  { ime: "Кухнята за утре", ot: "300", do: "299" },
  { ime: "Маршрутът на Ангел", ot: "101", do: "100" },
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
          alignItems: "center",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: KREM,
          color: ZELENO,
          fontFamily: "Noto Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", fontSize: 26, color: ORANZHEVO, marginBottom: 18 }}>Домашен патронаж · демо</div>
          <div style={{ display: "flex", fontSize: 60, lineHeight: 1.08, letterSpacing: -1 }}>Едно обаждане сменя маршрута и кухнята</div>
          <div style={{ display: "flex", fontSize: 26, lineHeight: 1.35, color: "#2d4a36", marginTop: 22 }}>
            AI асистентът вдига, шофьорът вижда промяната на телефона
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#3f5a46", marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 470,
            padding: 26,
            background: ZELENO,
            color: "#fff",
            borderRadius: 28,
            boxShadow: `12px 12px 0 ${LAIM}`,
          }}
        >
          <div style={{ display: "flex", fontSize: 22, color: KREM, marginBottom: 14 }}>07:12 · „Мама утре влиза в болница.“</div>
          {BROYACHI.map((b) => (
            <div
              key={b.ime}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderTop: "2px solid #2b6a40" }}
            >
              <span style={{ fontSize: 24 }}>{b.ime}</span>
              <span style={{ display: "flex", fontSize: 40 }}>
                <span style={{ color: "#9fb7a6", marginRight: 12 }}>{b.ot}</span>
                <span style={{ color: LAIM }}>→ {b.do}</span>
              </span>
            </div>
          ))}
          <div style={{ display: "flex", fontSize: 18, color: KREM, marginTop: 12 }}>Примерни числа · AI асистент</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }],
    },
  );
}
