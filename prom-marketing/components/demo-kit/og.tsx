import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { promenlivi, type Tema } from "./cvetove";

/* Картинката при споделяне (Viber, WhatsApp): вляво крайният резултат, вдясно готовото от системата.
   Без цена, без лични данни. Важното стои в средата, защото Viber изрязва. */

export const OG_RAZMER = { width: 1200, height: 630 };

/* В Noto Sans няма „✓“ и next/og би го търсил онлайн, затова отметката е рисувана. */
function Otmetka({ c, r }: { c: string; r: number }) {
  return (
    <svg width={r} height={r} viewBox="0 0 20 20" fill="none" stroke={c} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10.5 8.3 15 16 5.5" />
    </svg>
  );
}

export async function ogKartina(k: {
  tema: Tema;
  akcent?: string;
  nad: string;
  zaglavie: string;
  podred: string;
  /** Картата вдясно: заглавие и до 4 реда. */
  karta: string;
  redove: { t: string; d?: string }[];
  /** „Готово за деня ✓“ */
  gotovo: string;
  podpis: string;
}) {
  const c = promenlivi(k.tema, k.akcent);
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "56px 64px", background: c["--n"], color: c["--nt"], fontFamily: "Noto Sans" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 570 }}>
          <div style={{ display: "flex", fontSize: 26, color: c["--nAk"], marginBottom: 18 }}>{k.nad}</div>
          <div style={{ display: "flex", fontSize: k.zaglavie.length > 34 ? 52 : 62, lineHeight: 1.08, letterSpacing: -1 }}>{k.zaglavie}</div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: c["--nt2"], marginTop: 22 }}>{k.podred}</div>
          <div style={{ display: "flex", fontSize: 21, color: c["--nt2"], marginTop: 38 }}>{k.podpis}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 440, padding: 26, background: c["--kart"], color: c["--t"], borderRadius: 26, border: `2px solid ${c["--lin2"]}` }}>
          <div style={{ display: "flex", fontSize: 22, color: c["--t3"], marginBottom: 14 }}>{k.karta}</div>
          {k.redove.slice(0, 4).map((r) => (
            <div key={r.t} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", marginBottom: 10, borderRadius: 12, background: c["--fon"] }}>
              <span style={{ fontSize: 24 }}>{r.t}</span>
              {r.d ? <span style={{ fontSize: 22, color: c["--akM"] }}>{r.d}</span> : <Otmetka c={c["--akM"]} r={26} />}
            </div>
          ))}
          <div style={{ display: "flex", fontSize: 24, color: c["--akT"], background: c["--ak"], borderRadius: 10, padding: "10px 20px", marginTop: 8, alignSelf: "flex-start", alignItems: "center", gap: 10 }}>
            {k.gotovo.replace("✓", "").trim()}
            <Otmetka c={c["--akT"]} r={26} />
          </div>
        </div>
      </div>
    ),
    { ...OG_RAZMER, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
