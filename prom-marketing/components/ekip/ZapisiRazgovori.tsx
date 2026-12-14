"use client";
import { useState } from "react";
import { prepisEtiket, vreme, type ZapisKratko } from "@/lib/team/razgovor-zapis-rules";
import { chuiZapisAction } from "@/app/ekip/zapis-actions";

export type ZapisZaPokaz = ZapisKratko;

const koga = (iso: string) =>
  new Date(iso).toLocaleString("bg-BG", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });

/** Заглавният ред: „🎙 гласова бележка 0:23 · Сезер · 15.12 14:05 · преписан“. */
function Red({ z }: { z: ZapisZaPokaz }) {
  return (
    <p className="text-[11px] text-[var(--color-text-tertiary)]">
      {z.vid === "glasova" ? "🎙 гласова бележка" : "📞 запис на разговора"} {z.prodalzhitelnost_s != null ? vreme(z.prodalzhitelnost_s) : ""}
      {z.created_by ? ` · ${z.created_by}` : ""} · {koga(z.created_at)}
      {prepisEtiket(z.prepis_status) ? ` · ${prepisEtiket(z.prepis_status)}` : ""}
    </p>
  );
}

function Prepis({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <details className="mt-1 text-xs">
      <summary className="cursor-pointer text-[var(--color-text-secondary)]">📝 Преписът</summary>
      <p className="mt-1 whitespace-pre-line text-[var(--color-text-primary)]">{text}</p>
    </details>
  );
}

/** Списъкът в картона: плейър + сгънат препис. Без линк — „чуват го шефовете и който го е качил“. */
export function ZapisiRazgovori({ zapisi, chuva }: { zapisi: ZapisZaPokaz[]; chuva: boolean }) {
  if (zapisi.length === 0) return <p className="text-xs text-[var(--color-text-tertiary)]">Още няма записи.</p>;
  return (
    <ul className="space-y-2">
      {zapisi.map((z) => (
        <li key={z.id} className="rounded-xl border border-violet-400/25 bg-violet-400/[0.05] p-2">
          <Red z={z} />
          {z.url ? (
            <audio controls preload="none" src={z.url} className="mt-1 w-full" />
          ) : (
            <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
              {chuva ? "Чуват го Ивайло, мениджърът и който го е качил." : "Записа го чуват Ивайло, мениджърът и който го е качил."}
            </p>
          )}
          {z.url && <Prepis text={z.prepis} />}
        </li>
      ))}
    </ul>
  );
}

/** Последният запис на картата в „Звънене“ — линкът се взима с бутона (правата се проверяват тогава). */
export function PosledenZapis({ z }: { z: ZapisZaPokaz }) {
  const [st, setSt] = useState<{ url?: string; prepis?: string | null; error?: string; zarezhda?: boolean }>({});
  const chui = async () => {
    setSt({ zarezhda: true });
    const r = await chuiZapisAction(z.id);
    setSt(r.ok ? { url: r.url, prepis: r.prepis } : { error: r.error });
  };
  return (
    <div className="mt-2 rounded-lg border border-violet-400/25 bg-violet-400/[0.05] px-3 py-2">
      <Red z={z} />
      {st.url ? (
        <>
          <audio controls autoPlay src={st.url} className="mt-1 w-full" />
          <Prepis text={st.prepis ?? null} />
        </>
      ) : (
        <button type="button" onClick={chui} disabled={st.zarezhda} className="mt-1 text-xs font-semibold text-violet-200 underline disabled:opacity-60">
          {st.zarezhda ? "⏳ …" : "▶ Чуй"}
        </button>
      )}
      {st.error && <p className="mt-1 text-[11px] text-red-300">{st.error}</p>}
    </div>
  );
}
