import type { Karta } from "@/lib/site/otzivi-videa";

/** Картата на един видео отзив (v2 дизайн) — /otzivi и /t/<slug>. */
export function OtzivKarta({ k, media }: { k: Karta; /** Свой плейър на мястото на стандартния (/otzivi). */ media?: React.ReactNode }) {
  return (
    <article
      id={k.id}
      className="v2-card grid gap-5 md:grid-cols-[300px_1fr] md:gap-8"
      style={{ scrollMarginTop: 16, transform: "none" }}
    >
      {media ?? (
        <div className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-xl md:max-w-none" style={{ aspectRatio: "9 / 16", background: "#000" }}>
          <video
            controls
            playsInline
            preload="metadata"
            poster={k.poster}
            className="h-full w-full object-cover"
            aria-label={`Видео отзив: ${k.who}, ${k.role}`}
          >
            <source src={k.video} type="video/mp4" />
          </video>
        </div>
      )}

      <div className="flex min-w-0 flex-col gap-4">
        <p className="v2-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--v2-mint)" }}>
          📍 Реален кадър · {k.len}
        </p>
        <div>
          <p className="text-[18px] font-bold leading-snug" style={{ color: "var(--v2-ink)" }}>{k.who}</p>
          <p className="text-[14px]" style={{ color: "var(--v2-muted)" }}>{k.role}</p>
        </div>
        <blockquote
          className="border-l-2 pl-4 text-[clamp(1.15rem,2.4vw,1.45rem)] font-semibold leading-snug"
          style={{ borderColor: "var(--v2-cyan)", color: "var(--v2-ink)" }}
        >
          „{k.quote}“
          {k.cite && (
            <span className="mt-1 block text-[13px] font-normal" style={{ color: "var(--v2-faint)" }}>
              {k.cite}
            </span>
          )}
        </blockquote>
        <dl className="grid gap-3 text-[15px] leading-relaxed">
          <div>
            <dt className="v2-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--v2-faint)" }}>Резултатът</dt>
            <dd style={{ color: "var(--v2-ink)" }}>{k.rezultat}</dd>
          </div>
          {k.napravihme && (
            <div>
              <dt className="v2-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--v2-faint)" }}>Какво направихме</dt>
              <dd style={{ color: "var(--v2-muted)" }}>{k.napravihme}</dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}
