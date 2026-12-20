/* =====================================================================
   Примитивите на 3D сцените (20.12.2026).

   Всяка сцена е малка макета върху наклонена „маса" (.s3-pod). Масата има
   свои координати в пиксели: x надясно, y надолу, z нагоре към зрителя.
   - K  — кутия (горна стена + предна + странична), „--h" е височината;
   - F  — плоска част върху масата (пътека, колона, пръстен);
   - B  — сфера/точка, която винаги гледа към зрителя (контра-въртене).
   Цветът идва от тона: n (неутрален), a (акцент), m (маркер), d (тъмен).
   Само чист CSS 3D, без WebGL. Всичко е декоративно (aria-hidden отгоре).
   ===================================================================== */
import type { CSSProperties, ReactNode } from "react";

export type Ton = "n" | "a" | "m" | "d";

type Poz = {
  x: number;
  y: number;
  z?: number;
  /** пореден номер — за закъснението на анимацията */
  i?: number;
  c?: string;
  st?: Record<string, string | number>;
  children?: ReactNode;
};

function stil(p: Record<string, string | number | undefined>): CSSProperties {
  const o: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(p)) if (v !== undefined) o[k] = v;
  return o as CSSProperties;
}

export function K({ x, y, z = 0, w, d, h, t = "n", i, c, st, children }: Poz & { w: number; d: number; h: number; t?: Ton }) {
  return (
    <i
      className={`s3-k s3-t-${t}${c ? ` ${c}` : ""}`}
      style={stil({ "--x": x, "--y": y, "--z": z, "--w": w, "--d": d, "--h": h, "--i": i, ...st })}
    >
      <b />
      <b />
      <b />
      {children}
    </i>
  );
}

export function F({ x, y, z = 0, w, d, i, c, st }: Poz & { w: number; d: number }) {
  return <i className={`s3-f${c ? ` ${c}` : ""}`} style={stil({ "--x": x, "--y": y, "--z": z, "--w": w, "--d": d, "--i": i, ...st })} />;
}

export function B({ x, y, z = 0, r, i, c, st }: Poz & { r: number }) {
  return <i className={`s3-bb${c ? ` ${c}` : ""}`} style={stil({ "--x": x, "--y": y, "--z": z, "--r": r, "--i": i, ...st })} />;
}

/** S — „спрайт": плоска карта (телефон, прозорец, етикет), изправена към
 *  зрителя и стъпила с долния си среден край в точка (x, y, z) от масата.
 *  Не е наклонена спрямо екрана → текстът в нея остава четим. */
export function S({ x, y, z = 0, w, h, i, c, st, children }: Poz & { w: number; h: number }) {
  return (
    <i
      className={`s3-s${c ? ` ${c}` : ""}`}
      style={stil({ "--x": x, "--y": y, "--z": z, "--sw": w, "--sh": h, "--i": i, ...st })}
    >
      {children}
    </i>
  );
}

/** Сянка на пода под предмет (мека елипса). */
export function Ten({ x, y, w, d }: { x: number; y: number; w: number; d: number }) {
  return <F x={x - w / 2} y={y - d / 2} w={w} d={d} c="s3-ten" />;
}
