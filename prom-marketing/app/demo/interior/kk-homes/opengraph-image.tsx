import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { APARTAMENT, OTVORI, STAI, type StaiaId } from "./danni";
import { kvm } from "./format";

/* Картинката при споделяне: планът в мащаб от същите данни и заглавието.
   Без цени, без лични данни. Шрифтът е локален (Noto Sans Bold, с кирилица). */

export const alt =
  "План в мащаб на примерен 3-стаен апартамент и заглавие „3 интериора в 3D от размерите“";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const S = 47; // пиксела на метър
const STENA = 8;
const GRAFIT = "#24272b";
const POD: Record<StaiaId, string> = {
  dnevna: "#dcc7a3",
  spalnya: "#dcc7a3",
  detska: "#dcc7a3",
  koridor: "#e6d9c2",
  banya: "#cdd3d1",
  kiler: "#d9dad5",
};

export default async function Image() {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const w = (APARTAMENT.x1 - APARTAMENT.x0) * S;
  const h = (APARTAMENT.y1 - APARTAMENT.y0) * S;
  const plosht = STAI.reduce((a, s) => a + (s.r.x1 - s.r.x0) * (s.r.y1 - s.r.y0), 0);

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
            3 интериора в 3D от размерите
          </div>
          <div style={{ fontSize: 28, lineHeight: 1.35, color: "#464b51", marginTop: 22 }}>
            За KK Homes: 3 варианта в 3D, сметка за материалите и лист за клиента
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
            Демо за апартамент до ключ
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
              width: w + STENA * 2,
              height: h + STENA * 2,
              border: `${STENA}px solid ${GRAFIT}`,
            }}
          >
            {STAI.map((s) => (
              <div
                key={s.id}
                style={{
                  position: "absolute",
                  left: s.r.x0 * S,
                  top: s.r.y0 * S,
                  width: (s.r.x1 - s.r.x0) * S,
                  height: (s.r.y1 - s.r.y0) * S,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  background: POD[s.id],
                  border: `2px solid ${GRAFIT}`,
                  fontSize: s.id === "kiler" ? 13 : 16,
                  color: GRAFIT,
                  padding: 4,
                }}
              >
                {s.ime}
              </div>
            ))}
            {OTVORI.map((o) => {
              const prozorec = o.vid === "prozorec";
              const debel = prozorec ? STENA + 2 : o.vid === "vhodna" ? STENA + 4 : 6;
              const hor = o.stena === "h";
              const ot = (o.c - o.sh / 2) * S;
              const liniya = o.liniya * S - (prozorec ? STENA : 3);
              return (
                <div
                  key={o.id}
                  style={{
                    position: "absolute",
                    left: hor ? ot : liniya,
                    top: hor ? liniya : ot,
                    width: hor ? o.sh * S : debel,
                    height: hor ? debel : o.sh * S,
                    background: prozorec ? "#d6e6ea" : "#efe6d6",
                    border: prozorec ? `2px solid ${GRAFIT}` : "none",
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
            <span>3-стаен, до ключ</span>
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
