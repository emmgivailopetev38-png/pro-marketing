/**
 * Мигновеният екран при смяна на страница в /admin (24.12.2026) — менюто идва от layout-а
 * и стои на място, а тук излизат сиви блокове на мястото на съдържанието, докато сървърът
 * чете данните. Преди кликът в менюто стоеше „замръзнал“ на старата страница.
 * Само изглед: без данни, без заявки.
 *
 * Скелетът не знае кой гледа, затова носи и двата вида: новият (.adm-skelet) се вижда само
 * под .adm3 (собственикът), старият — за гледащия „Демо“ (admin-vizia-kozha.css).
 */
export default function AdminLoading() {
  return (
    <div className="min-h-screen" aria-busy="true">
      <span className="sr-only" role="status">
        Зарежда се…
      </span>
      <div className="adm-skelet px-4 pt-2 md:px-7" aria-hidden>
        <div className="adm-skelet-red h-10 w-64 max-w-[70%]" />
        <div className="adm-skelet-red mt-3 h-5 w-96 max-w-[90%]" />
        <div className="adm-skelet-blok mt-7 h-64" />
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <div className="adm-skelet-blok h-44" />
          <div className="adm-skelet-blok h-44" />
          <div className="adm-skelet-blok h-44" />
        </div>
      </div>
      <div className="adm-skelet-staro cc-content animate-pulse space-y-6 p-5 md:p-8" aria-hidden>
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
