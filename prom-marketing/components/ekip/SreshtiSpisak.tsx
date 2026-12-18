import type { SreshtaFiltarRed } from "@/lib/team/sreshti-filtar";
import { bukerEtiket, IZHOD_LABEL, IZHOD_TON, type Buker } from "@/lib/team/sreshti-filtar-rules";
import type { NoteViewer } from "@/lib/team/sreshta-belezhki";
import { CopyLink } from "./KalendarTools";
import { viberGrupaTekst } from "@/lib/team/viber-grupa-rules";
import { fmtSofia } from "@/lib/team/time";
import { EK_EMPTY, EK_H2, ekBadge } from "./ui";
import { ProduktChip } from "./ProduktChip";
import { MeetingCall } from "./MeetingCall";
import { MeetingNotes } from "./MeetingNotes";
import { ZatvorenChipView } from "./ZatvorenKarta";
import { zapisaPorednaEtiket } from "@/lib/team/bukval-rules";

/**
 * „📅 Срещите“ в Звънене — всяка среща по филтрите (09.12.2026, Сезер: „да видя кой,
 * що и къде… как се е случило“): за кое е, как е минала, кой я записа и кой я води.
 * На предстоящите — „📵 Не вдигна“ / „✅ Вдигна“ за обаждането преди часа.
 */

function kojZapisa(b: Buker): string {
  switch (b.vid) {
    case "sam":
      return "🙋 записа се сам";
    case "eli":
      return "🤖 записа Ели";
    case "ekip":
      return "✍️ записа екипът";
    default:
      return `✍️ записа ${b.ime}`;
  }
}

export function SreshtiSpisak({
  rows,
  viewer,
  praznoText,
  vKartite,
}: {
  rows: SreshtaFiltarRed[];
  viewer: NoteViewer | null;
  praznoText: string;
  /** срещите, които вече са в картите „Съобщения за срещите“ горе — там са и бутоните за обаждането */
  vKartite?: ReadonlySet<string>;
}) {
  return (
    <section className="space-y-2">
      <h2 className={`${EK_H2} text-emerald-300`}>📅 Срещите · {rows.length}</h2>
      {rows.length === 0 ? (
        <p className={EK_EMPTY}>{praznoText}</p>
      ) : (
        <ul className="divide-y divide-white/5 rounded-2xl border border-white/10">
          {rows.map((r) => {
            const zhiva = r.izhod === null;
            return (
              <li key={r.id} data-sreshta={r.id} className="space-y-1 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{r.ime}</span>
                  <span className="text-[var(--color-text-secondary)]">{fmtSofia(r.whenIso)}</span>
                </div>
                <p className="flex flex-wrap items-center gap-1.5">
                  <ProduktChip produkt={r.produkt} small />
                  {r.izhod ? (
                    <span className={ekBadge(IZHOD_TON[r.izhod])}>{IZHOD_LABEL[r.izhod]}</span>
                  ) : r.predstoi ? (
                    <span className={ekBadge("cyan")}>🗓 Предстои</span>
                  ) : (
                    <span className={ekBadge("amber")}>⏳ Без изход</span>
                  )}
                  <ZatvorenChipView z={r.zatvoren} />
                  {zhiva && r.neVdigna && r.zvan && (
                    <span className={ekBadge("amber")} title={r.zvan.by ? `звъня ${r.zvan.by}` : undefined}>
                      📵 Не вдигна · {fmtSofia(r.zvan.at)}
                    </span>
                  )}
                </p>
                <p className="text-xs text-[var(--color-text-tertiary)]">
                  {r.bukval ? `👤 Букна: ${r.bukval.ime} · ✍️ ${zapisaPorednaEtiket(r.poredna, bukerEtiket(r.buker))}` : kojZapisa(r.buker)} · 💼 води {r.closer ?? "Ивайло"}
                  {r.phone && (
                    <>
                      {" · "}
                      <a href={`tel:${r.phone}`} className="text-[var(--color-accent-cyan)]">
                        📞 {r.phone}
                      </a>
                    </>
                  )}
                </p>
                {r.business && <p className="text-xs text-[var(--color-text-tertiary)]">🧭 {r.business}</p>}
                {/* Обаждането за потвърждение — преди часа; след него изходът го отбелязва водещият. */}
                {r.predstoi && !vKartite?.has(r.id) && <MeetingCall bookingId={r.id} neVdigna={r.neVdigna} />}
                {/* Групата с лийда (15.12.2026) — за предстоящите, които нямат карта горе. */}
                {r.predstoi && !vKartite?.has(r.id) && (
                  <CopyLink url={viberGrupaTekst({ name: r.ime, whenIso: r.whenIso, closer: r.closer, meetingUrl: r.meetingUrl ?? null })} label="📋 Текст за Viber група" />
                )}
                <MeetingNotes bookingId={r.id} notes={r.notes} viewer={viewer} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
