"use client";

import { PREZENTACIA_LIID } from "@/lib/leads/zvani-chovek";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LichniDanni } from "@/components/landing/v2/LichniDanni";
import { track } from "@/lib/analytics/track";
import { ga4Event } from "@/lib/google/gtag-client";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import s from "./prezentacia.module.css";

/** Лепкавият бутон се маха, щом телефонът е оставен или часът е записан. */
export const PRIETO_SABITIE = "pm-prezentacia-prieto";
/** ⛔ Без „Академия · “ отпред: такъв лийд не стига до екипа (isAkademiaMessage). */
export const SAOBSHTENIE = {
  firma: `${PREZENTACIA_LIID} · има фирма`,
  obuchenie: `${PREZENTACIA_LIID} · без фирма, иска AI обучение`,
} as const;
type Koi = keyof typeof SAOBSHTENIE;

const IZBOR: { koi: Koi; ime: string; kakvo: string }[] = [
  { koi: "firma", ime: "Имам фирма", kakvo: "Получаваш безплатна консултация и безплатно демо за фирмата ти. После има и тестов период." },
  { koi: "obuchenie", ime: "Нямам фирма, искам да се науча на AI", kakvo: "Получаваш безплатна консултация за AI обучението." },
];

/** „Остави телефон“ на /prezentacia: вторият избор, под календара. Стои на две места: `myasto` казва откъде е дошъл телефонът. */
export function FormaPrezentacia({ myasto }: { myasto: "gore" | "dolu" }) {
  const id = useId();
  const [ime, setIme] = useState("");
  const [phone, setPhone] = useState("");
  const [deynost, setDeynost] = useState("");
  const [koi, setKoi] = useState<Koi>("firma");
  const [status, setStatus] = useState<"gotov" | "prashta" | "prieto" | "telefon" | "greshka">("gotov");
  const telRef = useRef<HTMLInputElement>(null);
  const prietoRef = useRef<HTMLDivElement>(null);

  // Формата изчезва заедно с бутона: фокусът отива на отговора.
  useEffect(() => {
    if (status === "prieto") prietoRef.current?.focus();
  }, [status]);

  async function prati(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "prashta") return;
    if (phone.replace(/\D/g, "").length < 8) {
      setStatus("telefon");
      telRef.current?.focus();
      return;
    }
    setStatus("prashta");
    try {
      const res = await fetch("/api/leads/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: ime.trim(), phone: phone.trim(), company_activity: deynost.trim(), message: SAOBSHTENIE[koi] }),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !j?.ok) {
        setStatus("greshka");
        return;
      }
      setStatus("prieto");
      window.dispatchEvent(new Event(PRIETO_SABITIE));
      track("prezentacia_ostaven_telefon", { myasto, koi });
      ga4Event("generate_lead", { form: "Prezentacia" });
    } catch {
      setStatus("greshka");
    }
  }

  return (
    <div data-tel-forma>
      {status === "prieto" ? null : (
        <form onSubmit={prati} className={s.forma} aria-label="Остави телефон" noValidate>
          <div className={s.pole}>
            <label htmlFor={`${id}-ime`}>Име</label>
            <input id={`${id}-ime`} className="ph-no-capture" type="text" maxLength={120} autoComplete="name" value={ime} onChange={(e) => setIme(e.target.value)} />
          </div>
          <div className={s.pole}>
            <label htmlFor={`${id}-tel`}>
              Телефон <span>(задължително)</span>
            </label>
            <input
              ref={telRef}
              id={`${id}-tel`}
              className="ph-no-capture"
              type="tel"
              inputMode="tel"
              required
              maxLength={40}
              autoComplete="tel"
              placeholder="0888 123 456"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (status === "telefon") setStatus("gotov");
              }}
              aria-invalid={status === "telefon"}
              aria-describedby={status === "telefon" ? `${id}-greshka` : undefined}
            />
          </div>
          <fieldset className={s.izbor}>
            <legend>За кого е</legend>
            {IZBOR.map((x) => (
              <button key={x.koi} type="button" aria-pressed={koi === x.koi} onClick={() => setKoi(x.koi)}>
                {x.ime}
              </button>
            ))}
          </fieldset>
          <p className={s.kakvo}>{IZBOR.find((x) => x.koi === koi)?.kakvo}</p>
          <div className={s.pole}>
            <label htmlFor={`${id}-deynost`}>
              С какво се занимаваш <span>(по избор)</span>
            </label>
            <input id={`${id}-deynost`} className="ph-no-capture" type="text" maxLength={200} value={deynost} onChange={(e) => setDeynost(e.target.value)} />
          </div>
          <button type="submit" disabled={status === "prashta"} className="pm-btn disabled:opacity-60">
            {status === "prashta" ? "Изпращам…" : "Обадете ми се"}
          </button>
        </form>
      )}
      <div aria-live="polite">
        {status === "telefon" ? (
          <p id={`${id}-greshka`} className={`${s.greshka} mt-3`}>
            Провери телефона. Трябват поне 8 цифри.
          </p>
        ) : null}
        {status === "greshka" ? (
          <p className={`${s.greshka} mt-3`}>
            Не се изпрати. Опитай пак или звънни на <a href={SAIT_TEL_HREF}>{SAIT_TEL_DISPLAY}</a>.
          </p>
        ) : null}
        {status === "prieto" ? (
          <div ref={prietoRef} tabIndex={-1} className={s.prieto}>
            <p>
              <strong>Прието. Звъним ти в работен ден между 12 и 18 ч.</strong>
            </p>
            <p>
              Ако бързаш, звънни на <a href={SAIT_TEL_HREF}>{SAIT_TEL_DISPLAY}</a>.
            </p>
          </div>
        ) : null}
      </div>
      {status === "prieto" ? null : <LichniDanni className={`${s.danni} mt-3`} />}
    </div>
  );
}
