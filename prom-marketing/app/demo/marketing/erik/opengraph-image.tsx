import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: една папка снимки става подредена седмица.
   Без цени, без лични данни, без името на човека (решението за името е на Ивайло).
   Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Една папка снимки става подредена седмица във Facebook";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MASTILO = "#141414";
const ORANZHEVO = "#b43c0b";
const MARKER = "#ffd84d";

const DNI = [
  { den: "ср", vid: "Пост", cvyat: "#dfe8ec" },
  { den: "чт", vid: "Стори", cvyat: "#c89a63" },
  { den: "пт", vid: "Пост", cvyat: "#2f4a43" },
  { den: "сб", vid: "Стори", cvyat: "#fbfaf6" },
  { den: "нд", vid: "Пост", cvyat: "#b98d5c" },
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
          padding: "56px 60px",
          background: "#f5f1e8",
          color: MASTILO,
          fontFamily: "Noto Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", fontSize: 26, color: ORANZHEVO, marginBottom: 18 }}>Маркетинг асистент</div>
          <div style={{ display: "flex", fontSize: 58, lineHeight: 1.08, letterSpacing: -1 }}>Една папка снимки, подредена седмица</div>
          <div style={{ display: "flex", fontSize: 27, lineHeight: 1.35, color: "#3d3a35", marginTop: 22 }}>
            Постове, сторита, съобщения, реклама и отчет в понеделник
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#5f5a52", marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 470,
            padding: 22,
            background: "#fff",
            border: `3px solid ${MASTILO}`,
            borderRadius: 20,
            boxShadow: `10px 10px 0 ${MARKER}`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, marginBottom: 16 }}>
            <span>Седмицата</span>
            <span style={{ color: "#fff", background: ORANZHEVO, padding: "2px 14px", borderRadius: 999 }}>готово</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {DNI.map((d) => (
              <div key={d.den} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 80 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    width: d.vid === "Стори" ? 58 : 80,
                    height: d.vid === "Стори" ? 104 : 80,
                    background: d.cvyat,
                    border: "1px solid #ddd5c6",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  <div style={{ display: "flex", width: "100%", height: 16, background: "#fff", borderLeft: `6px solid ${ORANZHEVO}` }} />
                </div>
                <div style={{ display: "flex", fontSize: 18, marginTop: 8 }}>{d.den}</div>
                <div style={{ display: "flex", fontSize: 15, color: "#5f5a52" }}>{d.vid}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 16, color: "#5f5a52", marginTop: 16 }}>Примерна седмица · AI текст, одобрен от теб</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }],
    },
  );
}
