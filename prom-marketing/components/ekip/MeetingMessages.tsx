import { MEETING_MSG_ICON, MEETING_MSG_KINDS, MEETING_MSG_LABEL, meetingMessage, type MeetingMsgKind } from "@/lib/team/sreshta-saobshtenia";
import type { MeetingMsgRow } from "@/lib/team/sreshti";
import type { NoteViewer } from "@/lib/team/sreshta-belezhki";
import { fmtSofia } from "@/lib/team/time";
import { MessageBox } from "./MessageBox";
import { MeetingCancel } from "./MeetingCancel";
import { CopyPhone } from "./CopyPhone";
import { MeetingNotes } from "./MeetingNotes";
import { ProduktChip } from "./ProduktChip";
import { MeetingCall } from "./MeetingCall";
import { CopyLink } from "./KalendarTools";
import { viberGrupaTekst } from "@/lib/team/viber-grupa-rules";

/**
 * „Съобщения за срещите“ на /ekip: за всяка предстояща среща — кое съобщение е
 * на ред (потвърждение с линка · напомняне ден преди · напомняне малко преди),
 * готово за копиране и пращане по Viber. Пратеното се отбелязва и не излиза пак.
 */
export function MeetingMessages({
  rows,
  setterName,
  viewer,
  neVdigna,
}: {
  rows: MeetingMsgRow[];
  setterName: string;
  viewer: NoteViewer | null;
  /** срещите, на чието обаждане за потвърждение не е вдигнал: id → кога (09.12.2026) */
  neVdigna?: ReadonlyMap<string, string>;
}) {
  if (rows.length === 0) return null;
  const due = rows.filter((r) => r.due);
  const rest = rows.filter((r) => !r.due);
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-fuchsia-300">
        💜 Съобщения за срещите · {due.length} за пращане
      </h2>
      <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">
        Потвърждение с линка веднага след записването, напомняне ден преди и малко преди часа. Копирай → отвори Viber →
        прати → „Изпратих“, за да не излиза пак. Текстът може да се редактира преди копиране. Тук са само живите срещи:
        отменената изчезва сама, а преместената излиза с новия час и напомнянията тръгват отначало.
      </p>
      {/* Процесът с групата (оперативката на 10.12.2026 — идеята е на Сезер, Ивайло я одобри):
          група сетър + клоузър + човека вдига show-up (в предишния екип на Сезер: от ~50 на 75 %).
          Стои тук, за да е пред очите при всяко потвърждение; нищо не смята, само напомня. */}
      <details className="rounded-2xl border border-fuchsia-400/25 bg-fuchsia-400/[0.04] p-3 text-[13px] leading-5 text-[var(--color-text-secondary)]">
        <summary className="cursor-pointer font-semibold text-[var(--color-text-primary)]">
          📱 Групата във Viber след „Записах среща“ — петте стъпки (вдигат show-up)
        </summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>
            Групата се прави <b>още в разговора</b>: „Сега правя група с мен и специалиста от екипа — излиза ли ти?“ (ако човекът няма номера ти, не може да бъде добавен по-късно).
          </li>
          <li>
            Име на групата: <b>името на човека · ден и час на срещата</b>; снимката — логото на ProMarketing.
          </li>
          <li>Ти го представяш пред клоузъра с 1–2 изречения: с какво се занимава и какво иска.</li>
          <li>Клоузърът праща кратко видео-кръгче: „Здравей, аз съм …, ще се видим в …“.</li>
          <li>Видеото за гледане преди срещата + въпросът „Какво точно искаш да получиш от разговора?“ — просто и делово, без „как мина денят ти“.</li>
        </ol>
      </details>
      {due.map((r) => (
        <Row key={r.bookingId} r={r} kind={r.due as MeetingMsgKind} setterName={setterName} viewer={viewer} neVdignaAt={neVdigna?.get(r.bookingId) ?? null} open />
      ))}
      {rest.length > 0 && (
        <details className="rounded-2xl border border-white/10 p-3">
          <summary className="cursor-pointer text-xs text-[var(--color-text-secondary)]">
            Другите предстоящи срещи · {rest.length} (нищо за пращане в момента; отвори, ако искаш да пратиш пак)
          </summary>
          <div className="mt-3 space-y-3">
            {rest.map((r) => (
              <Row key={r.bookingId} r={r} kind={null} setterName={setterName} viewer={viewer} neVdignaAt={neVdigna?.get(r.bookingId) ?? null} open={false} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

function Row({
  r,
  kind,
  setterName,
  viewer,
  neVdignaAt,
  open,
}: {
  r: MeetingMsgRow;
  kind: MeetingMsgKind | null;
  setterName: string;
  viewer: NoteViewer | null;
  neVdignaAt: string | null;
  open: boolean;
}) {
  const input = { name: r.name, whenIso: r.whenIso, meetingUrl: r.meetingUrl, setterName };
  const kinds: MeetingMsgKind[] = kind ? [kind] : MEETING_MSG_KINDS.filter((k) => k !== "noshow");
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-[var(--color-text-primary)]">{r.name}</h3>
          {/* За кое е и при кого е записан (08.12.2026, Сезер). */}
          <p className="mt-1 flex flex-wrap items-center gap-1.5">
            <ProduktChip produkt={r.produkt} small />
            <span
              data-vodi={r.closer ?? "ivailo"}
              className="inline-flex items-center whitespace-nowrap rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-px text-[11px] font-semibold text-emerald-200"
            >
              💼 води {r.closer ?? "Ивайло"}
            </span>
            {neVdignaAt && (
              <span className="inline-flex items-center whitespace-nowrap rounded-full border border-amber-400/45 bg-amber-400/10 px-2 py-px text-[11px] font-semibold text-amber-200">
                📵 не вдигна · {fmtSofia(neVdignaAt)}
              </span>
            )}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">
            {r.meetingUrl ? "🔗 с линк за срещата" : "📞 без линк · по телефона"}
            {r.bookedBy ? ` · записа ${r.bookedBy}` : " · през сайта / Ивайло"}
            {r.sent.length > 0 ? ` · пратени: ${r.sent.map((k) => MEETING_MSG_ICON[k]).join(" ")}` : ""}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-emerald-400/40 px-2 py-0.5 text-[11px] text-emerald-200">
          📅 {fmtSofia(r.whenIso)}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <a href={`tel:${r.phone}`} className="inline-block text-sm font-semibold text-[var(--color-accent-cyan)]">
          📞 {r.phone}
        </a>
        <CopyPhone phone={r.phone} />
        {/* Групата с лийда (15.12.2026): първият текст готов, само копиране — нищо не се записва. */}
        <CopyLink url={viberGrupaTekst({ name: r.name, whenIso: r.whenIso, closer: r.closer, meetingUrl: r.meetingUrl })} label="📋 Текст за Viber група" />
        {/* Отменена или преместена среща не бива да получава напомняне. Нов час се
            записва от картата му („Записах среща“) — старият час спира сам. */}
        <a
          href={`/ekip?vid=sreshti&q=${encodeURIComponent(r.phone)}`}
          className="rounded-lg border border-white/15 px-2.5 py-1 text-xs text-[var(--color-text-secondary)]"
          title="Отваря картата му — „Записах среща“ с новия час, старият спира сам"
        >
          🔁 Мести за друг час
        </a>
        <MeetingCancel bookingId={r.bookingId} name={r.name} when={fmtSofia(r.whenIso)} />
      </div>
      {/* Обаждането за потвърждение (09.12.2026, Сезер): „📵 Не вдигна“ я слага в едноименния филтър. */}
      <MeetingCall bookingId={r.bookingId} neVdigna={!!neVdignaAt} />
      <MeetingNotes bookingId={r.bookingId} notes={r.notes} viewer={viewer} />
      {open ? (
        kinds.map((k) => (
          <MessageBox
            key={k}
            title={`${MEETING_MSG_ICON[k]} ${MEETING_MSG_LABEL[k]}`}
            formal={meetingMessage(k, { ...input, formal: true })}
            informal={meetingMessage(k, { ...input, formal: false })}
            phone={r.phone}
            bookingId={r.bookingId}
            contactId={null}
            kind={k}
          />
        ))
      ) : (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs text-fuchsia-200/80">Прати пак някое от съобщенията</summary>
          {kinds.map((k) => (
            <MessageBox
              key={k}
              title={`${MEETING_MSG_ICON[k]} ${MEETING_MSG_LABEL[k]}`}
              formal={meetingMessage(k, { ...input, formal: true })}
              informal={meetingMessage(k, { ...input, formal: false })}
              phone={r.phone}
              bookingId={r.bookingId}
              contactId={null}
              kind={k}
            />
          ))}
        </details>
      )}
    </article>
  );
}
