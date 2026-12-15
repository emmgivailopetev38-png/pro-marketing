import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { KASHTA, OTVORI, STAI, STENI, VERANDA, ZP_CHERTEZH, type StaiaId } from "./danni";
import { kvm } from "./format";

/* Картинката при споделяне: планът в мащаб от същите данни и заглавието.
   Без цени, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt =
  "План в мащаб на къща 75 кв. м застроена площ по чертеж и заглавие „3 интериора в 3D по твоя чертеж“";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const S = 36; // пиксела на метър
const X0 = VERANDA.r.x0;
const Y0 = KASHTA.y0;
const X1 = VERANDA.r.x1;
const Y1 = VERANDA.r.y1;
const GRAFIT = "#24272b";
const POD: Record<StaiaId, string> = {
  dnevna: "#dcc7a3",
  spalnya1: "#dcc7a3",
  spalnya2: "#dcc7a3",
  koridor: "#e6d9c2",
  banya: "#cdd3d1",
  wc: "#cdd3d1",
  ppom: "#d9dad5",
};

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const plosht = STAI.reduce((a, s) => a + s.plosht, 0);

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
          background: "#f6f5f2",
          color: GRAFIT,
          fontFamily: "Noto Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 520 }}>
          <div style={{ fontSize: 26, color: "#1c4739", marginBottom: 18 }}>Интериор агент</div>
          <div style={{ fontSize: 62, lineHeight: 1.08, letterSpacing: -1.5 }}>
            3 интериора в 3D по твоя чертеж
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.35, color: "#464b51", marginTop: 22 }}>
            План в мащаб, сметка за материалите и бюджет от–до за брокера
          </div>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              marginTop: 30,
              padding: "8px 18px",
              borderRadius: 999,
              background: "#e3eee8",
              color: "#1c4739",
              fontSize: 22,
            }}
          >
            Къща {Math.round(ZP_CHERTEZH)} кв. м застроена площ
          </div>
          <div style={{ fontSize: 20, color: "#595e64", marginTop: 34 }}>
            ProMarketing · AI автоматизации за фирми
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: 22,
            background: "#fbfaf7",
            border: `3px solid ${GRAFIT}`,
            boxShadow: "12px 12px 0 #dedbd4",
          }}
        >
          <div
            style={{
              display: "flex",
              position: "relative",
              width: (X1 - X0) * S,
              height: (Y1 - Y0) * S,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: (VERANDA.r.x0 - X0) * S,
                top: (VERANDA.r.y0 - Y0) * S,
                width: (VERANDA.r.x1 - VERANDA.r.x0) * S,
                height: (VERANDA.r.y1 - VERANDA.r.y0) * S,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#efe5d2",
                border: `2px solid ${GRAFIT}`,
                fontSize: 15,
              }}
            >
              {VERANDA.ime}
            </div>
            {STENI.map((st) => (
              <div
                key={st.id}
                style={{
                  position: "absolute",
                  left: (st.r.x0 - X0) * S,
                  top: (st.r.y0 - Y0) * S,
                  width: Math.max(2, (st.r.x1 - st.r.x0) * S),
                  height: Math.max(2, (st.r.y1 - st.r.y0) * S),
                  background: GRAFIT,
                }}
              />
            ))}
            {STAI.flatMap((s) =>
              s.chasti.map((c, i) => (
                <div
                  key={`${s.id}${i}`}
                  style={{
                    position: "absolute",
                    left: (c.x0 - X0) * S,
                    top: (c.y0 - Y0) * S,
                    width: (c.x1 - c.x0) * S,
                    height: (c.y1 - c.y0) * S,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    background: POD[s.id],
                    fontSize: s.plosht < 3 ? 11 : 15,
                    color: GRAFIT,
                  }}
                >
                  {i === 0 ? s.ime : ""}
                </div>
              )),
            )}
            {OTVORI.map((o) => {
              const hor = o.stena === "h";
              const ot = (o.c - o.sh / 2 - (hor ? X0 : Y0)) * S;
              const dalbochina = o.vid === "prozorec" || o.vid === "balkonska" ? 0.17 : 0.15;
              const liniya = (o.liniya - dalbochina / 2 - (hor ? Y0 : X0)) * S;
              const prozorec = o.vid === "prozorec" || o.vid === "balkonska";
              return (
                <div
                  key={o.id}
                  style={{
                    position: "absolute",
                    left: hor ? ot : liniya,
                    top: hor ? liniya : ot,
                    width: hor ? o.sh * S : dalbochina * S,
                    height: hor ? dalbochina * S : o.sh * S,
                    background: prozorec ? "#d6e6ea" : "#efe6d6",
                  }}
                />
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 14,
              paddingTop: 10,
              borderTop: `2px solid ${GRAFIT}`,
              fontSize: 18,
            }}
          >
            <span>План кота ±0,00</span>
            <span>{kvm(plosht)}</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }],
    },
  );
}
