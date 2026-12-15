import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { poIztochnik, evroCyalo } from "./danni";

/* Картинката при споделяне: заглавието и лентите „откъде дойдоха поръчките“.
   Без цени на услуги, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt = "Откъде дойдоха поръчките: Google, директно, Facebook, имейл. Примерни числа.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CVYAT: Record<string, string> = { google: "#2f5f93", direkt: "#3d7a4c", fb: "#d9481f", imeil: "#a77b1e" };

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const iz = poIztochnik();
  const max = Math.max(...iz.map((x) => x.oborot));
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
          background: "#f3efe6",
          color: "#1b1a17",
          fontFamily: "Noto Sans",
          borderBottom: "18px solid #1b1a17",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#57524a" }}>▶ Симулация · примерни числа</div>
          <div style={{ display: "flex", fontSize: 64, lineHeight: 1.08, marginTop: 16, letterSpacing: -1 }}>
            Откъде дойдоха поръчките
          </div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: "#57524a", marginTop: 22 }}>
            Едно табло за магазина: реклама, SEO и видеа
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#6b655b", marginTop: 34 }}>
            ProMarketing · AI автоматизации за фирми
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 440,
            padding: 26,
            background: "#ffffff",
            border: "4px solid #1b1a17",
            borderRadius: 22,
            boxShadow: "12px 12px 0 #1b1a17",
          }}
        >
          <div style={{ display: "flex", fontSize: 22, color: "#57524a", marginBottom: 10 }}>Седмицата · оборот</div>
          {iz.map((x) => (
            <div key={x.id} style={{ display: "flex", flexDirection: "column", marginTop: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22 }}>
                <span>{x.kratko}</span>
                <span>{evroCyalo(x.oborot)}</span>
              </div>
              <div style={{ display: "flex", height: 22, marginTop: 6, background: "#efe9dd", borderRadius: 6 }}>
                <div style={{ display: "flex", width: `${(x.oborot / max) * 100}%`, background: CVYAT[x.id], borderRadius: 6 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, weight: 700, style: "normal" }] },
  );
}
