"use client";
import { useState } from "react";
import { BookingEmbed } from "./BookingEmbed";
import { CloserSlotPicker, type PickerCloser } from "./CloserSlotPicker";

/**
 * /booking с двама консултанти (29.11.2026): Георги е в Cal.com (вграденият
 * календар), другите клоузъри — от графика им в CRM-а. Така в един и същи час
 * се записват двама души — по един при всеки. Кой се показва първи се решава
 * на сървъра наполовина, за да се пълнят и двата календара.
 */
export function TeamCalendars({
  calLink,
  guests,
  firstName,
  others,
  startWith,
}: {
  calLink: string;
  guests?: string[];
  firstName: string;
  others: PickerCloser[];
  /** 0 = Cal.com календарът; 1.. = клоузърът от `others` */
  startWith: number;
}) {
  const [tab, setTab] = useState(Math.min(Math.max(startWith, 0), others.length));
  const tabs = [firstName, ...others.map((o) => o.name)];

  return (
    <div>
      {others.length ? (
        <div className="mb-3 px-2 pt-2 md:px-0 md:pt-0">
          <p className="mb-3 text-center text-sm text-[#a5b0c8]">
            Двама консултанти, по 60 минути. Не намираш удобен час при единия? Виж при другия.
          </p>
          <div role="tablist" className="mx-auto flex max-w-md gap-2 rounded-full border border-cyan-500/20 p-1">
            {tabs.map((t, i) => (
              <button
                key={`${t}-${i}`}
                type="button"
                role="tab"
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold transition ${
                  tab === i ? "bg-cyan-300 text-[#030308]" : "text-cyan-200 hover:bg-cyan-400/10"
                }`}
              >
                📅 {t}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {tab === 0 ? (
        <BookingEmbed calLink={calLink} guests={guests} />
      ) : (
        <CloserSlotPicker key={others[tab - 1].id} closer={others[tab - 1]} />
      )}
    </div>
  );
}
