"use client";
import type { EkipActionResult } from "@/lib/team/types";
import { MeetingOutcome } from "./MeetingOutcome";

/**
 * Под „Записах среща“ (30.11.2026, Теодор): човекът има минала среща без изход — бутоните
 * за изхода (петте, 02.12.2026) излизат веднага тук, без да се ходи в „💼 Продажби“ или „📅 Календар“.
 */
export function VisyashtiSreshti({ items, name }: { items?: EkipActionResult["hanging"]; name: string }) {
  if (!items?.length) return null;
  return (
    <div className="mt-2 space-y-2 rounded-lg border border-amber-400/40 bg-amber-400/[0.07] px-3 py-2 text-xs text-amber-200">
      {items.map((h) => (
        <div key={h.id}>
          <p className="font-semibold">⚠️ Срещата от {h.when} стои без изход — отбележи я:</p>
          {h.canMark ? (
            <MeetingOutcome bookingId={h.id} name={name} when={h.when} />
          ) : (
            <p className="mt-0.5 text-[var(--color-text-tertiary)]">Отбелязва я водещият ѝ — в „📅 Календар“ или „💼 Продажби“.</p>
          )}
        </div>
      ))}
    </div>
  );
}
