"use client";
import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { novLiidAction } from "@/app/ekip/nov-liid-actions";
import { PRODUKT_INFO, PRODUKTI } from "@/lib/leads/produkt";
import { RUCHNI_OTKADE } from "@/lib/leads/ruchen";
import type { Kandidat, NovLiidStanje, Pole } from "@/lib/team/ruchen-liid-rules";

const PRAZNO: NovLiidStanje = { status: "prazno" };

const ROLYA: Partial<Record<Kandidat["rolya"], string>> = { setter: "сетър", sales: "клоузър" };

/** Полетата — 16 px на телефона (iPhone не приближава), пълна ширина, без хоризонтален скрол. */
const POLE =
  "mt-1 block w-full min-w-0 rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-base text-[var(--color-text-primary)] sm:text-sm";
const ETIKET = "block text-xs font-semibold text-[var(--color-text-secondary)]";
const CHIP =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/15 bg-white/[0.03] px-3.5 text-sm font-semibold text-[var(--color-text-secondary)] has-[:checked]:border-[var(--color-accent-cyan)] has-[:checked]:bg-[var(--color-accent-cyan)]/15 has-[:checked]:text-[var(--color-accent-cyan)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--color-accent-cyan)]";

function Greshka({ greshki, pole }: { greshki?: Partial<Record<Pole, string>>; pole: Pole }) {
  const t = greshki?.[pole];
  return t ? (
    <p id={`nl-${pole}-g`} className="mt-1 text-xs text-rose-300">
      {t}
    </p>
  ) : null;
}

/**
 * „➕ Нов лийд“ (11.12.2026, Ивайло: „въведи да се вмъкват хората ръчно нови лийдове“) —
 * препоръка, лична мрежа, събитие, входящо обаждане, Viber/Messenger, Instagram/TikTok.
 * Бутонът стои горе в „Звънене“ и „Лийдове“; формата се отваря под заглавието.
 *
 * Преди запис сървърът търси човека по телефона (последните 9 цифри) и имейла — ако
 * вече е в CRM-а или в студените, нов картон НЕ се прави: излиза при кого е и бутон
 * „📝 Добави бележката към него“. Нищо автоматично не тръгва към човека.
 */
export function NovLiid({ az, mozheIzbira, kandidati }: { az: string; mozheIzbira: boolean; kandidati: Kandidat[] }) {
  const [open, setOpen] = useState(false);
  // Нов ключ = празна форма и чисто състояние („➕ Още един“).
  const [n, setN] = useState(0);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--color-accent-cyan)] px-4 text-sm font-semibold text-white shadow-sm"
      >
        {open ? "✕ Затвори" : "➕ Нов лийд"}
      </button>
      {open && (
        <div className="w-full basis-full">
          <Forma key={n} az={az} mozheIzbira={mozheIzbira} kandidati={kandidati} oshte={() => setN((x) => x + 1)} zatvori={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}

function Forma({
  az,
  mozheIzbira,
  kandidati,
  oshte,
  zatvori,
}: {
  az: string;
  mozheIzbira: boolean;
  kandidati: Kandidat[];
  oshte: () => void;
  zatvori: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, run, pending] = useActionState(novLiidAction, PRAZNO);
  // Без `action` на формата: React не я изчиства след отговор — при дубликат полетата
  // трябват за „Добави бележката“, а при грешка човекът поправя, не пише наново.
  const prati = (rezhim: "nov" | "belezhka") => {
    const f = ref.current;
    if (!f || pending) return;
    const fd = new FormData(f);
    fd.set("rezhim", rezhim);
    startTransition(() => run(fd));
  };
  const greshki = state.status === "greshka" ? state.greshki : undefined;
  const aria = (p: Pole) => (greshki?.[p] ? { "aria-invalid": true, "aria-describedby": `nl-${p}-g` } : {});

  if (state.status === "zapisan" || state.status === "belezhka") {
    return (
      <div className="mt-1 rounded-2xl border border-emerald-400/40 bg-emerald-400/10 p-4 text-sm text-emerald-200" role="status">
        <p className="font-semibold">{state.tekst}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {state.link && (
            <Link href={state.link} className="inline-flex min-h-11 items-center rounded-xl border border-emerald-400/50 px-3.5 font-semibold">
              Отвори картата →
            </Link>
          )}
          <button type="button" onClick={oshte} className="min-h-11 rounded-xl bg-[var(--color-accent-cyan)] px-4 font-semibold text-white">
            ➕ Още един
          </button>
          <button type="button" onClick={zatvori} className="min-h-11 rounded-xl border border-white/15 px-3.5 text-[var(--color-text-secondary)]">
            Готово
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={ref}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        prati("nov");
      }}
      className="mt-1 w-full max-w-xl space-y-4 rounded-2xl border border-[var(--color-accent-cyan)]/30 bg-white/[0.03] p-4"
      aria-label="Нов лийд"
    >
      <div>
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">➕ Нов лийд на ръка</h2>
        <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">
          Препоръка, познат, събитие, обаждане, съобщение. Без автоматични писма и без Ели — звъни човекът, на когото е.
        </p>
      </div>

      {state.status === "greshka" && (
        <p className="rounded-xl border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-sm text-rose-300" role="alert">
          {state.greshka}
        </p>
      )}

      {state.status === "dublikat" && (
        <div className="rounded-xl border border-amber-400/45 bg-amber-400/10 p-3 text-sm text-amber-200" role="alert">
          <p className="font-semibold">⚠️ {state.tekst}</p>
          <p className="mt-1 text-xs text-amber-200/80">Нов картон не правя — същият човек остава на едно място.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {state.link && (
              <Link href={state.link} className="inline-flex min-h-11 items-center rounded-xl border border-amber-400/50 px-3.5 font-semibold">
                Отвори {state.vid === "studen" ? "студените" : "картата"} →
              </Link>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => prati("belezhka")}
              className="min-h-11 rounded-xl bg-[var(--color-accent-cyan)] px-4 font-semibold text-white disabled:opacity-50"
            >
              {pending ? "Записвам…" : "📝 Добави бележката към него"}
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={ETIKET}>
          Име *
          <input name="ime" required autoComplete="off" placeholder="Иван Петров" className={POLE} {...aria("ime")} />
          <Greshka greshki={greshki} pole="ime" />
        </label>
        <label className={ETIKET}>
          Телефон *
          <input name="telefon" type="tel" inputMode="tel" required autoComplete="off" placeholder="0888 123 456" className={POLE} {...aria("telefon")} />
          <Greshka greshki={greshki} pole="telefon" />
        </label>
        <label className={ETIKET}>
          Имейл
          <input name="imeil" type="email" inputMode="email" autoComplete="off" placeholder="по желание" className={POLE} {...aria("imeil")} />
          <Greshka greshki={greshki} pole="imeil" />
        </label>
        <label className={ETIKET}>
          Фирма / бизнес
          <input name="firma" autoComplete="off" placeholder="по желание · напр. „строителна фирма, Пловдив“" className={POLE} {...aria("firma")} />
          <Greshka greshki={greshki} pole="firma" />
        </label>
      </div>

      <fieldset>
        <legend className={ETIKET}>За какво е *</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {PRODUKTI.map((p) => (
            <label key={p} className={CHIP} title={PRODUKT_INFO[p].hint}>
              <input type="radio" name="produkt" value={p} className="sr-only" />
              {PRODUKT_INFO[p].label}
            </label>
          ))}
        </div>
        <Greshka greshki={greshki} pole="produkt" />
      </fieldset>

      <fieldset>
        <legend className={ETIKET}>Откъде е *</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {RUCHNI_OTKADE.map((o) => (
            <label key={o.key} className={CHIP}>
              <input type="radio" name="otkade" value={o.key} className="sr-only" />
              {o.label}
            </label>
          ))}
        </div>
        <Greshka greshki={greshki} pole="otkade" />
      </fieldset>

      <label className={ETIKET}>
        Бележка
        <textarea
          name="belezhka"
          rows={3}
          placeholder="Кой го препоръча, какво търси, кога да му звъннем…"
          className={POLE}
          {...aria("belezhka")}
        />
        <Greshka greshki={greshki} pole="belezhka" />
      </label>

      {mozheIzbira ? (
        <label className={ETIKET}>
          Чий е
          <select name="chiy" defaultValue="rotacia" className={POLE} {...aria("chiy")}>
            <option value="rotacia">🔄 По ротацията — като новите от рекламата</option>
            {kandidati.map((k) => (
              <option key={k.id} value={k.id}>
                {k.ime}
                {ROLYA[k.rolya] ? ` · ${ROLYA[k.rolya]}` : ""}
                {k.vOpashka ? "" : " · без опашка (в „Продажби“)"}
              </option>
            ))}
          </select>
          <Greshka greshki={greshki} pole="chiy" />
        </label>
      ) : (
        <p className="text-xs text-[var(--color-text-secondary)]">
          👤 Чий е: <b className="text-[var(--color-text-primary)]">твой, {az}</b> — излиза в „🆕 Нови“ за първи разговор.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 flex-1 rounded-xl bg-[var(--color-accent-cyan)] px-4 text-sm font-semibold text-white disabled:opacity-50 sm:flex-none"
        >
          {pending ? "Проверявам и записвам…" : "➕ Запиши лийда"}
        </button>
        <button type="button" onClick={zatvori} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm text-[var(--color-text-secondary)]">
          Затвори
        </button>
      </div>
    </form>
  );
}
