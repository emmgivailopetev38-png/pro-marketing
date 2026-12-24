"use client";
/* =====================================================================
   StoreViz — визуализациите на /ai-reshenia: три компактни „живи” мокъпа,
   които показват какво купува човек, вместо само да го четe.
   - AgentChatViz: агент отговаря на клиент (чат балони, изписват се)
   - LevelsViz: стълбата на CRM нивата (запълващи се сегменти)
   - DashboardViz: мини дашборд с растящи барове и брояч
   ===================================================================== */

export function AgentChatViz() {
  const MSGS = [
    { who: "client", text: "Здравейте, имате ли доставка до Варна?" },
    { who: "agent", text: "Здравейте! Да — 1-2 работни дни с Speedy. За поръчка днес до 16:00 тръгва още утре. 📦" },
    { who: "client", text: "Супер, а мога ли с наложен платеж?" },
    { who: "agent", text: "Разбира се. Оставете телефон и завършвам поръчката ви за 30 секунди." },
  ];
  return (
    <div className="v2-card h-full p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-[14.5px] font-bold text-[var(--pm-mut)]">AI агентът · чат на живо</span>
        <span className="flex shrink-0 items-center gap-1.5 text-[13.5px] font-bold text-[var(--pm-g)]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--pm-g)]" /> отговор за 8 сек
        </span>
      </div>
      <div className="space-y-2.5">
        {MSGS.map((m, i) => (
          <div
            key={i}
            className={`sv-msg max-w-[85%] rounded-2xl px-4 py-2.5 text-[15.5px] leading-snug ${
              m.who === "agent"
                ? "ml-auto rounded-br-md bg-[var(--pm-g)] text-white"
                : "rounded-bl-md bg-[var(--pm-soft)] text-[var(--pm-ink)]"
            }`}
            style={{ animationDelay: `${0.3 + i * 0.7}s` }}
          >
            {m.text}
          </div>
        ))}
      </div>
      <style>{`
        .sv-msg { animation: svPop 0.45s cubic-bezier(.22,1,.36,1) both; }
        @keyframes svPop { from { opacity: 0; transform: translateY(8px) scale(0.97); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .sv-msg { animation: none; } }
      `}</style>
    </div>
  );
}

export function LevelsViz() {
  const LEVELS = [
    { label: "Ниво 1 · CRM", color: "#a6d6ac", w: "40%" },
    { label: "Ниво 2 · + AI Автопилот", color: "#5fa877", w: "68%" },
    { label: "Ниво 3 · + Реклами", color: "#17693a", w: "86%" },
    { label: "Всичко · + Уебсайт", color: "#0f4d2a", w: "100%" },
  ];
  return (
    <div className="v2-card h-full p-5 md:p-6">
      <p className="mb-4 text-[14.5px] font-bold text-[var(--pm-mut)]">Нивата · всяко надгражда предишното</p>
      <div className="space-y-3.5">
        {LEVELS.map((l, i) => (
          <div key={l.label}>
            <div className="mb-1.5 text-[15px]">
              <span className="font-semibold text-[var(--pm-ink)]">{l.label}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-[var(--pm-soft)]">
              <div
                className="sv-bar h-full rounded-full"
                style={{
                  width: l.w,
                  background: l.color,
                  animationDelay: `${i * 0.25}s`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <style>{`
        .sv-bar { animation: svFill 1.1s cubic-bezier(.22,1,.36,1) both; transform-origin: left; }
        @keyframes svFill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @media (prefers-reduced-motion: reduce) { .sv-bar { animation: none; } }
      `}</style>
    </div>
  );
}

export function DashboardViz() {
  const BARS = [34, 48, 42, 60, 55, 74, 68, 88];
  return (
    <div className="v2-card h-full p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-[14.5px] font-bold text-[var(--pm-mut)]">Примерен дашборд · седмица по седмица</span>
        <span className="shrink-0 text-[14.5px] font-bold text-[var(--pm-g)]">↑ на автопилот</span>
      </div>
      <div className="relative flex h-[128px] items-end gap-2 border-b border-[var(--pm-line)]">
        {/* Числата долу са измислени за вида на таблото: да не се четат като наш резултат. */}
        <span className="absolute left-0 top-0 z-[1] rounded-md border border-dashed border-[var(--pm-g)] bg-white px-2 py-1 text-[13.5px] font-extrabold text-[var(--pm-g-d)]">
          примерни данни
        </span>
        {BARS.map((h, i) => (
          <div
            key={i}
            className="sv-dash flex-1 rounded-t-md"
            style={{
              height: `${h}%`,
              background: i === BARS.length - 1 ? "var(--pm-g)" : "#87c190",
              animationDelay: `${i * 0.1}s`,
            }}
          />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ["Лийдове", "+214%"],
          ["Отговор", "8 сек"],
          ["Ръчна работа", "−80%"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-[10px] bg-[var(--pm-soft)] px-2 py-2.5">
            <p className="text-[18px] font-extrabold leading-tight tabular-nums text-[var(--pm-ink)]">{v}</p>
            <p className="mt-0.5 text-[13.5px] leading-tight text-[var(--pm-faint)]">{k}</p>
          </div>
        ))}
      </div>
      <style>{`
        .sv-dash { animation: svRise 0.8s cubic-bezier(.22,1,.36,1) both; transform-origin: bottom; }
        @keyframes svRise { from { transform: scaleY(0); } to { transform: scaleY(1); } }
        @media (prefers-reduced-motion: reduce) { .sv-dash { animation: none; } }
      `}</style>
    </div>
  );
}
