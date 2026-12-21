"use client";

import { useRouter } from "next/navigation";
import type { DashChovek } from "@/lib/team/dashboard-types";

/**
 * „Човек“ — падащ списък, който сменя ?kto= веднага. Без JavaScript работи като
 * обикновена форма (бутонът „Покажи“ се вижда само тогава).
 */
export function KtoSelect({
  basePath,
  hora,
  kto,
  keep,
}: {
  basePath: string;
  hora: DashChovek[];
  kto: string | null;
  /** параметрите, които остават (p, ot, do, gr) */
  keep: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const keepEntries = Object.entries(keep).filter((e): e is [string, string] => !!e[1]);

  function go(value: string) {
    const sp = new URLSearchParams(keepEntries);
    if (value) sp.set("kto", value);
    const s = sp.toString();
    router.push(s ? `${basePath}?${s}` : basePath);
  }

  return (
    <form
      method="get"
      action={basePath}
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const v = new FormData(e.currentTarget).get("kto");
        go(typeof v === "string" ? v : "");
      }}
    >
      {keepEntries.map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label htmlFor="tablo-kto" className="text-[13px] text-[var(--color-text-secondary)]">
        Човек
      </label>
      <select
        key={kto ?? ""}
        id="tablo-kto"
        name="kto"
        defaultValue={kto ?? ""}
        onChange={(e) => go(e.currentTarget.value)}
        className="h-9 min-w-0 max-w-[14rem] rounded-lg border border-white/10 bg-black/30 px-2 text-sm text-[var(--color-text-primary)]"
      >
        <option value="">Целият екип</option>
        {hora.map((h) => (
          <option key={h.key} value={h.key}>
            {h.name}
            {h.active ? "" : " (неактивен)"}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="h-9 rounded-lg border border-white/10 px-3 text-sm">
          Покажи
        </button>
      </noscript>
    </form>
  );
}
