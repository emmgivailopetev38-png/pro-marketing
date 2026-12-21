import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: седмицата на агента на 6 езика.
   Без цени, без лични данни, без името на човека, без нищо от платформата му (NDA).
   Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Два AI агента правят постовете и рекламите на 6 езика";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MASTILO = "#10303d";
const MORE = "#0f5e6e";
const KORAL = "#c2462a";
const PYASAK = "#f4efe4";

const DNI = [
  { den: "пн", vid: "пост", cvyat: "#2d8fb3" },
  { den: "вт", vid: "видео", cvyat: "#4e6f87" },
  { den: "ср", vid: "пост", cvyat: "#e9a23b" },
  { den: "чт", vid: "видео", cvyat: "#26344d" },
  { den: "пт", vid: "пост", cvyat: "#9db78a" },
];
const EZICI = ["БГ", "RO", "EL", "IT", "ES", "DE"];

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
          background: PYASAK,
          color: MASTILO,
          fontFamily: "Noto Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", fontSize: 26, color: KORAL, marginBottom: 18 }}>Маркетинг агенти · демо</div>
          <div style={{ display: "flex", fontSize: 56, lineHeight: 1.1, letterSpacing: -1 }}>Хотелите научават за платформата, на своя език</div>
          <div style={{ display: "flex", fontSize: 26, lineHeight: 1.35, color: "#3b4a50", marginTop: 22 }}>
            Постове и реклами на 6 езика. Примерна седмица.
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#5a6468", marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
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
            boxShadow: `10px 10px 0 ${MORE}`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, marginBottom: 16 }}>
            <span>Седмицата</span>
            <span style={{ color: "#fff", background: MORE, padding: "2px 14px", borderRadius: 999 }}>готово</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            {DNI.map((d) => (
              <div key={d.den} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 80 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    width: d.vid === "видео" ? 58 : 80,
                    height: d.vid === "видео" ? 104 : 80,
                    background: d.cvyat,
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  <div style={{ display: "flex", width: "100%", height: 16, background: "#fff", borderLeft: `6px solid ${KORAL}` }} />
                </div>
                <div style={{ display: "flex", fontSize: 18, marginTop: 8 }}>{d.den}</div>
                <div style={{ display: "flex", fontSize: 15, color: "#5a6468" }}>{d.vid}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
            {EZICI.map((x, i) => (
              <div
                key={x}
                style={{
                  display: "flex",
                  fontSize: 18,
                  padding: "4px 12px",
                  borderRadius: 8,
                  color: i === 0 ? "#fff" : MASTILO,
                  background: i === 0 ? MASTILO : "#eef2f1",
                }}
              >
                {x}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 16, color: "#5a6468", marginTop: 14 }}>Примерно · AI видео и текст, одобрени от теб</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }],
    },
  );
}
