import { loadEkipLinkove } from "@/lib/team/ekip-linkove";

/**
 * „📅 Час при Рей или Дани“ (15.12.2026, Ивайло: „календарите на Рей и Дани да влязат в системата“).
 * Линковете за записване при RevStream (разбор и анализ на разговор, ролева игра, обсъждане)
 * стоят в таблица ekip_linkove (vid = 'sesia') и досега се виждаха само в „Тренировка“.
 * Тук са на видно място в „Календар“, за клоузърите и сетъра. Няма линкове → нищо не се показва.
 */
export async function SesiiRevStream() {
  const sesii = await loadEkipLinkove("sesia");
  if (sesii.length === 0) return null;
  return (
    <section
      id="sesii"
      className="space-y-2 rounded-2xl border border-[var(--color-accent-cyan)]/30 bg-[var(--color-accent-cyan)]/[0.05] p-4"
    >
      <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">📅 Час при Рей или Дани · RevStream</h2>
      <p className="text-xs text-[var(--color-text-secondary)]">
        Запиши си час за разбор и анализ на твой записан разговор, за ролева игра или за обсъждане. Избираш свободен час в техния календар.
      </p>
      <ul className="flex flex-wrap gap-2">
        {sesii.map((l) => (
          <li key={l.id}>
            <a
              href={l.url}
              target="_blank"
              rel="noreferrer"
              title={l.opisanie ?? undefined}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 px-4 py-2 text-sm font-semibold text-[var(--color-accent-cyan)]"
            >
              {l.ime} <span className="text-xs">Запази час →</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
