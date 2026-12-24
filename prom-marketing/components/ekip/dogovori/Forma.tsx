"use client";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { zapaziChernovaAction } from "@/app/ekip/dogovori/actions";
import type { KartonZaForma } from "@/lib/dogovori/kartoni";
import { obrazec } from "@/lib/dogovori/obrazci";
import type { DogovorDanni, DogovorVid, Pole, PoleGrupa, SpisakPole, SpisakRed, Stoinost } from "@/lib/dogovori/tipove";
import { EK_CARD, EK_H2 } from "../ui";
import { KartonIzbor } from "./KartonIzbor";
import { sastoyanie, smeniKarton } from "./forma-rules";
import { DE_BUTON, DE_BUTON_2, DE_GRESHKA, DE_POLE, DE_SIVO, NYAMA_VRAZKA } from "./vid";

const GRUPI: [PoleGrupa, string][] = [
  ["klient", "Клиентът"],
  ["obhvat", "Какво получава"],
  ["cena", "Цена и плащане"],
  ["srok", "Срокове"],
  ["drugi", "Друго"],
];
const VHOD: Partial<Record<Pole["tip"], React.InputHTMLAttributes<HTMLInputElement>>> = {
  chislo: { inputMode: "numeric" },
  pari: { inputMode: "decimal", placeholder: "например 2500" },
  data: { type: "date" },
  imeil: { type: "email" },
  telefon: { type: "tel" },
  eik: { inputMode: "numeric" },
};

/** Формата на договора: полетата идват от образеца, сметката и границите се виждат, докато пишеш. */
export function Forma({ vid, id, nachalo, karton: nachalenKarton, offer_id, eSobstvenik }: { vid: DogovorVid; id: string | null; nachalo: DogovorDanni; karton: KartonZaForma | null; offer_id: string | null; eSobstvenik: boolean }) {
  const uid = useId();
  const router = useRouter();
  const forma = useRef<HTMLFormElement>(null);
  const o = obrazec(vid);
  const [d, setD] = useState<DogovorDanni>(nachalo);
  const [karton, setKarton] = useState(nachalenKarton);
  // от картон идват и сгрешени телефони и имейли: показват се веднага
  const [pipnati, setPipnati] = useState<Record<string, boolean>>(() => Object.fromEntries(Object.keys(nachalo.poleta).map((k) => [k, true])));
  const [otSarvara, setOtSarvara] = useState<Record<string, string>>({});
  const [greshka, setGreshka] = useState<string | null>(null);
  const [zaet, setZaet] = useState(false);
  const zaSmetka = useDeferredValue(d);
  const s = useMemo(() => sastoyanie(o, zaSmetka, eSobstvenik), [o, zaSmetka, eSobstvenik]);

  const promeneno = d !== nachalo || karton !== nachalenKarton;
  useEffect(() => {
    if (!promeneno) return;
    const pazi = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", pazi);
    return () => window.removeEventListener("beforeunload", pazi);
  }, [promeneno]);

  const greshkaNa = (k: string) => otSarvara[k] ?? (pipnati[k] ? s.greshni[k] : undefined);
  const pipni = (k: string) => setPipnati((p) => (p[k] ? p : { ...p, [k]: true }));
  const chistiSarvar = (k: string) => setOtSarvara((g) => (g[k] ? Object.fromEntries(Object.entries(g).filter(([x]) => x !== k)) : g));
  function smeni(k: string, v: Stoinost) {
    setD((x) => ({ ...x, poleta: { ...x.poleta, [k]: v } }));
    chistiSarvar(k);
  }
  function smeniSpisak(k: SpisakPole["klyuch"], redove: SpisakRed[]) {
    setD((x) => ({ ...x, spisaci: { ...x.spisaci, [k]: redove } }));
    chistiSarvar(k);
  }
  function izberi(k: KartonZaForma | null) {
    // същият картон, избран пак: вписаното стои
    if (k && k.id === karton?.id) return;
    const novi = smeniKarton(karton, k, d.poleta);
    setKarton(k);
    setD((x) => ({ ...x, poleta: { ...x.poleta, ...novi } }));
    setPipnati((p) => ({ ...p, ...Object.fromEntries(Object.keys(novi).map((x) => [x, true])) }));
  }
  function kam(k: string) {
    forma.current?.querySelector<HTMLElement>(`[data-pole="${k}"]`)?.focus();
  }

  async function zapazi() {
    if (zaet) return;
    setZaet(true);
    setGreshka(null);
    try {
      const r = await zapaziChernovaAction({ vid, poleta: d.poleta, spisaci: d.spisaci, contact_id: karton?.id ?? null, offer_id: karton ? offer_id : null }, id);
      if (r.ok) return router.push(`/ekip/dogovori/${r.id}`);
      setOtSarvara(r.poleta ?? {});
      setGreshka(r.greshka);
      const parvo = [...o.poleta, ...o.spisaci].find((p) => r.poleta?.[p.klyuch]);
      if (parvo) kam(parvo.klyuch);
    } catch {
      setGreshka(`${NYAMA_VRAZKA} Попълненото стои тук.`);
    }
    setZaet(false);
  }

  function ednoPole(p: Pole) {
    const pid = `${uid}-${p.klyuch}`;
    const g = greshkaNa(p.klyuch);
    const opis = [p.podskazka && `${pid}-n`, g && `${pid}-g`].filter(Boolean).join(" ") || undefined;
    const obshto = { id: pid, "data-pole": p.klyuch, "aria-invalid": !!g || undefined, "aria-describedby": opis };
    const v = d.poleta[p.klyuch];
    const tekst = v === null || v === undefined || typeof v === "boolean" ? "" : String(v);
    const pod = (
      <>
        {p.podskazka && (
          <p id={`${pid}-n`} className={`mt-1 text-xs ${DE_SIVO}`}>
            {p.podskazka}
          </p>
        )}
        {g && (
          <p id={`${pid}-g`} className={DE_GRESHKA}>
            {g}
          </p>
        )}
      </>
    );
    if (p.tip === "da_ne")
      return (
        <div key={p.klyuch} className="sm:col-span-2">
          <label htmlFor={pid} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" {...obshto} checked={v === true} onChange={(e) => smeni(p.klyuch, e.target.checked)} className="size-5 shrink-0" />
            {p.etiket}
          </label>
          {pod}
        </div>
      );
    const zadalzhitelno = p.zadalzhitelno === true;
    return (
      <div key={p.klyuch} className={p.tip === "dalag_tekst" || p.klyuch === "klient_vid" || p.klyuch === "klient_adres" ? "sm:col-span-2" : ""}>
        <label htmlFor={pid} className="text-sm font-semibold">
          {p.etiket}
          {!zadalzhitelno && <span className={`font-normal ${DE_SIVO}`}> (по желание)</span>}
        </label>
        {p.tip === "izbor" ? (
          <select {...obshto} value={tekst} onChange={(e) => smeni(p.klyuch, e.target.value)} className={DE_POLE}>
            {(!tekst || !p.izbor?.some((x) => x.v === tekst)) && <option value="">Избери</option>}
            {p.izbor?.map((x) => (
              <option key={x.v} value={x.v}>
                {x.etiket}
              </option>
            ))}
          </select>
        ) : p.tip === "dalag_tekst" ? (
          <textarea {...obshto} rows={3} value={tekst} maxLength={p.max} onChange={(e) => smeni(p.klyuch, e.target.value)} onBlur={() => pipni(p.klyuch)} className={DE_POLE} />
        ) : (
          <input
            {...obshto}
            {...VHOD[p.tip]}
            value={tekst}
            maxLength={p.tip === "tekst" || p.tip === "imeil" || p.tip === "telefon" ? p.max : undefined}
            autoComplete="off"
            onChange={(e) => smeni(p.klyuch, e.target.value)}
            onBlur={() => pipni(p.klyuch)}
            className={DE_POLE}
          />
        )}
        {pod}
      </div>
    );
  }

  function spisak(sp: SpisakPole) {
    const redove = d.spisaci[sp.klyuch] ?? [];
    const g = otSarvara[sp.klyuch] ?? s.greshni[sp.klyuch];
    const sOpisanie = sp.klyuch === "obhvat";
    const red = (i: number, x: Partial<SpisakRed>) => smeniSpisak(sp.klyuch, redove.map((r, j) => (j === i ? { ...r, ...x } : r)));
    return (
      <fieldset key={sp.klyuch} className="space-y-2 sm:col-span-2">
        <legend className="text-sm font-semibold">{sp.etiket}</legend>
        {sp.podskazka && <p className={`text-xs ${DE_SIVO}`}>{sp.podskazka}</p>}
        {redove.map((r, i) => (
          <div key={i} className="flex items-start gap-2 rounded-xl border border-white/10 p-2">
            <span className={`w-5 shrink-0 pt-3 text-right text-xs ${DE_SIVO}`}>{i + 1}.</span>
            <div className="min-w-0 flex-1">
              {sOpisanie ? (
                <input data-pole={i === 0 ? sp.klyuch : undefined} aria-label={`${sp.etiket}, ред ${i + 1}`} value={r.kakvo} maxLength={200} onChange={(e) => red(i, { kakvo: e.target.value })} className={DE_POLE} />
              ) : (
                <textarea rows={2} data-pole={i === 0 ? sp.klyuch : undefined} aria-label={`${sp.etiket}, ред ${i + 1}`} value={r.kakvo} maxLength={200} onChange={(e) => red(i, { kakvo: e.target.value })} className={DE_POLE} />
              )}
              {sOpisanie && <textarea aria-label={`Описание и количество, ред ${i + 1}`} placeholder="Описание и количество" rows={2} value={r.opisanie} maxLength={600} onChange={(e) => red(i, { opisanie: e.target.value })} className={DE_POLE} />}
            </div>
            <button type="button" aria-label={`Махни ред ${i + 1}`} onClick={() => smeniSpisak(sp.klyuch, redove.filter((_, j) => j !== i))} className={`mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/15 text-lg ${DE_SIVO}`}>
              ×
            </button>
          </div>
        ))}
        {redove.length < sp.max && (
          <button type="button" data-pole={redove.length ? undefined : sp.klyuch} onClick={() => smeniSpisak(sp.klyuch, [...redove, { kakvo: "", opisanie: "" }])} className={DE_BUTON_2}>
            Добави ред
          </button>
        )}
        {g && <p className={DE_GRESHKA}>{g}</p>}
      </fieldset>
    );
  }

  return (
    <form
      ref={forma}
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void zapazi();
      }}
    >
      <section className={EK_CARD}>
        <KartonIzbor izbran={karton} izberi={izberi} />
      </section>
      {GRUPI.map(([g, zaglavie]) => {
        const poleta = s.vidimi.filter((p) => p.grupa === g);
        const spisaci = g === "obhvat" ? s.vidimiSpisaci : [];
        if (!poleta.length && !spisaci.length) return null;
        return (
          <section key={g} aria-labelledby={`${uid}-${g}`} className={`${EK_CARD} space-y-3`}>
            <h2 id={`${uid}-${g}`} className={EK_H2}>
              {zaglavie}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {poleta.map(ednoPole)}
              {spisaci.map(spisak)}
            </div>
          </section>
        );
      })}

      {s.smetka && (
        <section aria-labelledby={`${uid}-sm`} className={`${EK_CARD} space-y-3`}>
          <h2 id={`${uid}-sm`} className={EK_H2}>
            Сметката
          </h2>
          <dl className="space-y-1 text-sm">
            {s.smetka.redove.map((r) => (
              <div key={r.etiket} className={`flex justify-between gap-3 ${r.glaven ? "text-base font-bold" : ""}`}>
                <dt>{r.etiket}</dt>
                <dd className="tabular-nums">{r.suma}</dd>
              </div>
            ))}
          </dl>
          {s.smetka.vnoski.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold">Кога се плаща, с ДДС</h3>
              <ol className="mt-1 space-y-1 text-sm">
                {s.smetka.vnoski.map((v, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span>
                      {i + 1}. {v.koga}
                    </span>
                    <span className="shrink-0 tabular-nums">{v.suma}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      <p role="status" className={s.granica ? "rounded-xl border border-amber-400/45 bg-amber-400/10 p-3 text-sm text-amber-200" : "sr-only"}>
        {s.granica && `${s.granica} Запази черновата, после натисни „Предай на Ивайло“.`}
      </p>
      {s.ostava.length > 0 && (
        <details className={`${EK_CARD} text-sm`}>
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Остават още {s.ostava.length}</summary>
          <ul className="mt-2 space-y-1">
            {s.ostava.map((x) => (
              <li key={x.klyuch}>
                <button type="button" onClick={() => kam(x.klyuch)} className="min-h-11 text-left underline">
                  {x.etiket}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="space-y-2">
        <p role="alert" className={greshka ? "text-sm text-rose-300" : "sr-only"}>
          {greshka}
        </p>
        <button type="submit" disabled={zaet} className={`${DE_BUTON} w-full sm:w-auto`}>
          {zaet ? "Записва…" : "Запази и виж договора"}
        </button>
        <p className={`text-xs ${DE_SIVO}`}>Може да запазиш и недовършен. Нищо не отива към клиента.</p>
      </div>
    </form>
  );
}
