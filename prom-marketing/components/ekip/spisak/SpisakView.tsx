import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import type { DashChovek, DashPeriod } from "@/lib/team/dashboard-types";
import { DASH_PERIODI, DASH_PERIOD_LABEL, DASH_PROIZHOD_LABEL } from "@/lib/team/dashboard-types";
import type { Spisak, SpisakRed } from "@/lib/team/spisak-rules";
import { spisakHref, type SpisakFiltri } from "@/lib/team/spisak-metriki";
import { EK_CARD, EK_EMPTY, EkPageHead, ekBadge } from "@/components/ekip/ui";
import { chasSofia, eur, num, pct } from "@/components/ekip/dashboard/format";

const PILL = "inline-flex h-8 items-center rounded-full px-3 text-[13px] font-medium whitespace-nowrap";
const PILL_ON = `${PILL} bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)]`;
const PILL_OFF = `${PILL} border border-white/10 text-[var(--color-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--color-text-primary)]`;

const VID_LABEL: Record<SpisakRed["vid"], string> = { liid: "Лийд", obazhdane: "Обаждане", sreshta: "Среща", sdelka: "Сделка", oferta: "Оферта" };

function den(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", day: "2-digit", month: "2-digit", year: "2-digit" }).format(d);
}

function Kartonche({ r }: { r: SpisakRed }) {
  const ime = r.ime?.trim() || "Без име";
  return r.kontaktId ? (
    <Link href={`/ekip/liid/${r.kontaktId}`} className="inline-flex items-center gap-1 font-medium text-[var(--color-accent-cyan)] hover:underline">
      {ime}
      <ExternalLink aria-hidden className="size-3 shrink-0 opacity-70" />
    </Link>
  ) : (
    <span className="font-medium text-[var(--color-text-primary)]">{ime}</span>
  );
}

function Kto({ r }: { r: SpisakRed }) {
  if (r.vid === "sreshta") {
    return (
      <span>
        записа: {r.chovek ?? "—"}
        {r.vodi && <span className="text-[var(--color-text-tertiary)]"> · води: {r.vodi}</span>}
      </span>
    );
  }
  return <span>{r.chovek ?? "—"}</span>;
}

function Kak({ r }: { r: SpisakRed }) {
  return (
    <span>
      {r.izhod}
      {r.vid === "sreshta" && r.chas && r.chas !== r.at && <span className="text-[var(--color-text-tertiary)]"> · час {den(r.chas)} {chasSofia(r.chas)}</span>}
      {r.suma != null && <span className="font-semibold"> · {eur(r.suma)}</span>}
    </span>
  );
}

function Redove({ redove }: { redove: SpisakRed[] }) {
  if (redove.length === 0) return <div className={EK_EMPTY}>Няма редове.</div>;
  return (
    <>
      {/* ≥ 768 px — таблица */}
      <div className="-mx-4 hidden overflow-x-auto px-4 md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-[var(--color-text-secondary)]">
              <th className="px-2 py-2 font-medium">#</th>
              <th className="px-2 py-2 font-medium">Кога</th>
              <th className="px-2 py-2 font-medium">Кой (лийдът)</th>
              <th className="px-2 py-2 font-medium">Човек от екипа</th>
              <th className="px-2 py-2 font-medium">Изход</th>
              <th className="px-2 py-2 font-medium">Произход</th>
            </tr>
          </thead>
          <tbody>
            {redove.map((r, i) => (
              <tr key={r.key} className="border-t border-white/5 align-top">
                <td className="px-2 py-2 tabular-nums text-[var(--color-text-tertiary)]">{i + 1}</td>
                <td className="whitespace-nowrap px-2 py-2 tabular-nums">
                  {den(r.at)} <span className="text-[var(--color-text-tertiary)]">{chasSofia(r.at)}</span>
                </td>
                <td className="px-2 py-2">
                  <Kartonche r={r} />
                  <span className="ml-1.5 text-xs text-[var(--color-text-tertiary)]">{VID_LABEL[r.vid]}</span>
                </td>
                <td className="px-2 py-2 text-[var(--color-text-secondary)]">
                  <Kto r={r} />
                </td>
                <td className="px-2 py-2">
                  <Kak r={r} />
                </td>
                <td className="px-2 py-2 text-[var(--color-text-secondary)]">{r.proizhod ? DASH_PROIZHOD_LABEL[r.proizhod] : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* < 768 px — карти */}
      <ol className="space-y-2 md:hidden">
        {redove.map((r, i) => (
          <li key={r.key} className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-sm">
            <div className="flex items-start justify-between gap-2">
              <Kartonche r={r} />
              <span className="shrink-0 text-xs tabular-nums text-[var(--color-text-tertiary)]">#{i + 1}</span>
            </div>
            <p className="mt-0.5 text-xs tabular-nums text-[var(--color-text-tertiary)]">
              {VID_LABEL[r.vid]} · {den(r.at)} {chasSofia(r.at)}
              {r.proizhod ? ` · ${DASH_PROIZHOD_LABEL[r.proizhod]}` : ""}
            </p>
            <p className="mt-1">
              <Kak r={r} />
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
              <Kto r={r} />
            </p>
          </li>
        ))}
      </ol>
    </>
  );
}

export function SpisakView({
  spisak,
  period,
  filtri,
  hora,
  periodQ,
  smetnatoV,
  bezLichniSreshti = false,
}: {
  spisak: Spisak;
  period: DashPeriod;
  filtri: SpisakFiltri;
  hora: Map<string, DashChovek>;
  /** периодът като параметри: { p } или { ot, do } */
  periodQ: { p?: string; ot?: string; do?: string };
  smetnatoV: string;
  /** членът гледа срещи: изгледът му крие личните срещи на Ивайло (както в „Табло“) */
  bezLichniSreshti?: boolean;
}) {
  const ime = (k: string) => hora.get(k)?.name ?? k;
  const filtriTekst = [
    filtri.kto && `Човек: ${ime(filtri.kto)}`,
    filtri.zapisal && `Записал: ${filtri.zapisal.split(",").map(ime).join(", ")}`,
    filtri.vodi && `Води: ${ime(filtri.vodi)}`,
    filtri.proizhod && `Произход: ${DASH_PROIZHOD_LABEL[filtri.proizhod]}`,
    filtri.produkt && `Продукт: ${filtri.produkt === "ai_avtomatizacii" ? "🏢 AI автоматизации" : filtri.produkt === "programa" ? "🎓 Програма" : "не личи"}`,
  ].filter(Boolean) as string[];
  const golyamo = spisak.vid === "procent" ? pct(spisak.value) : num(spisak.value);
  const { m, ...bezM } = filtri;
  const tabloQ = new URLSearchParams({ ...(periodQ as Record<string, string>), ...(filtri.kto ? { kto: filtri.kto } : {}) }).toString();

  return (
    <main className="space-y-4 px-4 py-4">
      <Link href={`/ekip/dashboard${tabloQ ? `?${tabloQ}` : ""}`} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
        <ArrowLeft aria-hidden className="size-4" /> Табло със същия период
      </Link>
      <EkPageHead title={`Откъде идва числото: ${spisak.label}`} sub={`${period.label} · ${period.opisanie}${filtriTekst.length ? ` · ${filtriTekst.join(" · ")}` : ""}`} />

      <section className={EK_CARD} aria-label="Числото">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
          <p className="text-[34px] font-semibold leading-none tabular-nums text-[var(--color-text-primary)]">{golyamo}</p>
          {spisak.vid === "procent" && (
            <p className="text-sm text-[var(--color-text-secondary)]">
              = {num(spisak.chislitel)} от {num(spisak.znamenatel)}
            </p>
          )}
        </div>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          <span className="font-semibold text-[var(--color-text-primary)]">Как се смята: </span>
          {spisak.kakSeSmyata}
        </p>
        <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">Редовете са извадени със същите правила като числото в таблото: бройката им е самото число. Клик на името отваря картона.</p>
        {bezLichniSreshti && <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">Без личните срещи на Ивайло.</p>}
      </section>

      <nav aria-label="Период" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-2">
          {DASH_PERIODI.map((key) => (
            <li key={key}>
              <Link href={spisakHref({ p: key }, { m, ...bezM })} aria-current={period.key === key ? "page" : undefined} className={period.key === key ? PILL_ON : PILL_OFF}>
                {DASH_PERIOD_LABEL[key]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {spisak.grupi.map((g, i) => (
        <section key={g.key} className={EK_CARD} aria-label={g.label}>
          <h2 className="mb-3 flex flex-wrap items-center gap-2 text-base font-semibold">
            {g.label}
            <span className={ekBadge(spisak.vid === "procent" && i === 0 ? "cyan" : "neutral")}>{num(g.redove.length)}</span>
          </h2>
          <Redove redove={g.redove} />
        </section>
      ))}

      <p className="text-xs text-[var(--color-text-tertiary)]">Обновено {chasSofia(smetnatoV)}</p>
    </main>
  );
}

export default SpisakView;
