import type { Firma } from "@/lib/protokol/firmi";
import { znakNaFirma } from "@/lib/protokol/logo";

/** Само знакът (щитът) — в шапката, в бланката, във фавиконата. */
export function FirmenZnak({ firma, razmer = 32 }: { firma: Pick<Firma, "logo" | "tema">; razmer?: number }) {
  const z = znakNaFirma(firma);
  return (
    <svg width={razmer} height={(razmer * z.visochina) / z.shirina} viewBox={z.viewBox} aria-hidden="true" focusable="false">
      {z.elementi.map((e, i) =>
        e.stroke ? (
          <path key={i} d={e.d} fill="none" stroke={e.stroke} strokeWidth={e.strokeWidth ?? 2} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path key={i} d={e.d} fill={e.fill} />
        )
      )}
    </svg>
  );
}

/** Знакът + името с едри букви + малкият ред под него. */
function Wordmark({ firma, razmer }: { firma: Firma; razmer: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: Math.round(razmer * 0.28) }}>
      <FirmenZnak firma={firma} razmer={razmer} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 900, fontSize: Math.round(razmer * 0.6), letterSpacing: 0.6, lineHeight: 1, color: firma.tema.osnoven }}>
          {firma.kratko.toUpperCase()}
        </div>
        <div style={{ fontSize: Math.max(12, Math.round(razmer * 0.29)), color: "#46515f", marginTop: 5, fontWeight: 600 }}>
          {firma.slogan}
        </div>
      </div>
    </div>
  );
}

/**
 * Логото на ТИСОФТ НЕТ: щит с пламък и сигнални дъги + „ТИСОФТ НЕТ“ +
 * „системи за сигурност · Силистра“.
 * ⚠️ Предложение — сменя се с тяхното лого за минута (пътищата са в lib/protokol/logo.ts).
 */
export function TisoftLogo({ firma, razmer = 44 }: { firma: Firma; razmer?: number }) {
  return <Wordmark firma={firma} razmer={razmer} />;
}

/** Логото според фирмата: на ТИСОФТ НЕТ или неутрален знак с „тук стои логото ви“. */
export function FirmenoLogo({ firma, razmer = 44 }: { firma: Firma; razmer?: number }) {
  return firma.logo === "tisoft" ? <TisoftLogo firma={firma} razmer={razmer} /> : <Wordmark firma={firma} razmer={razmer} />;
}
