import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { CHASOVE, MAJSTORI, ZAETOST } from "./danni";

/* Картинката при споделяне: заглавието и графикът на 7 майстори като клетки,
   една от които е червена (час, записан от AI). Без имена, без цени. */

export const alt = "GRIT OS: примерна система с AI за целия барбършоп";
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
          background: "#0a0a0a",
          color: "#f4f1ea",
          fontFamily: "Noto Sans",
          padding: 54,
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "18px solid #e10600",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 540 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#b3ada3" }}>▶ Симулация · всичко е примерно</div>
          <div style={{ display: "flex", fontSize: 150, lineHeight: 1, marginTop: 14, letterSpacing: -4 }}>
            GRIT<span style={{ color: "#e10600", marginLeft: 18 }}>OS</span>
          </div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 22, lineHeight: 1.15 }}>
            Примерна система с AI за целия барбършоп
          </div>
          <div style={{ display: "flex", fontSize: 22, marginTop: 34, color: "#b3ada3" }}>
            ProMarketing · AI автоматизации за фирми
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: 20,
            background: "#131313",
            border: "4px solid #f4f1ea",
            boxShadow: "12px 12px 0 #e10600",
          }}
        >
          {MAJSTORI.map((m) => (
            <div key={m.id} style={{ display: "flex", marginBottom: 7 }}>
              {CHASOVE.map((c, i) => {
                const zaet = ZAETOST.sry[m.id][i] === "x";
                const ai = m.id === "nasko" && c === 18;
                return (
                  <div
                    key={c}
                    style={{
                      display: "flex",
                      width: 38,
                      height: 38,
                      marginRight: 6,
                      background: ai ? "#e10600" : zaet ? "#2a2a2a" : "transparent",
                      border: `3px solid ${ai ? "#ff4338" : zaet ? "#2a2a2a" : "#f4f1ea"}`,
                    }}
                  />
                );
              })}
            </div>
          ))}
          <div style={{ display: "flex", marginTop: 8, fontSize: 20, color: "#b3ada3" }}>рамка: свободен · червено: AI записа час</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }],
    },
  );
}
