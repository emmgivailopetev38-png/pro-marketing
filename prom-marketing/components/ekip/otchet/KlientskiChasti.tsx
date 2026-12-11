"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { EOD_VID_LABEL, type OtchetOpcia } from "@/lib/team/otchet-rules";
import { kopirai } from "@/components/ekip/CopyPhone";
import { BTN_VTOR, POLE } from "./nav";

/**
 * За собственика и мениджъра в „Моят ден“: чий отчет и за кой ден. Сменя адреса веднага;
 * без JavaScript работи като обикновена форма.
 */
export function IzborNaOtchet({
  basePath,
  keep,
  opcii,
  kto,
  tip,
  den,
  dnes,
}: {
  basePath: string;
  keep: Record<string, string>;
  opcii: OtchetOpcia[];
  kto: string;
  tip: string;
  den: string;
  dnes: string;
}) {
  const router = useRouter();
  function go(q: { kto: string; tip: string; den: string }) {
    const sp = new URLSearchParams(keep);
    sp.set("vid", "den");
    sp.set("kto", q.kto);
    sp.set("tip", q.tip);
    if (q.den) sp.set("den", q.den);
    router.push(`${basePath}?${sp.toString()}`);
  }
  const izbrano = `${kto}|${tip}`;
  const ima = opcii.some((o) => `${o.key}|${o.vid}` === izbrano);
  return (
    <form
      method="get"
      action={basePath}
      className="grid gap-3 sm:grid-cols-[1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const [k, t] = String(fd.get("kt") ?? "").split("|");
        go({ kto: k, tip: t, den: String(fd.get("den") ?? "") });
      }}
    >
      {Object.entries(keep).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label className="block space-y-1.5">
        <span className="text-[13px] text-[var(--color-text-secondary)]">Чий отчет</span>
        <select
          name="kt"
          defaultValue={ima ? izbrano : ""}
          onChange={(e) => {
            const [k, t] = e.currentTarget.value.split("|");
            if (k) go({ kto: k, tip: t, den });
          }}
          className={POLE}
        >
          {!ima && <option value="">Избери човек</option>}
          {opcii.map((o) => (
            <option key={`${o.key}|${o.vid}`} value={`${o.key}|${o.vid}`}>
              {o.name} · {EOD_VID_LABEL[o.vid]}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5">
        <span className="text-[13px] text-[var(--color-text-secondary)]">Ден</span>
        <input
          type="date"
          name="den"
          max={dnes}
          defaultValue={den}
          onChange={(e) => {
            const v = e.currentTarget.value;
            if (v) go({ kto, tip, den: v });
          }}
          className={`${POLE} tabular-nums`}
        />
      </label>
      <noscript>
        <button type="submit" className={BTN_VTOR}>
          Покажи
        </button>
      </noscript>
    </form>
  );
}

/** „Копирай за Google Sheets“ — редовете като TSV в клипборда, в колоните на листа на Рей. */
export function KopiraiTsv({ tsv, broi, label }: { tsv: string; broi: number; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={broi === 0}
      onClick={async () => {
        await kopirai(tsv);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }}
      className={`${BTN_VTOR} disabled:opacity-50`}
      title="Без заглавния ред. Пейстни под последния ред в листа на Рей."
    >
      {done ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {done ? `Копирани ${broi} реда` : label}
    </button>
  );
}
