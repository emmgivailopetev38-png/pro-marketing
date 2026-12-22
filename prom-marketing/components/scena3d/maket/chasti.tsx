/* =====================================================================
   Архитектурният макет: телата на 3D сцените (22.12.2026).

   Една проекция за всички сцени (аксонометрия: наклон 58°, завъртане 21°),
   една посока на светлината (слънце отпред-отляво-отгоре), истинска дебелина
   на всяко тяло. Масата има координати в пиксели: x надясно, y към зрителя,
   z нагоре. Телата:
   - Kub    призма с три лица, фаска по ръба и затъмняване в основата;
   - Plot   легнала плоча със заоблени ъгли (натрупани слоеве);
   - Panel  изправена плоча със заоблени ъгли: екран, карта, табела;
   - Cil    цилиндър · Sfera сфера · Pion мащабна фигурка (човек);
   - Pat    врязана пътека с пулс · Et етикет с водеща линия;
   - Senki  всички хвърлени сенки в един слой върху масата.
   Чист CSS 3D (maket-osnova.css), без WebGL. Всичко е декоративно.
   ===================================================================== */
import type { CSSProperties, ReactNode } from "react";

/** n гипс · a зелено · m светлозелено · d тъмнозелено · s метал · gl стъкло · r червен акцент */
export type Mat = "n" | "a" | "m" | "d" | "s" | "gl" | "r";
type Osn = { x: number; y: number; z?: number; c?: string; i?: number };

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
const st = (o: Record<string, string | number | undefined>) => o as CSSProperties;
const kl = (...a: (string | undefined | false)[]) => a.filter(Boolean).join(" ");
const z3 = (z: number) => `translateZ(${px(z)})`;

/** Група: пренася няколко тела заедно; (x, y, z) е началото ѝ. */
export function G({ x = 0, y = 0, z = 0, c, i, children }: Partial<Osn> & { children: ReactNode }) {
  return (
    <i className={kl("mk-g", c)} style={st({ left: px(x), top: px(y), transform: z ? z3(z) : undefined, "--i": i })}>
      {children}
    </i>
  );
}

export function Kub({
  x, y, z = 0, w, d, h, t = "n", c, i, pred, gore, strana,
}: Osn & { w: number; d: number; h: number; t?: Mat; pred?: ReactNode; gore?: ReactNode; strana?: string }) {
  return (
    <i
      className={kl("mk-k", `mk-${t}`, c)}
      style={st({ left: px(x), top: px(y), width: px(w), height: px(d), transform: z3(z), "--h": px(h), "--i": i })}
    >
      <b className="mk-k1">{gore}</b>
      <b className="mk-k2">{pred}</b>
      <b className={kl("mk-k3", strana)} />
    </i>
  );
}

/** Легнала плоча: слоеве през ~2 px → заоблени ъгли с истинска дебелина. */
export function Plot({
  x, y, z = 0, w, d, h, r = 6, t = "n", c, i, gore,
}: Osn & { w: number; d: number; h: number; r?: number; t?: Mat; gore?: ReactNode }) {
  const n = Math.max(1, Math.ceil(h / 2));
  return (
    <i
      className={kl("mk-p", `mk-${t}`, c)}
      style={st({ left: px(x), top: px(y), width: px(w), height: px(d), transform: z3(z), "--r": px(r), "--i": i })}
    >
      {Array.from({ length: n }, (_, k) => (
        <b key={k} className="mk-sl" style={st({ transform: z3((h * k) / n) })} />
      ))}
      <b className="mk-sl mk-sl-gore" style={st({ transform: z3(h) })}>
        {gore}
      </b>
    </i>
  );
}

/** Изправена плоча: (x, y, z) е средата на предния долен ръб; nak = наклон назад. */
export function Panel({
  x, y, z = 0, w, h, g = 6, r = 6, t = "n", nak = 0, c, i, lice, children,
}: Osn & { w: number; h: number; g?: number; r?: number; t?: Mat; nak?: number; lice?: string; children?: ReactNode }) {
  const n = Math.max(1, Math.ceil(g / 2));
  return (
    <i className={kl("mk-g", c)} style={st({ left: px(x), top: px(y), transform: z ? z3(z) : undefined, "--i": i })}>
      <i
        className={kl("mk-pan", `mk-${t}`)}
        style={st({
          left: px(-w / 2), top: px(-h), width: px(w), height: px(h),
          transform: `rotateX(${-90 + nak}deg)`, "--r": px(r),
        })}
      >
        {Array.from({ length: n }, (_, k) => (
          <b key={k} className="mk-reb" style={st({ transform: z3((-g * (n - k)) / n) })} />
        ))}
        <span className={kl("mk-lice", lice)}>{children}</span>
      </i>
    </i>
  );
}

export function Cil({ x, y, z = 0, r, h, t = "n", c, i }: Osn & { r: number; h: number; t?: Mat }) {
  const krag = { left: px(-r), top: px(-r), width: px(2 * r), height: px(2 * r) };
  return (
    <i className={kl("mk-g", `mk-${t}`, c)} style={st({ left: px(x), top: px(y), transform: z ? z3(z) : undefined, "--i": i })}>
      <b className="mk-cil-dolu" style={st(krag)} />
      <b className="mk-cil-tyalo" style={st({ left: px(-r), top: px(-h), width: px(2 * r), height: px(h) })} />
      <b className="mk-cil-gore" style={st({ ...krag, transform: z3(h) })} />
    </i>
  );
}

export function Sfera({ x, y, z = 0, r, t = "a", c, i }: Osn & { r: number; t?: Mat }) {
  return (
    <i className={kl("mk-g", `mk-${t}`, c)} style={st({ left: px(x), top: px(y), transform: z3(z + r), "--i": i })}>
      <b className="mk-sfera" style={st({ left: px(-r), top: px(-r), width: px(2 * r), height: px(2 * r) })} />
    </i>
  );
}

/** Мащабна фигурка, като хората в архитектурните макети. */
export function Pion({ x, y, z = 0, t = "n", c, i }: Osn & { t?: Mat }) {
  return (
    <i className={kl("mk-g", `mk-${t}`, c)} style={st({ left: px(x), top: px(y), transform: z ? z3(z) : undefined, "--i": i })}>
      <b className="mk-pion-osn" />
      <b className="mk-pion-tyalo" />
      <b className="mk-sfera mk-pion-glava" />
    </i>
  );
}

/** Врязана пътека по масата; pos = накъде тече пулсът. */
export function Pat({
  x, y, z = 0.4, w, d, pos = "x", i, c,
}: Osn & { w: number; d: number; pos?: "x" | "-x" | "y" | "-y" }) {
  const k = { x: "mk-pat-x", "-x": "mk-pat-x mk-pat-ob", y: "mk-pat-y", "-y": "mk-pat-y mk-pat-ob" }[pos];
  return (
    <i
      className={kl("mk-pat", k, c)}
      style={st({ left: px(x), top: px(y), width: px(w), height: px(d), transform: z3(z), "--i": i })}
    />
  );
}

/** Етикет: винаги към зрителя, пред всички тела, с водеща линия до обекта. */
export function Et({
  x, y, z = 0, linia = 0, t, c, children,
}: Osn & { linia?: number; t?: "ai" | "ok" | "red"; children: ReactNode }) {
  return (
    <>
      {linia ? (
        <i className="mk-g" style={st({ left: px(x), top: px(y), transform: z3(z) })}>
          <b className={kl("mk-linia", c)} style={st({ height: px(linia), top: px(-linia) })} />
        </i>
      ) : null}
      <i className="mk-et" style={st({ left: px(x), top: px(y), "--z": px(z + linia) })}>
        <span className="mk-et-m">
          <b className={kl("mk-chip", t && `mk-chip-${t}`, c)}>{children}</b>
        </span>
      </i>
    </>
  );
}

/** Табелка пред обект: малка наклонена плочка с дума. */
export function Tabela({ x, y, z = 0, w, t = "n", c, children }: Osn & { w: number; t?: Mat; children: ReactNode }) {
  return (
    <Panel x={x} y={y} z={z} w={w} h={15} g={4} r={3} nak={32} t={t} lice="mk-tabela" c={c}>
      {children}
    </Panel>
  );
}

/** Сянка: отпечатък (x, y, w, d) на тяло с височина h; k = клас за движение. */
export type Snk = [x: number, y: number, w: number, d: number, h: number, k?: string];

export function Senki({ s }: { s: Snk[] }) {
  return (
    <i className="mk-senki">
      {s.map(([x, y, w, d, h, k], i) => {
        const dx = h * 0.5;
        const dy = h * 0.3;
        const W = w + dx;
        const D = d + dy;
        const t = [
          [0, D], [0, dy], [dx, 0], [W, 0], [W, d], [w, D],
        ].map(([a, b]) => `${px(a)} ${px(b)}`).join(",");
        return (
          <i
            key={i}
            className={k}
            style={st({ left: px(x), top: px(y - dy), width: px(W), height: px(D), "--bl": px(1.6 + h * 0.028) })}
          >
            <b style={st({ clipPath: `polygon(${t})` })} />
            <u style={st({ left: 0, bottom: 0, width: px(w), height: px(d) })} />
          </i>
        );
      })}
    </i>
  );
}
