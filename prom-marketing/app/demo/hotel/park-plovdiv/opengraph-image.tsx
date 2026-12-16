import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* Картата на линка: лобито на хотела и „Новият сайт на Парк Хотел Пловдив · демо“.
   Без името на лийда, без емоджи (иначе satori тегли шрифт отвън). */

export const alt = "Лобито на Парк Хотел Пловдив и надпис „Новият сайт на Парк Хотел Пловдив · демо“";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const [shrift, snimka] = await Promise.all([
    readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf")),
    readFile(join(process.cwd(), "public/demo/park-plovdiv/lobi-1.jpg")),
  ]);
  const src = `data:image/jpeg;base64,${snimka.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Noto Sans" }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src={src} width={1200} height={800} style={{ position: "absolute", top: -60, left: 0, width: 1200, height: 800, objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: "linear-gradient(90deg, rgba(18,57,44,.96) 0%, rgba(18,57,44,.88) 52%, rgba(18,57,44,.15) 100%)",
          }}
        />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 72px", width: 760, color: "#f6f1e6" }}>
          <div style={{ display: "flex", fontSize: 26, color: "#e7c77f" }}>Демо · примерен вид</div>
          <div style={{ display: "flex", fontSize: 66, lineHeight: 1.08, marginTop: 18 }}>Новият сайт на Парк Хотел Пловдив</div>
          <div style={{ display: "flex", fontSize: 30, lineHeight: 1.35, color: "#d6e1db", marginTop: 24 }}>
            3D залите, менюто на „Лаута“ с поръчка и AI на компютрите на екипа
          </div>
          <div style={{ display: "flex", fontSize: 21, color: "#c9d6cf", marginTop: 36 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 16, display: "flex", background: "#d6a548" }} />
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, weight: 700, style: "normal" }] },
  );
}
