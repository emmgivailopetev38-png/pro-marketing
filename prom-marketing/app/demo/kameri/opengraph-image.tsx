import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OBEKTI } from "./danni";
import { broi, itog, pari } from "./smetki";

/* Картинката при споделяне: трите обекта и числата от демото. Без цена и без лични имена. */

export const alt = "Трите ти обекта в телефона: хора, каса и какво да провериш";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MASTILO = "#1b2660";
const LAMPA = "#ffcf3a";

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "56px 64px", background: MASTILO, color: "#fff", fontFamily: "Noto Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 540 }}>
          <div style={{ display: "flex", fontSize: 64, lineHeight: 1.08, letterSpacing: -1 }}>Трите ти обекта в телефона</div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: "#cfd8f5", marginTop: 24 }}>Колко хора минаха, колко е в касата и какво да провериш</div>
          <div style={{ display: "flex", fontSize: 20, color: "#cfd8f5", marginTop: 44 }}>ProMarketing · AI автоматизации за фирми</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 480, padding: 28, background: "#fff", color: MASTILO, borderRadius: 28 }}>
          {OBEKTI.map((o, n) => {
            const i = itog(o);
            const ok = i.razlika === 0;
            return (
              <div key={o.id} style={{ display: "flex", flexDirection: "column", padding: "14px 0", borderTop: n ? "2px solid #dbe2f3" : "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30 }}>
                  <span>{o.kratko}</span>
                  <span>{pari(i.oborot)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 21, color: "#4a5680", marginTop: 6 }}>
                  <span>{broi(i.minali)} минали</span>
                  <span style={{ padding: "3px 12px", borderRadius: 8, background: ok ? "#dff3ea" : LAMPA, color: ok ? "#0b5b3f" : MASTILO }}>{ok ? "касата излиза" : `провери ${pari(i.razlika)}`}</span>
                </div>
              </div>
            );
          })}
          <div style={{ display: "flex", fontSize: 18, color: "#4a5680", marginTop: 10 }}>Примерни числа · симулация</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
