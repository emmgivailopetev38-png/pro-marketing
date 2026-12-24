import type { CSSProperties, JSX } from "react";

/**
 * Подсказката при посочване или фокус. Чист CSS: показва се, когато родителят с клас
 * „viz-zona“ е посочен. Стои вътре в графиката: вляво се закача за левия край на зоната,
 * вдясно за десния, затова не излиза от панела; на тясно застава над графиката. За четец данните са в „Числата“.
 */
export function Podskazka(props: {
  zaglavie: string;
  redove?: { ime?: string; stoinost: string; cvyat?: string }[];
  /** Къде по ширината е зоната, в проценти: решава накъде се отваря. */
  x: number;
}): JSX.Element {
  const { zaglavie, redove = [], x } = props;
  return (
    <span className="viz-podskazka" data-strana={x > 50 ? "d" : "l"} style={{ "--x": `${Math.round(x)}` } as CSSProperties} aria-hidden>
      <b>{zaglavie}</b>
      {redove.map((r, i) => (
        <span key={i}>
          {r.cvyat ? <i className="viz-znak" style={{ background: r.cvyat }} /> : null}
          {r.ime ? <em>{r.ime}</em> : null}
          <strong>{r.stoinost}</strong>
        </span>
      ))}
    </span>
  );
}
