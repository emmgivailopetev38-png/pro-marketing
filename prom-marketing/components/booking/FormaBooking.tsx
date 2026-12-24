"use client";
import type { FormEvent, Ref } from "react";
import { CalendarCheck, Mail, Phone } from "lucide-react";
import { LichniDanni } from "@/components/landing/v2/LichniDanni";
import { track } from "@/lib/analytics/track";
import { DEMO_BRANSHOVE, type DemoBransh } from "@/lib/site/priziv";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { denIChas } from "./booking-pomosht";
import s from "./booking.module.css";

export type Poleta = { name: string; phone: string; email: string; business: string };
export const PRAZNI_POLETA: Poleta = { name: "", phone: "", email: "", business: "" };

/** Формата на /booking: идва в кадър след избора на час; написаното остава и при смяна на часа. */
export function FormaBooking({
  slot,
  za,
  poleta,
  onPole,
  onSubmit,
  busy,
  error,
  formaRef,
  imeRef,
}: {
  slot: string;
  za?: DemoBransh | null;
  poleta: Poleta;
  onPole: (ime: keyof Poleta, stoinost: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  error: string | null;
  formaRef: Ref<HTMLFormElement>;
  imeRef: Ref<HTMLInputElement>;
}) {
  const pole = (ime: keyof Poleta) => ({
    id: `bk-${ime}`,
    name: ime,
    value: poleta[ime],
    onChange: (e: { target: { value: string } }) => onPole(ime, e.target.value),
  });
  return (
    <form
      ref={formaRef}
      onSubmit={onSubmit}
      // Полетата, които браузърът сам спира. Само кое поле е, без написаното.
      onInvalid={(e) => track("booking_forma_greshka", { vid: "pole", pole: (e.target as HTMLInputElement).name })}
      className={s.forma}
      aria-label="Данни за консултацията"
    >
      <div className={s.izbran}>
        <CalendarCheck aria-hidden />
        <p>
          <strong>{denIChas(slot)}</strong>
          <span>60 минути онлайн, с консултант от екипа на Ивайло Петев</span>
        </p>
      </div>
      {za ? <p className={s.demoZa}>Ще ти направим демо за {DEMO_BRANSHOVE[za]}</p> : null}

      <div className={s.pole}>
        <label htmlFor="bk-name">Име и фамилия</label>
        <input {...pole("name")} ref={imeRef} required minLength={2} maxLength={120} autoComplete="name" />
      </div>
      <div className={s.pole}>
        <label htmlFor="bk-phone">Телефон</label>
        <input {...pole("phone")} type="tel" required minLength={6} maxLength={40} autoComplete="tel" />
      </div>
      <div className={`${s.pole} ${s.shirok}`}>
        <label htmlFor="bk-email">Имейл</label>
        <input {...pole("email")} type="email" required maxLength={200} autoComplete="email" />
      </div>
      <div className={`${s.pole} ${s.shirok}`}>
        <label htmlFor="bk-business">
          Фирма и дейност <span>(по желание)</span>
        </label>
        <input {...pole("business")} maxLength={200} autoComplete="organization" />
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      {error ? (
        <p role="alert" className={`${s.greshka} ${s.tsyal}`}>
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy} className={`pm-btn ${s.tsyal} disabled:opacity-60`}>
        {busy ? "Записвам…" : "Запази часа"}
      </button>
      <LichniDanni className={`${s.danni} ${s.tsyal}`} />
      <ul className={`${s.sledva} ${s.tsyal}`} aria-label="Какво следва">
        <li>
          <Mail aria-hidden />
          <span>Поканата с линка за срещата идва на имейла ти.</span>
        </li>
        <li>
          <Phone aria-hidden />
          <span>
            Ако нещо изникне, звънни на <a href={SAIT_TEL_HREF}>{SAIT_TEL_DISPLAY}</a>.
          </span>
        </li>
      </ul>
    </form>
  );
}
