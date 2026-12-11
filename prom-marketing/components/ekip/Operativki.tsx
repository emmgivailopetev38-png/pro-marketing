"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Pencil, Play, Search, Undo2, EyeOff, Plus } from "lucide-react";
import { dobaviOperativkaAction, popraviOperativkaAction, skriiOperativkaAction } from "@/app/ekip/operativki/actions";
import {
  fmtDenChas,
  fmtPalno,
  fmtProdalzhitelnost,
  mesecIme,
  mesecKluch,
  poMeseci,
  resheniyaKamTekst,
  tarsi,
  zadachiKamTekst,
  type Operativka,
} from "@/lib/team/operativki-rules";
import { isoToSofiaLocal } from "@/lib/team/time";
import type { EkipActionResult } from "@/lib/team/types";
import { EK_EMPTY, ekBadge } from "./ui";
import { kopirai } from "./CopyPhone";

/**
 * „🎥 Оперативки“ (11.12.2026) — списъкът, търсачката, бързите филтри по месец и формите.
 * Данните идват от сървъра (app/ekip/operativki/page.tsx); тук само се филтрират и показват.
 * Цветовете са само през променливите на темата, затова се четат и в светлия, и в тъмния изглед.
 */

const BTN = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold leading-tight transition-colors";
const BTN_GLAVEN = `${BTN} border-[var(--color-accent-cyan)] bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)] hover:opacity-90`;
const BTN_VTOROSTEPENEN = `${BTN} border-white/15 text-[var(--color-text-secondary)] hover:border-[var(--color-accent-cyan)]/60 hover:text-[var(--color-accent-cyan)]`;
const POLE =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent-cyan)]/60";

function chip(on: boolean): string {
  return `inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap lg:min-h-0 ${
    on ? "border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]" : "border-white/10 text-[var(--color-text-secondary)]"
  }`;
}

// ——— малките парчета ———

function GledaiZapisa({ url, golyam = false }: { url: string; golyam?: boolean }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={golyam ? BTN_GLAVEN : `${BTN} border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)] hover:bg-[var(--color-accent-cyan)]/10`}>
      <Play className="h-4 w-4" aria-hidden /> Гледай записа
    </a>
  );
}

/** Среща без видео запис — само записките. */
function BezVideo() {
  return <span className={ekBadge("neutral")}>Без видео · само записките</span>;
}

function KopiraiLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await kopirai(url);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className={BTN_VTOROSTEPENEN}
    >
      {done ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {done ? "Копирано" : "Копирай линка"}
    </button>
  );
}

function Meta({ o }: { o: Operativka }) {
  const dur = fmtProdalzhitelnost(o.durationMin);
  return (
    <>
      {dur && <span>{dur}</span>}
      {o.source === "fathom" && <span className={ekBadge("violet")}>Fathom</span>}
    </>
  );
}

function Resheniya({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((d, i) => (
        <li key={i} className="flex gap-2 text-sm leading-snug">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
          <span className="min-w-0">{d}</span>
        </li>
      ))}
    </ul>
  );
}

function Zadachi({ items }: { items: Operativka["tasks"] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((t, i) => (
        <li key={i} className="text-sm leading-snug">
          <span className="font-semibold">{t.who || "Екипът"}</span>
          <span className="text-[var(--color-text-tertiary)]"> → </span>
          <span className="text-[var(--color-text-secondary)]">{t.what}</span>
        </li>
      ))}
    </ul>
  );
}

function Uchastnici({ o }: { o: Operativka }) {
  if (!o.participants.length) return null;
  return <p className="text-xs text-[var(--color-text-tertiary)]">Участници: {o.participants.join(", ")}</p>;
}

// ——— картите ———

/** Най-новата оперативка — голяма, всичко отворено. */
function GolyamaKarta({ o, mozhe, sega }: { o: Operativka; mozhe: boolean; sega: string }) {
  return (
    <section aria-label="Последната оперативка" className="space-y-4 rounded-2xl border border-[var(--color-accent-cyan)]/35 bg-white/[0.03] p-4 sm:p-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--color-accent-cyan)]">Последната оперативка</p>
        <h2 className="text-lg font-bold leading-snug sm:text-xl">{o.title}</h2>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--color-text-secondary)]">
          <span>{fmtPalno(o.heldAt)}</span>
          <Meta o={o} />
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {o.recordingUrl ? (
          <>
            <GledaiZapisa url={o.recordingUrl} golyam />
            <KopiraiLink url={o.recordingUrl} />
          </>
        ) : (
          <BezVideo />
        )}
      </div>
      {o.summary && <p className="max-w-prose text-[15px] leading-relaxed">{o.summary}</p>}
      {(o.decisions.length > 0 || o.tasks.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {o.decisions.length > 0 && (
            <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3">
              <h3 className="text-sm font-semibold">Какво решихме</h3>
              <Resheniya items={o.decisions} />
            </div>
          )}
          {o.tasks.length > 0 && (
            <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3">
              <h3 className="text-sm font-semibold">Кой какво поема</h3>
              <Zadachi items={o.tasks} />
            </div>
          )}
        </div>
      )}
      <Uchastnici o={o} />
      {mozhe && <Upravlenie o={o} sega={sega} />}
    </section>
  );
}

/** Останалите — компактно; решенията и задачите са сгънати. */
function MalkaKarta({ o, mozhe, sega }: { o: Operativka; mozhe: boolean; sega: string }) {
  return (
    <li className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
      <div className="space-y-0.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-text-tertiary)]">
          <span className="font-semibold text-[var(--color-text-secondary)]">{fmtDenChas(o.heldAt)}</span>
          <Meta o={o} />
        </p>
        <h3 className="text-[15px] font-semibold leading-snug">{o.title}</h3>
      </div>
      {o.summary && <p className="text-sm leading-snug text-[var(--color-text-secondary)]">{o.summary}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {o.recordingUrl ? (
          <>
            <GledaiZapisa url={o.recordingUrl} />
            <KopiraiLink url={o.recordingUrl} />
          </>
        ) : (
          <BezVideo />
        )}
      </div>
      {o.decisions.length > 0 && (
        <details className="group rounded-xl border border-white/10 bg-black/20 px-3 py-2">
          <summary className="flex min-h-9 cursor-pointer items-center text-sm font-semibold">Какво решихме · {o.decisions.length}</summary>
          <div className="pb-1 pt-2">
            <Resheniya items={o.decisions} />
          </div>
        </details>
      )}
      {o.tasks.length > 0 && (
        <details className="group rounded-xl border border-white/10 bg-black/20 px-3 py-2">
          <summary className="flex min-h-9 cursor-pointer items-center text-sm font-semibold">Кой какво поема · {o.tasks.length}</summary>
          <div className="pb-1 pt-2">
            <Zadachi items={o.tasks} />
          </div>
        </details>
      )}
      <Uchastnici o={o} />
      {mozhe && <Upravlenie o={o} sega={sega} />}
    </li>
  );
}

// ——— формите (само собственик и мениджър; сървърът проверява наново) ———

function Saobshtenie({ s }: { s: EkipActionResult | null }) {
  if (!s) return null;
  if (!s.ok) return <p className="rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{s.error}</p>;
  return <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {s.message}</p>;
}

/**
 * Едни и същи полета за „Добави“ и „Поправи“. Пращането е през onSubmit: при грешка
 * написаното остава; при успех страницата се опреснява от сървъра.
 */
function Forma({ o, sega, onDone }: { o?: Operativka; sega: string; onDone?: () => void }) {
  const router = useRouter();
  const [state, setState] = useState<EkipActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function prati(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const action = o ? popraviOperativkaAction : dobaviOperativkaAction;
      const r = await action(null, fd).catch((): EkipActionResult => ({ ok: false, error: "Не се записа. Опитай пак след малко." }));
      setState(r);
      if (r.ok) {
        if (!o) form.reset();
        router.refresh();
        onDone?.();
      }
    });
  }

  return (
    <form onSubmit={prati} className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
      {o && <input type="hidden" name="id" value={o.id} />}
      <label className="block space-y-1">
        <span className="font-semibold">Линк към записа</span>
        <input
          name="url"
          type="url"
          inputMode="url"
          maxLength={1000}
          defaultValue={o?.recordingUrl ?? ""}
          placeholder="https://fathom.video/share/…"
          className={POLE}
        />
        <span className="block text-[11px] text-[var(--color-text-tertiary)]">Копирай го направо от Fathom (бутона Share). Приема и Meet, Drive, Zoom, Loom, YouTube. Няма запис? Остави празно и напиши резюме.</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <label className="block space-y-1">
          <span className="font-semibold">Дата и час</span>
          <input name="koga" type="datetime-local" required defaultValue={o ? isoToSofiaLocal(o.heldAt) : sega} className={POLE} />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">Продължителност, мин</span>
          <input name="duration" type="number" inputMode="numeric" min={1} max={600} defaultValue={o?.durationMin ?? ""} placeholder="напр. 30" className={POLE} />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="font-semibold">Заглавие</span>
        <input name="title" maxLength={140} defaultValue={o?.title} placeholder="Празно е „Оперативка · ден, дата“" className={POLE} />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">Резюме · 2–4 изречения</span>
        <textarea name="summary" rows={3} maxLength={2000} defaultValue={o?.summary ?? ""} placeholder="За какво беше срещата и какво излезе от нея." className={POLE} />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">Какво решихме · по едно на ред</span>
        <textarea
          name="decisions"
          rows={4}
          defaultValue={o ? resheniyaKamTekst(o.decisions) : ""}
          placeholder={"Звъним на новите лийдове до 15 минути\nВсяка среща с бележка в картона"}
          className={POLE}
        />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">Кой какво поема · по една на ред, „Кой: какво“</span>
        <textarea
          name="tasks"
          rows={4}
          defaultValue={o ? zadachiKamTekst(o.tasks) : ""}
          placeholder={"Име: какво поема до кога\nИме: следващата задача"}
          className={POLE}
        />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">Участници · със запетая</span>
        <input name="participants" maxLength={600} defaultValue={o?.participants.join(", ")} placeholder="по желание" className={POLE} />
      </label>
      <Saobshtenie s={state} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={`${BTN_GLAVEN} disabled:opacity-50`}>
          {pending ? "Записвам…" : o ? "Запиши промените" : "Добави оперативката"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className={BTN_VTOROSTEPENEN}>
            Откажи
          </button>
        )}
      </div>
    </form>
  );
}

function SkriiBtn({ o, hidden }: { o: Operativka; hidden: boolean }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function klik() {
    if (hidden && !window.confirm(`Скриваш „${o.title}“ от екипа? Записът остава и може да се върне.`)) return;
    const fd = new FormData();
    fd.set("id", o.id);
    fd.set("hidden", hidden ? "1" : "0");
    startTransition(async () => {
      const r = await skriiOperativkaAction(null, fd).catch((): EkipActionResult => ({ ok: false, error: "Не стана. Опитай пак след малко." }));
      if (!r.ok) setErr(r.error ?? null);
      else router.refresh();
    });
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={klik} disabled={pending} className={`${BTN_VTOROSTEPENEN} disabled:opacity-50`}>
        {hidden ? <EyeOff className="h-4 w-4" aria-hidden /> : <Undo2 className="h-4 w-4" aria-hidden />}
        {pending ? "…" : hidden ? "Скрий" : "Върни"}
      </button>
      {err && <span className="text-xs text-rose-300">{err}</span>}
    </span>
  );
}

function Upravlenie({ o, sega }: { o: Operativka; sega: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2 border-t border-white/10 pt-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={BTN_VTOROSTEPENEN}>
          <Pencil className="h-4 w-4" aria-hidden /> {open ? "Затвори" : "Поправи"}
        </button>
        <SkriiBtn o={o} hidden />
      </div>
      {open && <Forma o={o} sega={sega} onDone={() => setOpen(false)} />}
    </div>
  );
}

/** „Добави оперативка“ — над списъка, само за собственика и мениджъра. */
export function DobaviOperativka({ sega }: { sega: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={open ? BTN_VTOROSTEPENEN : BTN_GLAVEN}>
        <Plus className="h-4 w-4" aria-hidden /> {open ? "Затвори формата" : "Добави оперативка"}
      </button>
      {open && <Forma sega={sega} />}
    </div>
  );
}

// ——— списъкът ———

export function OperativkiSpisak({ list, skriti = [], mozhe, sega }: { list: Operativka[]; skriti?: Operativka[]; mozhe: boolean; sega: string }) {
  const [q, setQ] = useState("");
  const [mesec, setMesec] = useState<string | null>(null);

  const meseci = useMemo(() => {
    const broi = new Map<string, number>();
    for (const o of list) broi.set(mesecKluch(o.heldAt), (broi.get(mesecKluch(o.heldAt)) ?? 0) + 1);
    return [...broi.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [list]);

  const filtrirani = useMemo(() => {
    const poMesec = mesec ? list.filter((o) => mesecKluch(o.heldAt) === mesec) : list;
    return tarsi(poMesec, q);
  }, [list, q, mesec]);

  const imaFiltar = q.trim() !== "" || mesec !== null;
  const [parva, ...ostanali] = imaFiltar ? [null, ...filtrirani] : filtrirani;
  const grupi = poMeseci(ostanali.filter((o): o is Operativka => !!o));

  if (list.length === 0) {
    return (
      <div className={EK_EMPTY}>
        <p className="font-semibold text-[var(--color-text-primary)]">Още няма качени оперативки.</p>
        <p className="mt-1">{mozhe ? "Добави първата с бутона горе: линкът от Fathom, резюмето и кой какво поема." : "Щом мениджърът качи първия запис, ще го видиш тук."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--color-text-tertiary)]" aria-hidden />
          <span className="sr-only">Търси в оперативките</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Търси: тема, решение, име…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[var(--color-text-tertiary)]"
          />
        </label>
        {meseci.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Месец">
            <button type="button" aria-pressed={mesec === null} onClick={() => setMesec(null)} className={chip(mesec === null)}>
              Всички · {list.length}
            </button>
            {meseci.map(([k, n]) => (
              <button key={k} type="button" aria-pressed={mesec === k} onClick={() => setMesec(mesec === k ? null : k)} className={chip(mesec === k)}>
                {mesecIme(k)} · {n}
              </button>
            ))}
          </div>
        )}
      </div>

      {imaFiltar && (
        <p className="text-xs text-[var(--color-text-tertiary)]" aria-live="polite">
          {filtrirani.length === 0 ? "Нищо не намерих. Пробвай с друга дума или махни месеца." : `Намерени: ${filtrirani.length}`}
        </p>
      )}

      {parva && <GolyamaKarta o={parva} mozhe={mozhe} sega={sega} />}

      {grupi.map((g) => (
        <section key={g.kluch} className="space-y-2" aria-label={g.ime}>
          <h2 className="text-sm font-semibold text-[var(--color-text-secondary)] first-letter:uppercase">
            {g.ime} <span className="font-normal text-[var(--color-text-tertiary)]">· {g.items.length}</span>
          </h2>
          <ul className="space-y-2">
            {g.items.map((o) => (
              <MalkaKarta key={o.id} o={o} mozhe={mozhe} sega={sega} />
            ))}
          </ul>
        </section>
      ))}

      {mozhe && skriti.length > 0 && (
        <details className="rounded-2xl border border-dashed border-white/15 p-3">
          <summary className="flex min-h-9 cursor-pointer items-center text-sm font-semibold text-[var(--color-text-secondary)]">Скрити от екипа · {skriti.length}</summary>
          <ul className="mt-2 space-y-2">
            {skriti.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2">
                <span className="min-w-0 text-sm">
                  <span className="text-[var(--color-text-tertiary)]">{fmtDenChas(o.heldAt)} · </span>
                  {o.title}
                </span>
                <SkriiBtn o={o} hidden={false} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
