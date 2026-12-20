/* =====================================================================
   Дребните части на сцените: телефон, балончета, редове „текст",
   аватар, етикет, точки на каналите. Само HTML + CSS (scena3d-ui.css).
   ===================================================================== */
import type { CSSProperties, ReactNode } from "react";

/** ред „текст" (сива лента) с дължина d в % */
export const Red = ({ d = 100, c }: { d?: number; c?: string }) => (
  <i className={`s3-red${c ? ` ${c}` : ""}`} style={{ ["--dl" as string]: `${d}%` } as CSSProperties} />
);

export const Av = ({ c }: { c?: string }) => <i className={`s3-av${c ? ` ${c}` : ""}`} />;

export const Chip = ({ children, c }: { children: ReactNode; c?: string }) => (
  <b className={`s3-chip${c ? ` ${c}` : ""}`}>{children}</b>
);

/** изправен телефон с екран */
export const Tel = ({ children, c }: { children: ReactNode; c?: string }) => (
  <span className={`s3-tel${c ? ` ${c}` : ""}`}>
    <span className="s3-tel-ekran">{children}</span>
  </span>
);

/** балонче: in = от клиента, out = от агента */
export const Balon = ({ out, redove, c, children }: { out?: boolean; redove: number[]; c?: string; children?: ReactNode }) => (
  <span className={`s3-b ${out ? "s3-b-out" : "s3-b-in"}${c ? ` ${c}` : ""}`}>
    {redove.map((d, i) => (
      <Red key={i} d={d} />
    ))}
    {children}
  </span>
);

export const Pishe = ({ c }: { c?: string }) => (
  <span className={`s3-b s3-b-in s3-pishe${c ? ` ${c}` : ""}`}>
    <i />
    <i />
    <i />
  </span>
);

/** малка карта „контакт": аватар + два реда */
export const Kontakt = ({ c, av }: { c?: string; av?: string }) => (
  <span className={`s3-kontakt-karta${c ? ` ${c}` : ""}`}>
    <Av c={av} />
    <span className="s3-kontakt-redove">
      <Red d={90} />
      <Red d={60} />
    </span>
  </span>
);

/** календарче: заглавна ивица и 12 клетки; една се отбелязва */
export const Kalendar = ({ c }: { c?: string }) => (
  <span className={`s3-kal${c ? ` ${c}` : ""}`}>
    <i className="s3-kal-glava" />
    <span className="s3-kal-mreja">
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} className={i === 6 ? "s3-kal-den" : undefined} />
      ))}
    </span>
  </span>
);
