"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackBookingSuccess } from "@/lib/cal/embed";
import { track } from "@/lib/analytics/track";
import { DEMO_FIRMA_KLUCH, type DemoBransh } from "@/lib/site/priziv";
import type { PickerCloser } from "./CloserSlotPicker";
import { belezhkaZa, denIChas, naiBlizakChas } from "./booking-pomosht";
import { FormaBooking, PRAZNI_POLETA, type DumiBooking, type Poleta } from "./FormaBooking";
import { GotovoBooking } from "./GotovoBooking";
import { TEXT, VID } from "./razgovor-vid";
import st from "./booking.module.css";

const fmtDay = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  const wd = d.toLocaleDateString("bg-BG", { weekday: "short", timeZone: "UTC" });
  return { wd, dm: `${day.slice(8, 10)}.${day.slice(5, 7)}` };
};

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/**
 * Единият календар на /razgovor (Стефчо, 29.11: „нека автоматично им избира
 * оператор, не те да си избират“ + „само за 72 ч напред“). Показва общите
 * свободни часове на всички консултанти; кой поема срещата, избира системата.
 *
 * /booking (04.12.2026, Ивайло): същият календар, но официално консултацията е
 * с `host` („Ивайло Петев“) — името на консултанта не се показва никъде;
 * отзад системата пак разпределя наполовина между клоузърите.
 */
export function RazgovorPicker({
  closers,
  host,
  ti = false,
  svetla = false,
  prazno,
  nov = false,
  za = null,
  greshka = false,
  dumi,
  popalni,
  onZapisan,
  onKadar,
}: {
  closers: PickerCloser[];
  /** Официалното име на консултацията. Без него — „с <консултанта> от екипа“. */
  host?: string;
  /** „ти“ вместо „Вие“ */
  ti?: boolean;
  /** светлият вид за страниците в зелената гама (PM_KLAS) */
  svetla?: boolean;
  /** какво стои под „часовете се изчерпаха“ (телефонът и имейлът на /booking) */
  prazno?: React.ReactNode;
  /** /booking от 24.12.2026: най-близкият час, формата идва в кадър, пита за фирмата, нов екран след запис */
  nov?: boolean;
  /** браншът от живото демо на началната (/booking?za=…), вече проверен през branshOtZa */
  za?: DemoBransh | null;
  /** часовете не са се заредили (грешка), вместо да са изчерпани */
  greshka?: boolean;
  /** само при `nov`: думите за страница, на която идват и хора без фирма (/prezentacia) */
  dumi?: DumiBooking;
  /**
   * само при `nov`: вече известното за човека (вграденият календар го получава от формата на
   * страницата с видеото). Стои в полето, докато човекът не го пипне; написаното от него печели.
   */
  popalni?: Partial<Poleta> | null;
  /** вика се след успешен запис */
  onZapisan?: (zapis: { bookingId: string; slot: string }) => void;
  /** само при `nov`: кое идва в кадър (формата, часовете, потвърждението). Подавай постоянна функция. */
  onKadar?: (kadar: HTMLElement) => void;
}) {
  const t = ti ? TEXT.ti : TEXT.vie;
  const v = svetla ? VID.svetal : VID.tamen;
  // час → консултантите, при които е свободен
  const bySlot = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const c of closers) for (const s of c.slots) m.set(s, [...(m.get(s) ?? []), c.id]);
    return m;
  }, [closers]);

  const days = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of [...bySlot.keys()].sort()) {
      const d = s.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), s]);
    }
    return [...m.entries()];
  }, [bySlot]);

  const [day, setDay] = useState<string | null>(days[0]?.[0] ?? null);
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<{ when: string; who: string; meetUrl: string | null; slot: string } | null>(null);

  // Само при `nov`: написаното живее тук, за да не се губи при смяна на деня или при зает час.
  const [poleta, setPoleta] = useState<Poleta>(PRAZNI_POLETA);
  const [pipnati, setPipnati] = useState<ReadonlySet<keyof Poleta>>(new Set());
  // Каквото се вижда във формата: написаното от човека, иначе подаденото отвън.
  const pokazani = useMemo<Poleta>(() => {
    const ot = (ime: keyof Poleta) => (pipnati.has(ime) ? poleta[ime] : popalni?.[ime] || poleta[ime]);
    return { name: ot("name"), phone: ot("phone"), email: ot("email"), business: ot("business") };
  }, [poleta, pipnati, popalni]);
  const [kam, setKam] = useState<{ kade: "forma" | "chasove" | "gotovo" } | null>(null);
  const zapochnata = useRef(false);
  const formaRef = useRef<HTMLFormElement>(null);
  const imeRef = useRef<HTMLInputElement>(null);
  const chasoveRef = useRef<HTMLParagraphElement>(null);
  const gotovoRef = useRef<HTMLHeadingElement>(null);
  const naiBlizak = useMemo(() => (nov ? naiBlizakChas(bySlot.keys(), taken) : null), [nov, bySlot, taken]);

  // След избор на час формата идва в кадър и курсорът е на името; след запис идва потвърждението.
  useEffect(() => {
    if (!kam) return;
    const tiho = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fokus = { forma: imeRef, chasove: chasoveRef, gotovo: gotovoRef }[kam.kade].current;
    const kadar = { forma: formaRef.current, chasove: chasoveRef.current, gotovo: gotovoRef.current?.parentElement }[kam.kade];
    fokus?.focus({ preventScroll: true });
    // В рамка на чужда страница скролът е работа на страницата отвън (onKadar): scrollIntoView тук
    // излиза от рамката и я мести втори път, срещу скрипта за вграждане.
    const vRamka = !!onKadar && window.parent !== window;
    if (!vRamka) kadar?.scrollIntoView({ behavior: tiho ? "instant" : "smooth", block: "start" });
    if (kadar) onKadar?.(kadar);
  }, [kam, onKadar]);

  function izberiChas(izbran: string, otkade: "reshetka" | "nai_blizak") {
    setSlot(izbran);
    setError(null);
    if (!nov) return;
    setDay(izbran.slice(0, 10));
    track(otkade === "nai_blizak" ? "booking_nai_blizak_chas" : "booking_chas_izbran", {
      den: izbran.slice(0, 10),
      chas: izbran.slice(11, 16),
    });
    // Името на фирмата, написано в демото на началната (само в тази сесия на браузъра).
    if (!pokazani.business && !zapochnata.current) {
      try {
        const firma = (sessionStorage.getItem(DEMO_FIRMA_KLUCH) ?? "").trim().slice(0, 200);
        if (firma) setPoleta((p) => ({ ...p, business: firma }));
      } catch {
        /* без sessionStorage полето остава празно */
      }
    }
    setKam({ kade: "forma" });
  }

  function smeniPole(ime: keyof Poleta, stoinost: string) {
    if (!zapochnata.current) {
      zapochnata.current = true;
      track("booking_forma_zapochnata", { parvo_pole: ime });
    }
    setPoleta((p) => ({ ...p, [ime]: stoinost }));
    setPipnati((p) => (p.has(ime) ? p : new Set(p).add(ime)));
  }

  if (done && nov) return <GotovoBooking slot={done.slot} meetUrl={done.meetUrl} zaglavieRef={gotovoRef} podgotovka={dumi?.podgotovka} />;

  if (done) {
    return (
      <div className={v.gotovo}>
        <p className="text-5xl">✅</p>
        <h3 className={v.gotovoH}>{t.done}</h3>
        <p className={`mt-3 ${v.mut}`}>
          Разговорът е <strong className={v.ink}>{done.when}</strong> (българско време), 60 минути, с {host ?? `${done.who} от екипа`}.
        </p>
        <p className={`mt-2 ${v.mut}`}>{t.invite}</p>
        {done.meetUrl ? (
          <p className="mt-4">
            <a href={done.meetUrl} target="_blank" rel="noopener noreferrer" className={v.link}>
              Линк за срещата (Google Meet)
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  if (!days.length) {
    return (
      <div className={v.prazno}>
        {greshka ? t.neSeZaredi : t.empty}
        {prazno}
      </div>
    );
  }

  const daySlots = (days.find(([d]) => d === day)?.[1] ?? []).filter((s) => !taken.has(s));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot || busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      // Системата избира оператора: случаен от свободните за този час; при „зает“ опитва следващия.
      const ids = [...(bySlot.get(slot) ?? [])].filter((id) => closers.some((c) => c.id === id));
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      let lastError: string = t.retry;
      let zaet = false;
      for (const closerId of ids) {
        const res = await fetch("/api/booking/kloozar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            closer_id: closerId,
            slot,
            name: String(f.get("name") ?? ""),
            email: String(f.get("email") ?? ""),
            phone: String(f.get("phone") ?? ""),
            website: String(f.get("website") ?? ""),
            ...(nov ? { business: pokazani.business.trim() || null, note: za ? belezhkaZa(za) : null } : {}),
            source_url: window.location.href,
          }),
        });
        const j = (await res.json().catch(() => null)) as
          | { ok: true; bookingId: string; when: string; closer?: string; meetUrl: string | null }
          | { ok: false; error: string; code?: string }
          | null;
        if (j && j.ok) {
          try {
            trackBookingSuccess({ data: { uid: `crm_${j.bookingId}` } });
          } catch {
            /* аналитиката никога не чупи записването */
          }
          // Кой води решава сървърът (балансът по седмицата) — името идва от отговора.
          setDone({ when: j.when, who: j.closer || closers.find((c) => c.id === closerId)?.name || "консултант", meetUrl: j.meetUrl, slot });
          if (nov) setKam({ kade: "gotovo" });
          onZapisan?.({ bookingId: j.bookingId, slot });
          return;
        }
        if (j && !j.ok && j.code === "taken") {
          lastError = t.taken;
          zaet = true;
          continue;
        }
        zaet = false;
        lastError = j && !j.ok ? j.error : lastError;
        break;
      }
      if (nov) {
        track("booking_forma_greshka", { vid: zaet ? "zaet_chas" : "otkazan_zapis" });
        // Грешка в поле или в сървъра не изхвърля часа и написаното: поправя се и се праща пак.
        if (!zaet) {
          setError(lastError);
          return;
        }
        setKam({ kade: "chasove" });
      }
      setTaken((t) => new Set(t).add(slot));
      setSlot(null);
      setError(lastError);
    } catch {
      if (nov) track("booking_forma_greshka", { vid: "vrazka" });
      setError(t.offline);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={nov ? st.obvivka : v.obvivka}>
      {naiBlizak ? (
        <div className={st.naiBlizak}>
          <p>
            Най-близък свободен час: <strong>{denIChas(naiBlizak)}</strong>
          </p>
          <button type="button" onClick={() => izberiChas(naiBlizak, "nai_blizak")} aria-label={`Избери го: ${denIChas(naiBlizak)}`}>
            Избери го
          </button>
        </div>
      ) : null}
      <p className={nov ? st.stapka : `mb-3 ${v.stapka}`}>{t.day}</p>
      <div className={nov ? st.dni : v.dni}>
        {days.map(([d]) => {
          const { wd, dm } = fmtDay(d);
          const on = d === day;
          return (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDay(d);
                setSlot(null);
                setError(null);
                if (nov) track("booking_den_izbran", { den: d });
              }}
              aria-pressed={on}
              className={nov ? st.den : `${v.den} ${on ? v.denOn : v.denOff}`}
            >
              <span className={v.denSed}>{wd}</span>
              <span className={v.denData}>{dm}</span>
            </button>
          );
        })}
      </div>

      {day ? (
        <>
          {nov ? (
            <p ref={chasoveRef} tabIndex={-1} className={st.stapka}>
              2 · Избери час за {longDay(day)}
            </p>
          ) : (
            <p className={`mb-3 mt-5 ${v.stapka} first-letter:uppercase`}>2 · {longDay(day)} — {t.hour}</p>
          )}
          <div className={nov ? st.chasove : "grid grid-cols-3 gap-2 sm:grid-cols-6"}>
            {daySlots.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => izberiChas(s, "reshetka")}
                aria-pressed={s === slot}
                className={nov ? st.chas : `${v.chas} ${s === slot ? v.chasOn : v.chasOff}`}
              >
                {s.slice(11, 16)}
              </button>
            ))}
            {!daySlots.length ? <p className={`col-span-3 text-sm ${v.mut}`}>Няма свободни часове този ден.</p> : null}
          </div>
        </>
      ) : null}

      {slot && nov ? (
        <FormaBooking
          slot={slot}
          za={za}
          poleta={pokazani}
          onPole={smeniPole}
          onSubmit={submit}
          busy={busy}
          error={error}
          formaRef={formaRef}
          imeRef={imeRef}
          dumi={dumi}
        />
      ) : slot ? (
        <form
 onSubmit={submit} className={v.forma}>
          <p className={v.izbrano}>
            <strong>
              {longDay(slot.slice(0, 10))}, {slot.slice(11, 16)}
            </strong>{" "}
            · 60 минути · {host ? `с ${host} · ` : ""}онлайн (Google Meet)
          </p>
          <input name="name" required minLength={2} placeholder="Име и фамилия *" aria-label="Име и фамилия" autoComplete="name" className={v.pole} />
          <input name="phone" type="tel" required minLength={6} placeholder="Телефон *" aria-label="Телефон" autoComplete="tel" className={v.pole} />
          <input name="email" type="email" required placeholder="Имейл *" aria-label="Имейл" autoComplete="email" className={`md:col-span-2 ${v.pole}`} />
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          {error ? <p role="alert" className={`md:col-span-2 ${v.greshka}`}>{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className={v.buton}
          >
            {busy ? "Записвам…" : t.submit}
          </button>
        </form>
      ) : error ? (
        <p role="alert" className={`mt-4 ${v.greshka}`}>{error}</p>
      ) : null}
    </div>
  );
}
