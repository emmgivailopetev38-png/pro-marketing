/**
 * Мигновеният екран при смяна на страница в /admin (24.12.2026) — менюто идва от layout-а
 * и стои на място, а тук излизат сиви блокове на мястото на съдържанието, докато сървърът
 * чете данните. Преди кликът в менюто стоеше „замръзнал“ на старата страница.
 * Само изглед: без данни, без заявки.
 */
export default function AdminLoading() {
  return (
    <div className="min-h-screen" aria-busy="true">
      <span className="sr-only" role="status">
        Зарежда се…
      </span>
      <div className="cc-content animate-pulse space-y-6 p-5 md:p-8" aria-hidden>
        <div className="cc-panel h-20" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="cc-panel h-28" />
          <div className="cc-panel h-28" />
          <div className="cc-panel h-28" />
          <div className="cc-panel h-28" />
        </div>
        <div className="cc-panel h-72" />
        <div className="cc-panel h-48" />
      </div>
    </div>
  );
}
