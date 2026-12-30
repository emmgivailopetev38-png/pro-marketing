"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { zapishiSreshtaNaKlient, zapishiSreshtaNaNov } from "@/app/afiliat/sreshta-deistvia";
import { dalagDen, denIChas } from "@/components/booking/booking-pomosht";
import { poDni, saobshtenieZaChas, type SreshtaSastoyanie } from "@/lib/afiliat/sreshta-rules";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { Izprati, Otmetka, Pole, Rezultat } from "./poleta";
import { PredlozhiChasove, TiVie } from "./PredlozhiChasove";
import { SpodeliTekst } from "./Spodeli";

const CHIP = "rounded-xl border px-3 text-center font-bold tabular-nums transition-colors";
const VKL = "border-[var(--v2-cyan-2)] bg-[var(--v2-cyan-2)] text-white";
const IZKL = "border-[var(--v2-line)] bg-white text-[var(--v2-ink)] hover:border-[var(--v2-cyan-2)]";
const LINK = "font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4";

const sedmica = (den: string) => new Date(`${den}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "short", timeZone: "UTC" });

/** Видът на Karta от Rama.tsx: онзи файл носи и менюто, и колонтитула, не му е мястото в браузърния код. */
const Kutiya = ({ children }: { children: React.ReactNode }) => (
  <div className="v2-card min-w-0 max-w-[640px] p-5" style={{ transform: "none" }}>
    {children}
  </div>
);

function Obadi({ children }: { children: React.ReactNode }) {
  return (
    <Kutiya>
      <p className="text-[16px] font-semibold leading-relaxed">{children}</p>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[15.5px]">
        <a href={SAIT_TEL_HREF} className={LINK}>
          📞 {SAIT_TEL_DISPLAY}
        </a>
        <Link href="/afiliat/klienti" className={LINK}>
          Към „Моите клиенти“
        </Link>
      </p>
    </Kutiya>
  );
}

/** Екранът след записа: кога е срещата и съобщението, което партньорът праща на клиента. */
function Gotovo({ ime, chas, pokana, vie, setVie }: { ime: string; chas: { slot: string; meet: string | null }; pokana: boolean; vie: boolean; setVie: (v: boolean) => void }) {
  const tekst = saobshtenieZaChas({ ime, ...chas, vie });
  return (
    <Kutiya>
      <p role="status" className="text-[19px] font-extrabold leading-snug" style={{ color: "var(--v2-mint)" }}>
        ✅ Записана е: {denIChas(chas.slot)}
      </p>
      <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--v2-muted)]">
        {pokana ? "Поканата с линка тръгна на имейла му. " : ""}Прати му и това съобщение, за да му е под ръка{chas.meet ? " линкът" : " часът"}:
      </p>
      <TiVie vie={vie} setVie={setVie} />
      <p className="mt-4 whitespace-pre-line break-words rounded-xl border border-[var(--v2-line)] bg-white p-4 text-[15.5px] leading-relaxed">{tekst}</p>
      <SpodeliTekst tekst={tekst} />
      <p className="mt-5 text-[15px]">
        <Link href="/afiliat/klienti" className={LINK}>
          Към „Моите клиенти“
        </Link>
      </p>
    </Kutiya>
  );
}

export interface ZapishiSreshtaProps {
  /** null = нов човек („бързо записване“): формата пита и за името и телефона */
  klientId: string | null;
  /** името на клиента; при нов човек е началната стойност на полето */
  ime?: string;
  /** свободните часове, „2027-01-05T14:00“, българско време, по ред */
  chasove: string[];
  /** календарът не е отговорил: казваме го, вместо „няма часове“ */
  neSeZaredi?: boolean;
  /** защо точно на този клиент не може да се запази час */
  otkaz?: string | null;
  /** часът, който партньорът вече е записал */
  veche?: { slot: string; meet: string | null } | null;
  /** Оттук надолу е за скрипта за чат: каквото човекът вече е казал. */
  firma?: string;
  /** бележката за консултанта, до 600 знака */
  belezhka?: string;
  /** „ти / Вие“, когато превключвателят е на страницата */
  obrashtenie?: { vie: boolean; setVie: (v: boolean) => void };
  onZapisan?: (slot: string) => void;
}

export function ZapishiSreshta({ klientId, ime = "", chasove, neSeZaredi = false, otkaz = null, veche = null, firma = "", belezhka = "", obrashtenie, onZapisan }: ZapishiSreshtaProps) {
  const [s, act] = useActionState<SreshtaSastoyanie | null, FormData>(klientId ? zapishiSreshtaNaKlient : zapishiSreshtaNaNov, null);
  const [svoeVie, setSvoeVie] = useState(true);
  const { vie, setVie } = obrashtenie ?? { vie: svoeVie, setVie: setSvoeVie };
  const dni = poDni(chasove);
  const [izbranDen, setDen] = useState<string | null>(null);
  const [izbranChas, setChas] = useState<string | null>(null);

  const novChas = s?.chas?.slot;
  useEffect(() => {
    if (novChas) onZapisan?.(novChas);
  }, [novChas, onZapisan]);

  // След записа страницата се опреснява и клиентът вече има среща: отговорът на формата е с предимство.
  const zapisan = s?.chas ?? veche;
  if (zapisan) return <Gotovo ime={s?.klient?.ime ?? ime} chas={zapisan} pokana={!!s?.pokana} vie={vie} setVie={setVie} />;
  if (otkaz) return <Obadi>{otkaz}</Obadi>;
  if (!dni.length) return <Obadi>{neSeZaredi ? "Календарът не се зареди. Опитай пак след малко или се обади и ще намерим час." : "В момента няма свободни часове. Обади се и ще намерим час за клиента ти."}</Obadi>;

  // Изчезне ли избраният час (някой го е взел), изборът пада сам.
  const den = dni.some(([d]) => d === izbranDen) ? izbranDen : dni[0][0];
  const chas = izbranChas && chasove.includes(izbranChas) ? izbranChas : null;
  const chasoveVDenya = dni.find(([d]) => d === den)?.[1] ?? [];

  // Новият вече е записан, но часът му не мина: остава само да се избере друг.
  const klient = klientId ?? s?.klient?.id ?? "";
  const p = s?.poleta ?? {};

  return (
    <>
      <PredlozhiChasove chasove={chasove} vie={vie} setVie={setVie} />
      <form action={act} className="flex max-w-[640px] flex-col gap-5">
        <input type="hidden" name="klient" value={klient} />
        {s?.klient ? <input type="hidden" name="imeNaKlienta" value={s.klient.ime} /> : null}
        <input type="hidden" name="slot" value={chas ?? ""} />
        {belezhka ? <input type="hidden" name="belezhka" value={belezhka} /> : null}
        <div>
          <p id="sr-den" className="mb-2 text-[16px] font-bold">
            1. Избери ден
          </p>
          <div role="group" aria-labelledby="sr-den" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {dni.map(([d]) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === den}
                aria-label={dalagDen(d)}
                onClick={() => {
                  setDen(d);
                  setChas(null);
                }}
                className={`${CHIP} min-h-[60px] py-2 ${d === den ? VKL : IZKL}`}
              >
                <span className="block text-[13px] font-semibold uppercase">{sedmica(d)}</span>
                <span className="block text-[17px] leading-tight">
                  {d.slice(8, 10)}.{d.slice(5, 7)}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p id="sr-chas" className="mb-2 text-[16px] font-bold">
            2. Избери час за {dalagDen(den as string)}
          </p>
          <div role="group" aria-labelledby="sr-chas" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {chasoveVDenya.map((c) => (
              <button key={c} type="button" aria-pressed={c === chas} onClick={() => setChas(c)} className={`${CHIP} min-h-[48px] py-2 text-[16.5px] ${c === chas ? VKL : IZKL}`}>
                {c.slice(11, 16)}
              </button>
            ))}
          </div>
        </div>
        {klient ? null : (
          <>
            {/* key: смени ли се името или фирмата в скрипта, полето взима новото */}
            <Pole key={`ime:${ime}`} ime="ime" etiket="Име на човека" required defaultValue={p.ime || ime} maxLength={120} autoComplete="off" />
            <Pole ime="telefon" etiket="Телефонът му" required type="tel" inputMode="tel" defaultValue={p.telefon} placeholder="0888 123 456" autoComplete="off" />
            <Pole key={`firma:${firma}`} ime="firma" etiket="Фирма или с какво се занимава (по желание)" defaultValue={p.firma || firma} maxLength={120} autoComplete="off" />
          </>
        )}
        <Pole ime="imeil" etiket="Имейл на клиента (по желание)" type="email" maxLength={160} defaultValue={p.imeil} autoComplete="off" pomosht="На него пращаме поканата с линка за срещата. Без имейл му пращаш линка ти, съобщението е готово след записа." />
        <Otmetka ime="znae">Човекът знае за срещата и часът му е удобен.</Otmetka>
        <p aria-live="polite" className="text-[16px] font-semibold">
          {chas ? `Избра: ${denIChas(chas)}` : "Избери час, за да запишеш срещата."}
        </p>
        <Rezultat s={s} />
        <Izprati>Запиши срещата</Izprati>
      </form>
    </>
  );
}
