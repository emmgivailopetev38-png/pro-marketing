import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LICA, NACHALNO } from "@/lib/demo-firma/lica";
import { REZERVNA_DATA } from "@/lib/demo-firma/vreme";
import type { Firma } from "@/lib/demo-firma/tipove";

/* Картинката при споделяне във Viber/WhatsApp: името на фирмата (само от
   firmi.ts) и телефон с отчета в 8:00. Без цена, без телефон, без лични данни. */

export const RAZMER = { width: 1200, height: 630 };

export async function ogKartina(firma: Firma | null) {
  const shrift = await readFile(join(process.cwd(), "public/fonts/NotoSans-Bold.ttf"));
  const lice = LICA[firma?.bransh ?? "schetovodstvo"];
  const ime = firma?.ime ?? "Вашата фирма";
  const redove = lice.otchet(NACHALNO, REZERVNA_DATA).slice(0, 4);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#eef1ef",
          color: "#17212b",
          fontFamily: "Noto Sans",
          padding: 56,
          alignItems: "center",
          justifyContent: "space-between",
          borderLeft: `22px solid ${lice.akcent}`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
          <div style={{ display: "flex", fontSize: 26, color: "#55616c" }}>▶ Симулация · примерни данни</div>
          <div style={{ display: "flex", fontSize: ime.length > 28 ? 58 : 70, lineHeight: 1.05, marginTop: 18 }}>{ime}</div>
          <div style={{ display: "flex", fontSize: 42, marginTop: 18, color: lice.akcent }}>така изглежда сутринта Ви с AI</div>
          <div style={{ display: "flex", fontSize: 24, marginTop: 40, color: "#55616c" }}>
            ProMarketing · AI автоматизации за фирми
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 400,
            background: "#1b1f24",
            borderRadius: 44,
            padding: 18,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", background: "#ffffff", borderRadius: 28, padding: 24 }}>
            <div style={{ display: "flex", fontSize: 22, color: lice.akcent }}>{`Отчет · 8:00`}</div>
            {redove.map((r) => (
              <div key={r.tekst} style={{ display: "flex", fontSize: 21, marginTop: 12, lineHeight: 1.2 }}>
                {r.tekst}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...RAZMER, fonts: [{ name: "Noto Sans", data: shrift, style: "normal", weight: 700 }] },
  );
}
