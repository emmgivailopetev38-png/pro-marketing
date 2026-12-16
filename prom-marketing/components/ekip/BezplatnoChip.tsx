import { BEZPLATNO_ETIKET } from "@/lib/leads/bezplatno";

/**
 * „🆓 Търси безплатно“ — във формата е отбелязал, че търси само безплатни неща
 * (lib/leads/bezplatno.ts, 16.12.2026). Без hooks: върви и в сървърни, и в клиентски.
 */
export function BezplatnoChip({ show, small = false }: { show: boolean | null | undefined; small?: boolean }) {
  if (!show) return null;
  return (
    <span
      title="Във формата е отбелязал, че търси само безплатни неща. Не се звъни за продажба."
      data-bezplatno
      className={`inline-flex items-center whitespace-nowrap rounded-full border border-emerald-400/45 bg-emerald-400/10 font-semibold text-emerald-200 ${small ? "px-2 py-px text-[11px]" : "px-2.5 py-0.5 text-xs"}`}
    >
      {BEZPLATNO_ETIKET}
    </span>
  );
}
