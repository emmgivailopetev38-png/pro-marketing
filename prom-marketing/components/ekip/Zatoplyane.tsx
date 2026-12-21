"use client";
import { useActionState, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { zatoplyaneDobaviAction, zatoplyaneListAction, zatoplyaneSkriiAction } from "@/app/ekip/materiali/actions";
import { kopirai } from "./CopyPhone";
import {
  ZATOPLYANE_KATEGORII,
  ZATOPLYANE_KATEGORIYA_LABEL,
  malkoIme,
  poKategorii,
  zatopliSaobshtenie,
  type ZatopliForma,
  type ZatoplyaneGrupa,
  type ZatoplyashtLink,
} from "@/lib/team/zatoplyane-rules";
import type { EkipActionResult } from "@/lib/team/types";

/**
 * „🔥 Затоплящи материали“ (07.12.2026, оперативката на екипа по продажбите): линковете за
 * follow-up на едно място. Едно докосване копира линка или линка с готово съобщение (името на
 * човека, „ти“ или „Вие“, линкът на отделен ред, „🌐 promarketing.pw“). Правилата и
 * текстовете — lib/team/zatoplyane-rules.ts; данните — ekip_linkove (vid 'zatoplyane').
 */

type Spisak = { ok: true; linkove: ZatoplyashtLink[] } | { ok: false; error: string };

// ——— едно четене за всички карти на страницата (за 2 минути) ———
let cache: { at: number; p: Promise<Spisak>; gotov: Spisak | null } | null = null;
const SVEZH = 120_000;

function zaredi(): Promise<Spisak> {
  if (!cache || Date.now() - cache.at > SVEZH) {
    const c: NonNullable<typeof cache> = {
      at: Date.now(),
      gotov: null,
      p: zatoplyaneListAction()
        .catch((): Spisak => ({ ok: false, error: "Списъкът не се зареди. Опитай пак." }))
        .then((r) => {
          // грешката не се пази: следващото отваряне пита наново
          if (r.ok) c.gotov = r;
          else if (cache === c) cache = null;
          return r;
        }),
    };
    cache = c;
  }
  return cache.p;
}

/** Вече заредено и пресно — показва се веднага, без „⏳“. */
function gotovSpisak(): Spisak | null {
  return cache && Date.now() - cache.at <= SVEZH ? cache.gotov : null;
}

/** След добавяне или скриване — картите четат списъка наново. */
export function zabraviZatoplyane(): void {
  cache = null;
}

// ——— „ти“ / „Вие“: последният избор се помни на устройството ———
const FORMA_KEY = "pm-ekip-zatopli-forma";
let formaVPametta: ZatopliForma | null = null;
const formaSlushateli = new Set<() => void>();

function procheti(): ZatopliForma {
  if (formaVPametta) return formaVPametta;
  try {
    return window.localStorage.getItem(FORMA_KEY) === "vie" ? "vie" : "ti";
  } catch {
    return "ti";
  }
}

function zapishi(f: ZatopliForma): void {
  formaVPametta = f;
  try {
    window.localStorage.setItem(FORMA_KEY, f);
  } catch {
    // частен режим — изборът остава до края на страницата
  }
  formaSlushateli.forEach((l) => l());
}

function slushai(l: () => void): () => void {
  formaSlushateli.add(l);
  return () => formaSlushateli.delete(l);
}

function useForma(): [ZatopliForma, (f: ZatopliForma) => void] {
  return [useSyncExternalStore(slushai, procheti, () => "ti" as const), zapishi];
}

/** Основата на бутоните — без отстъп, закръгляне и размер на буквите (те са при всеки бутон, за да не се бият класовете). */
const BTN = "inline-flex min-h-11 items-center justify-center gap-1 border py-2 font-semibold leading-tight transition-colors";

/**
 * Списъкът по категории: филтър, името на човека, „ти“/„Вие“ и при всеки линк
 * „📋 Копирай линка“ и „💬 Копирай със съобщение“. `kompakten` — в картата на лийда:
 * без празните категории и без „Отвори“/„Скрий“.
 */
export function ZatoplyaneSpisak({
  linkove,
  ime: imeOtKartata,
  kompakten = false,
  mozheDaSkriva = false,
}: {
  linkove: ZatoplyashtLink[];
  ime?: string | null;
  kompakten?: boolean;
  mozheDaSkriva?: boolean;
}) {
  const [ime, setIme] = useState(() => malkoIme(imeOtKartata));
  const [forma, setForma] = useForma();
  const [filtar, setFiltar] = useState<ZatoplyaneGrupa | "vsichki">("vsichki");
  const [kopirano, setKopirano] = useState<string | null>(null);

  const grupi = poKategorii(linkove).filter((g) => g.linkove.length > 0 || (!kompakten && g.grupa !== "drugo"));
  const vidimi = filtar === "vsichki" ? grupi : grupi.filter((g) => g.grupa === filtar);

  async function kopiraj(id: string, tekst: string) {
    await kopirai(tekst);
    setKopirano(id);
    setTimeout(() => setKopirano((c) => (c === id ? null : c)), 1800);
  }

  if (kompakten && linkove.length === 0) {
    return (
      <p className="text-xs text-[var(--color-text-secondary)]">
        Още няма затоплящи материали. Добавят се в „📚 Материали“ → „🔥 Затоплящи материали“.
      </p>
    );
  }

  const chip = (on: boolean) =>
    `${BTN} rounded-full px-3 text-xs ${on ? "border-orange-300/70 bg-orange-500/20 text-orange-50" : "border-white/15 text-[var(--color-text-secondary)]"}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
        <label className="flex min-w-0 items-center gap-2">
          <span className="shrink-0">Името:</span>
          <input
            value={ime}
            onChange={(e) => setIme(e.target.value)}
            // в „🙈 Не се яви“ списъкът е вътре във формата на изхода — Enter тук не я праща
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            placeholder="напр. Мария"
            aria-label="Името на човека в съобщението"
            className="min-h-11 w-32 rounded-lg border border-white/15 bg-black/20 px-2 py-1 text-sm text-[var(--color-text-primary)]"
          />
        </label>
        <div className="flex gap-1" role="group" aria-label="Пишеш му на">
          {(["ti", "vie"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={forma === f} onClick={() => setForma(f)} className={chip(forma === f)}>
              {f === "ti" ? "„ти“" : "„Вие“"}
            </button>
          ))}
        </div>
      </div>

      {grupi.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Категория">
          <button type="button" aria-pressed={filtar === "vsichki"} onClick={() => setFiltar("vsichki")} className={chip(filtar === "vsichki")}>
            Всички · {linkove.length}
          </button>
          {grupi.map((g) => (
            <button key={g.grupa} type="button" aria-pressed={filtar === g.grupa} onClick={() => setFiltar(g.grupa)} className={chip(filtar === g.grupa)}>
              {g.label} · {g.linkove.length}
            </button>
          ))}
        </div>
      )}

      {vidimi.map((g) => (
        <div key={g.grupa} className="space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-orange-200/90">{g.label}</h3>
          {g.linkove.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/15 px-3 py-2 text-xs text-[var(--color-text-tertiary)]">
              Още няма линк тук. Добави първия с „➕ Добави линк“ отдолу.
            </p>
          ) : (
            <ul className="space-y-2">
              {g.linkove.map((l) => (
                <li key={l.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <p className="break-words text-sm font-semibold leading-snug">{l.ime}</p>
                  {l.koga && (
                    <p className="mt-0.5 text-xs leading-snug text-[var(--color-text-secondary)]">
                      <span className="font-semibold text-orange-200">Кога: </span>
                      {l.koga}
                    </p>
                  )}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => kopiraj(`${l.id}:l`, l.url)}
                      aria-label={`Копирай линка: ${l.ime}`}
                      className={`${BTN} rounded-lg border-white/20 px-2 text-xs text-[var(--color-text-primary)]`}
                    >
                      {kopirano === `${l.id}:l` ? "✓ Копирано" : "📋 Копирай линка"}
                    </button>
                    <button
                      type="button"
                      onClick={() => kopiraj(`${l.id}:s`, zatopliSaobshtenie(l, ime, forma))}
                      aria-label={`Копирай със съобщение: ${l.ime}`}
                      className={`${BTN} rounded-lg border-orange-400/60 bg-orange-500/15 px-2 text-xs text-orange-50`}
                    >
                      {kopirano === `${l.id}:s` ? (
                        "✓ Копирано"
                      ) : (
                        <>
                          <span className="sm:hidden">💬 Със съобщение</span>
                          <span className="hidden sm:inline">💬 Копирай със съобщение</span>
                        </>
                      )}
                    </button>
                  </div>
                  {!kompakten && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--color-text-tertiary)]">
                      <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline-offset-2 hover:underline">
                        🔗 Отвори
                      </a>
                      {l.dobavil && <span>добави {l.dobavil}</span>}
                      {mozheDaSkriva && <SkriiLink id={l.id} ime={l.ime} />}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}

      <p className="text-[11px] leading-snug text-[var(--color-text-tertiary)]">
        💬 копира кратко съобщение {forma === "vie" ? "на „Вие“" : "на „ти“"} с името, линка на отделен ред и „🌐 promarketing.pw“. Погледни го във Viber, преди да пратиш.
      </p>
    </div>
  );
}

/** Панелът в картата: чете списъка при първото отваряне (после е от паметта на страницата). */
export function ZatopliPanel({ ime }: { ime?: string | null }) {
  const [res, setRes] = useState<Spisak | null>(gotovSpisak);

  useEffect(() => {
    if (res) return;
    let alive = true;
    void zaredi().then((r) => {
      if (alive) setRes(r);
    });
    return () => {
      alive = false;
    };
  }, [res]);

  return (
    <div className="rounded-xl border border-orange-400/30 bg-orange-500/[0.05] p-2.5">
      {!res ? (
        <p className="text-xs text-[var(--color-text-secondary)]">⏳ Зареждам затоплящите материали…</p>
      ) : !res.ok ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-red-300">
          <span>{res.error}</span>
          <button type="button" onClick={() => setRes(null)} className={`${BTN} rounded-lg border-white/20 px-3 text-xs text-[var(--color-text-secondary)]`}>
            ↻ Опитай пак
          </button>
        </div>
      ) : (
        <ZatoplyaneSpisak linkove={res.linkove} ime={ime} kompakten />
      )}
    </div>
  );
}

/** Компактният бутон в картата на лийда и след изхода „🙈 Не се яви“ / „📄 Оферта“. */
export function ZatopliBtn({ ime, className = "" }: { ime?: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${BTN} rounded-lg border-orange-400/60 bg-orange-500/10 px-3 text-sm text-orange-100 hover:bg-orange-500/20`}
      >
        🔥 Затопли{open ? " ▴" : " · видео, отзиви, PDF"}
      </button>
      {open && (
        <div className="mt-2">
          <ZatopliPanel ime={ime} />
        </div>
      )}
    </div>
  );
}

function Submit({ children, className }: { children: React.ReactNode; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${BTN} rounded-lg disabled:opacity-50 ${className}`}>
      {pending ? "⏳ …" : children}
    </button>
  );
}

/** „🙈 Скрий“ — само мениджърът и Ивайло (сървърът проверява пак). Линкът не се трие. */
function SkriiLink({ id, ime }: { id: string; ime: string }) {
  const [state, action] = useActionState<EkipActionResult | null, FormData>(async (prev, fd) => {
    const r = await zatoplyaneSkriiAction(prev, fd);
    if (r.ok) zabraviZatoplyane();
    return r;
  }, null);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(`Скриваш „${ime}“? Няма да излиза в списъка (не се трие).`)) e.preventDefault();
      }}
      className="inline-flex items-center gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <Submit className="border-white/15 px-2 text-[11px] text-[var(--color-text-tertiary)]">🙈 Скрий</Submit>
      {state?.error && <span className="text-red-300">{state.error}</span>}
    </form>
  );
}

const POLE =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)] focus:border-orange-300/60";

/**
 * „➕ Добави линк“ — сетър, клоузър, мениджър, Ивайло. Вижда се веднага при всички.
 * Пращането е през onSubmit, не през `action`: при грешка (напр. „линкът вече е в списъка“)
 * написаното остава в полетата; изчиства се само след успешно добавяне.
 */
export function ZatoplyaneDobavi() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<EkipActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function prati(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const r = await zatoplyaneDobaviAction(null, fd).catch((): EkipActionResult => ({ ok: false, error: "Не се записа — опитай пак след малко." }));
      setState(r);
      if (r.ok) {
        form.reset();
        zabraviZatoplyane();
      }
    });
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${BTN} w-full rounded-lg border-orange-400/50 px-3 text-sm text-orange-100 sm:w-auto`}
      >
        ➕ Добави линк{open ? " ▴" : ""}
      </button>
      {state?.ok && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {state.message}</p>}
      {open && (
        <form onSubmit={prati} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold">Заглавие · какво е</span>
            <input name="ime" required minLength={3} maxLength={120} placeholder="напр. 🎥 Отзив · Мария, фризьорски салон" className={POLE} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Линкът</span>
            <input name="url" type="url" inputMode="url" required maxLength={500} placeholder="https://…" className={POLE} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Категория</span>
            <select name="kategoriya" required defaultValue="" className={POLE}>
              <option value="" disabled>
                избери
              </option>
              {ZATOPLYANE_KATEGORII.map((k) => (
                <option key={k} value={k}>
                  {ZATOPLYANE_KATEGORIYA_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Кога да го пратиш · един ред</span>
            <input name="koga" required minLength={3} maxLength={200} placeholder="напр. „Не вярвам, че ще стане при мен“ · фризьори и салони" className={POLE} />
          </label>
          <p className="text-[11px] leading-snug text-[var(--color-text-tertiary)]">
            Само истински линкове, които клиентът може да отвори: без цени, без записи от уебинарите, без вътрешни документи. Скрива ги мениджърът.
          </p>
          <button
            type="submit"
            disabled={pending}
            className={`${BTN} w-full rounded-lg border-orange-400/60 bg-orange-500/15 px-3 text-sm text-orange-50 disabled:opacity-50 sm:w-auto`}
          >
            {pending ? "⏳ Добавям…" : "➕ Добави"}
          </button>
          {state?.error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-300">{state.error}</p>}
        </form>
      )}
    </div>
  );
}
