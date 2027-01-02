import type { ReactNode } from "react";
import s from "./shema.module.css";

/* Пътят на данните: от камерата до телефона. Касата влиза отстрани, в облака. */

const Ikona = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className={s.ikona} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    {children}
  </svg>
);

const PAT = [
  {
    ime: "Камерите",
    tekst: "Гледат, както и сега. Повечето IP камери стават.",
    ik: (
      <Ikona>
        <path d="M6 14h26l8 8v8H6z" />
        <circle cx="16" cy="22" r="4" />
        <path d="M18 30v10h-8" />
      </Ikona>
    ),
  },
  {
    ime: "Малък компютър в обекта",
    tekst: "Vision модел гледа непрекъснато и брои. Видеото остава в обекта.",
    ik: (
      <Ikona>
        <rect x="8" y="14" width="32" height="20" rx="4" />
        <path d="M16 24h8M32 24h.1M14 34v5M34 34v5" />
      </Ikona>
    ),
  },
  {
    ime: "Облак в ЕС",
    tekst: "Тук се пазят числата, събитията и единични кадри.",
    ik: (
      <Ikona>
        <path d="M14 36a8 8 0 0 1 0-16 11 11 0 0 1 21-1 8.500 8.500 0 0 1 0 17z" />
      </Ikona>
    ),
    kasa: "Касовият софтуер праща бележките и сторното, а ако моделът го дава, и отварянето на чекмеджето. Проверяваме твоя предварително.",
  },
  {
    ime: "Claude на телефона и компютъра",
    tekst: "Питаш с обикновени думи. Claude получава само числата и кадъра, за които питаш, и ти отговаря.",
    ik: (
      <Ikona>
        <rect x="14" y="5" width="20" height="38" rx="4" />
        <path d="M20 16h8M20 23h8M23 37h2" />
      </Ikona>
    ),
  },
];

export function Shema() {
  return (
    <ol className={s.shema}>
      {PAT.map((p) => (
        <li key={p.ime} className={p.kasa ? s.sKasa : undefined}>
          {p.ik}
          <div>
            <h3>{p.ime}</h3>
            <p>{p.tekst}</p>
          </div>
          {p.kasa ? (
            <p className={s.kasa}>
              <b>Касата</b> {p.kasa}
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
