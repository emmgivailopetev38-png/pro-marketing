/**
 * Мигновеният екран при смяна на страница в /ekip (24.12.2026).
 *
 * Преди: клик в менюто → екранът стои „замръзнал“ на старата страница, докато сървърът
 * прочете данните (0,6–1,8 s), и не личи, че кликът е приет. Сега рамката излиза на мига —
 * менюто вляво, лентата горе и сиви блокове на мястото на съдържанието — и данните я
 * заместват, щом дойдат. Next зарежда тази рамка предварително за линковете на екрана.
 *
 * Само изглед: без данни, без заявки. Менюто тук е празна „сянка“ на истинското
 * (components/ekip/EkipHeader.tsx) — същото място, размер и цвят, за да няма подскачане;
 * класът `ekip-sidebar` държи отстъпа вляво от app/ekip/layout.tsx. Входът и поканата
 * имат собствен празен loading.tsx — там меню няма.
 */
const MENU = [72, 56, 64, 48, 68, 52, 60, 44, 66, 54];

export default function EkipLoading() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Зарежда се…
      </span>
      <aside className="ekip-sidebar fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[#0c1a2e] lg:flex" aria-hidden>
        <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#155eef] text-[13px] font-bold text-white">PM</span>
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold leading-tight text-white">ProMarketing</span>
            <span className="block truncate text-[11px] leading-tight text-[#7e8ca6]">Sales CRM</span>
          </span>
        </div>
        <div className="mx-3 mb-3 h-11 rounded-lg bg-white/[0.06]" />
        <div className="space-y-2.5 px-5">
          {MENU.map((w, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <span className="h-[17px] w-[17px] shrink-0 rounded bg-white/[0.08]" />
              <span className="h-3 rounded bg-white/[0.08]" style={{ width: `${w}%` }} />
            </div>
          ))}
        </div>
      </aside>
      <div className="ekip-topbar sticky top-0 z-20 border-b border-white/10 bg-[var(--color-bg-void)]/90 px-4 py-3 lg:px-6" aria-hidden>
        <div className="h-5 w-44 animate-pulse rounded bg-white/10 lg:h-7" />
      </div>
      <div className="mx-auto max-w-5xl animate-pulse space-y-4 px-4 py-4 pb-24" aria-hidden>
        <div className="h-7 w-56 rounded-lg bg-white/10" />
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-full bg-white/[0.07]" />
          <div className="h-9 w-32 rounded-full bg-white/[0.07]" />
          <div className="h-9 w-24 rounded-full bg-white/[0.07]" />
        </div>
        <div className="h-36 rounded-2xl border border-white/10 bg-white/[0.03]" />
        <div className="h-36 rounded-2xl border border-white/10 bg-white/[0.03]" />
        <div className="h-36 rounded-2xl border border-white/10 bg-white/[0.03]" />
      </div>
    </div>
  );
}
