import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: родителите си записват час сами, графикът е готов.
   Без име на центъра, без цени, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Родителите си записват час сами";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SLIVA = "#4a2346";
const ZELENO = "#2f7d4f";
const ORANZHEVO = "#e8772e";
const KREM = "#fbf6ee";

const KOLONI = [
  { ime: "Педиатър", cvyat: "#3f6fc9", chasove: ["09:00", "09:30", "10:00", "10:30"] },
  { ime: "Кърмене", cvyat: "#c2456f", chasove: ["08:30", "10:30", "12:30"] },
  { ime: "Логопед", cvyat: "#c0661c", chasove: ["12:00", "12:45", "15:00"] },
  { ime: "Масаж", cvyat: "#23866a", chasove: ["14:00", "16:30", "17:00"] },
];

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "56px 64px", background: KREM, color: SLIVA, fontFamily: "Noto Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 540 }}>
          <div style={{ display: "flex", fontSize: 26, color: ORANZHEVO, marginBottom: 18 }}>Детски център · демо</div>
          <div style={{ display: "flex", fontSize: 62, lineHeight: 1.08, letterSpacing: -1 }}>Родителите си записват час сами</div>
          <div style={{ display: "flex", fontSize: 26, lineHeight: 1.35, color: "#5a3a56", marginTop: 22 }}>Целият екип е в един график</div>
          <div style={{ display: "flex", fontSize: 20, color: "#6b5468", marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 500, padding: 24, background: "#fff", borderRadius: 32, border: `3px solid ${SLIVA}`, boxShadow: `12px 12px 0 ${ORANZHEVO}` }}>
          <div style={{ display: "flex", fontSize: 22, color: SLIVA, marginBottom: 14 }}>График · вторник</div>
          <div style={{ display: "flex", gap: 12 }}>
            {KOLONI.map((k) => (
              <div key={k.ime} style={{ display: "flex", flexDirection: "column", width: 105 }}>
                <span style={{ fontSize: 17, color: k.cvyat, marginBottom: 8 }}>{k.ime}</span>
                {k.chasove.map((c) => (
                  <span key={c} style={{ display: "flex", fontSize: 18, padding: "6px 8px", marginBottom: 6, borderRadius: 10, background: "#f4eef2", borderLeft: `5px solid ${k.cvyat}` }}>
                    {c}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#fff", background: ZELENO, borderRadius: 999, padding: "8px 20px", marginTop: 14, alignSelf: "flex-start" }}>Графикът е готов ✓</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
