import { PRODUKT_INFO, type Produkt } from "@/lib/leads/produkt";

const CLS: Record<Produkt, string> = {
  ai_avtomatizacii: "border-sky-400/45 bg-sky-400/10 text-sky-200",
  programa: "border-violet-400/45 bg-violet-400/10 text-violet-200",
};

/**
 * „🏢 AI автоматизации“ / „🎓 Програма“ — за кое е лийдът (lib/leads/produkt.ts).
 * Без продукт — нищо. Без hooks: върви и в сървърни, и в клиентски компоненти.
 * `small` — за редовете в списъците.
 */
export function ProduktChip({ produkt, small = false, className = "" }: { produkt: Produkt | null | undefined; small?: boolean; className?: string }) {
  if (!produkt || !PRODUKT_INFO[produkt]) return null;
  const p = PRODUKT_INFO[produkt];
  return (
    <span
      title={p.hint}
      data-produkt={produkt}
      className={`inline-flex items-center whitespace-nowrap rounded-full border font-semibold ${small ? "px-2 py-px text-[11px]" : "px-2.5 py-0.5 text-xs"} ${CLS[produkt]} ${className}`}
    >
      {p.label}
    </span>
  );
}
