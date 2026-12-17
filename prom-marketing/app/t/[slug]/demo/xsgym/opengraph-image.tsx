import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картинката при споделяне: залата активна онлайн, клипът става готов рийл, седмицата одобрена.
   Без лого, без цени, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Фитнес залата активна онлайн всеки ден";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FON = "#151619";
const PANEL = "#1f2125";
const OGAN = "#ff5a1f";
const BYALO = "#f2eee7";
const SIVO = "#c4beb4";

const DNI = [
  { den: "Вт", chas: "07:00", t: "ОТВОРЕНО ОТ 06:30" },
  { den: "Чт", chas: "18:30", t: "ДЕН ЗА КРАКА" },
  { den: "Сб", chas: "10:00", t: "НОВ УРЕД В ЗАЛАТА" },
];

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "56px 64px", background: FON, color: BYALO, fontFamily: "Noto Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", fontSize: 26, color: OGAN, marginBottom: 18 }}>Фитнес · Русе · демо</div>
          <div style={{ display: "flex", fontSize: 60, lineHeight: 1.06, letterSpacing: -1 }}>Залата е активна онлайн всеки ден</div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: SIVO, marginTop: 22 }}>Вие само снимате и одобрявате</div>
          <div style={{ display: "flex", fontSize: 20, color: "#9d978d", marginTop: 40 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 460, padding: 24, background: PANEL, borderRadius: 28, border: "2px solid #40444c", boxShadow: `-14px 14px 0 ${OGAN}` }}>
          <div style={{ display: "flex", fontSize: 22, color: SIVO, marginBottom: 14 }}>Седмицата · Facebook + Instagram</div>
          {DNI.map((d) => (
            <div key={d.den} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", marginBottom: 10, borderRadius: 12, background: FON, borderLeft: `6px solid ${OGAN}` }}>
              <span style={{ fontSize: 22, width: 46 }}>{d.den}</span>
              <span style={{ fontSize: 20, color: SIVO, width: 70 }}>{d.chas}</span>
              <span style={{ fontSize: 22 }}>{d.t}</span>
            </div>
          ))}
          <div style={{ display: "flex", fontSize: 26, color: FON, background: OGAN, borderRadius: 999, padding: "8px 20px", marginTop: 8, alignSelf: "flex-start" }}>Готово за седмицата ✓</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
