import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: телефонът на клиента и брифът на KK Homes. Примерни данни, без цени. */

export const alt = "Вход за клиента на KK Homes: клиентът отговаря от телефона, а KK Homes получава готов бриф";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const G = "#141414";
const A = "#b08a5a";

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const chip = (t: string, akt = false) => (
    <div style={{ display: "flex", padding: "10px 18px", borderRadius: 999, fontSize: 22, border: `2px solid ${akt ? G : "#cdc3b0"}`, background: akt ? G : "#fff", color: akt ? "#fff" : G, marginRight: 10, marginTop: 10 }}>
      {t}
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "52px 64px", background: "#f7f4ef", color: G, fontFamily: "Noto Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 480 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 118, height: 118, borderRadius: 59, background: G, color: "#fff", fontSize: 17, letterSpacing: 2 }}>KK HOMES</div>
          <div style={{ fontSize: 62, lineHeight: 1.08, letterSpacing: -1.5, marginTop: 28 }}>Вход за клиента</div>
          <div style={{ fontSize: 28, lineHeight: 1.35, color: "#3d3a35", marginTop: 18 }}>Клиентът отговаря сам от телефона. KK Homes получава готов бриф.</div>
          <div style={{ display: "flex", alignSelf: "flex-start", marginTop: 26, padding: "8px 18px", borderRadius: 999, background: "#fbf1dc", color: "#6b4a1a", fontSize: 22 }}>Демо с примерни данни</div>
          <div style={{ fontSize: 20, color: "#5f5a50", marginTop: 30 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", width: 250, height: 470, padding: 22, border: `10px solid ${G}`, borderRadius: 40, background: "#f7f4ef" }}>
            <div style={{ fontSize: 22 }}>Кой стил Ви харесва?</div>
            {chip("Топъл дъб")}
            {chip("Графит и орех")}
            {chip("Неокласика", true)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: 400, marginLeft: 30, padding: 26, background: "#fffdf9", border: "2px solid #cdc3b0", borderTop: `6px solid ${A}` }}>
            <div style={{ fontSize: 24 }}>Бриф: ап. 12, ж.к. Тракия</div>
            <div style={{ fontSize: 20, color: "#5f5a50", marginTop: 8 }}>Дневна, кухня, спалня, баня</div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 20, padding: "14px 16px", background: "#fbf1dc", borderLeft: `6px solid ${A}`, fontSize: 21 }}>
              <div>⚠ Агентът хвана 2 неща</div>
              <div style={{ fontSize: 18, color: "#6b4a1a", marginTop: 6 }}>Вана в баня 1,80 × 1,60 м</div>
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 22, padding: "14px 0", background: G, color: "#fff", fontSize: 21 }}>▶ 3 варианта в 3D</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
