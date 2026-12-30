"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { AKO_KAZHE, DALZHINI, PRAZNI, STAPKI, belezhkaZaKonsultanta, oshteOtNego, predlozhiDva, sglobi, vChastta, type ChastOtDenya, type Dve, type Otgovori, type PoleSkript, type Saobshtenie, type ZaTeksta } from "@/lib/afiliat/skript-chat";
import { POLE } from "./poleta";
import { TiVie } from "./PredlozhiChasove";
import { SpodeliTekst } from "./Spodeli";
import { ZapishiSreshta } from "./ZapishiSreshta";

/* „💬 Скрипт за чат“: партньорът пита по реда, вписва отговорите и на същата страница записва час.
   Текстовете и правилата са в lib/afiliat/skript-chat.ts. */

const LINK = "font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4";
const TIH = "text-[15px] leading-relaxed text-[var(--v2-muted)]";

/** Отговорите стоят само в този раздел на браузъра. На сървъра отиват чак при записа, като бележка. */
interface Zapomneno {
  otgovori: Otgovori;
  vie: boolean;
  chas: string | null;
}
const NACHALO: Zapomneno = { otgovori: PRAZNI, vie: true, chas: null };
const slushateli = new Set<() => void>();
/** Когато браузърът не дава sessionStorage: пази се само докато страницата е отворена. */
const pamet = new Map<string, string>();

function chetiSurovo(kluch: string): string {
  try {
    return sessionStorage.getItem(kluch) ?? pamet.get(kluch) ?? "";
  } catch {
    return pamet.get(kluch) ?? "";
  }
}
function zapazi(kluch: string, v: Zapomneno) {
  const surovo = JSON.stringify(v);
  pamet.set(kluch, surovo);
  try {
    sessionStorage.setItem(kluch, surovo);
  } catch {
    // остава в паметта на страницата
  }
  slushateli.forEach((f) => f());
}
function razcheti(surovo: string): Zapomneno {
  try {
    const x = JSON.parse(surovo) as Partial<Zapomneno>;
    return { ...NACHALO, ...x, otgovori: { ...PRAZNI, ...x.otgovori } };
  } catch {
    return NACHALO;
  }
}
const slushai = (f: () => void) => {
  slushateli.add(f);
  return () => void slushateli.delete(f);
};

function useZapomneno(profil: string): [Zapomneno, (promyana: Partial<Zapomneno>) => void] {
  const kluch = `pm-skript-chat:${profil}`;
  const surovo = useSyncExternalStore(slushai, () => chetiSurovo(kluch), () => "");
  const v = useMemo(() => razcheti(surovo), [surovo]);
  const smeni = useCallback((p: Partial<Zapomneno>) => zapazi(kluch, { ...razcheti(chetiSurovo(kluch)), ...p }), [kluch]);
  return [v, smeni];
}

const Kutiya = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`v2-card min-w-0 max-w-[720px] p-5 ${className}`} style={{ transform: "none" }}>
    {children}
  </div>
);

function Tekst({ ime, tekst, gotovo = true }: { ime: string; tekst: string; gotovo?: boolean }) {
  return (
    <div className="mt-5 border-t border-[var(--v2-line)] pt-4">
      <p className="mb-2 text-[15px] font-bold">{ime}</p>
      <p className="whitespace-pre-line break-words rounded-xl border border-[var(--v2-line)] bg-white p-4 text-[15.5px] leading-relaxed">{tekst}</p>
      {gotovo ? <SpodeliTekst tekst={tekst} /> : <p className={`mt-2 ${TIH}`}>Попълни липсващото в скобите и съобщението е готово за пращане.</p>}
    </div>
  );
}

const Saobshteniya = ({ spisak, v }: { spisak: Saobshtenie[]; v: ZaTeksta }) => (
  <>
    {spisak.map((s) => (
      <Tekst key={s.id} ime={s.ime} {...sglobi(s, v)} />
    ))}
  </>
);

/** Влизат насред съобщение, затова се пишат към човека. */
const V_IZRECHENIE: Partial<Record<PoleSkript["kluch"], Dve>> = {
  problem: { vie: "Пиши го така, че да продължава „В момента…“ и да е към него: „през Вас“, когато е казал „през мен“.", ti: "Пиши го така, че да продължава „В момента…“ и да е към него: „през теб“, когато е казал „през мен“." },
  cel: { vie: "Пиши го така, че да продължава „Искате…“.", ti: "Пиши го така, че да продължава „Искаш…“." },
};

function Otgovor({ p, vie, stoynost, smeni }: { p: PoleSkript; vie: boolean; stoynost: string; smeni: (v: string) => void }) {
  const obr = vie ? "vie" : "ti";
  const pomosht = V_IZRECHENIE[p.kluch]?.[obr];
  return (
    <div className="mt-5 rounded-xl border-2 border-dashed border-[var(--v2-cyan-2)] p-4">
      <label className="block">
        <span className="mb-1.5 block text-[15px] font-bold">✍️ {p.etiket}</span>
        <input className={POLE} value={stoynost} maxLength={DALZHINI[p.kluch]} placeholder={p.primer[obr]} autoComplete="off" onChange={(e) => smeni(e.target.value)} />
      </label>
      {pomosht ? <p className="mt-1.5 text-[14px] leading-snug text-[var(--v2-muted)]">{pomosht}</p> : null}
      {pomosht && oshteOtNego(stoynost) ? (
        <p role="status" className="mt-1.5 text-[14px] font-semibold leading-snug" style={{ color: "var(--pm-red)" }}>
          Още звучи от негово име. Обърни го към него, преди да пратиш съобщението.
        </p>
      ) : null}
    </div>
  );
}

const CHASTI: [ChastOtDenya | null, string][] = [
  [null, "без значение"],
  ["sutrin", "сутрин"],
  ["sledobed", "следобед"],
];

/** Двата конкретни часа от живия календар. Каже ли човекът „сутрин“, партньорът го избира тук. */
function DvaChasa({ chasove, vie, dveChasti }: { chasove: string[]; vie: boolean; dveChasti: boolean }) {
  const [izbor, setIzbor] = useState<ChastOtDenya | null>(null);
  const tekst = predlozhiDva(chasove, vie, dveChasti ? izbor : null);
  if (!tekst) return <p className={`mt-5 ${TIH}`}>В момента няма свободни часове за показване. Виж какво пише в стъпка 7.</p>;
  return (
    <>
      {dveChasti ? (
        <div role="group" aria-label="Кога му е удобно" className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--v2-line)] pt-4">
          <span className="text-[15px] font-bold">Той каза:</span>
          {CHASTI.map(([c, ime]) => (
            <button
              key={ime}
              type="button"
              aria-pressed={c === izbor}
              onClick={() => setIzbor(c)}
              className={`min-h-[44px] rounded-xl border px-4 text-[15px] font-bold ${c === izbor ? "border-[var(--v2-cyan-2)] bg-[var(--v2-cyan-2)] text-white" : "border-[var(--v2-line)] bg-white text-[var(--v2-ink)]"}`}
            >
              {ime}
            </button>
          ))}
        </div>
      ) : null}
      <Tekst ime="Двата часа" tekst={tekst} />
    </>
  );
}

export interface SkriptChatProps {
  /** id на профила: отговорите на един партньор не излизат при друг на същия компютър */
  profil: string;
  az: string;
  /** личният линк с презентацията, цял адрес */
  prezentacia: string | null;
  chasove: string[];
  neSeZaredi?: boolean;
  otkaz?: string | null;
}

export function SkriptChat({ profil, az, prezentacia, chasove, neSeZaredi, otkaz }: SkriptChatProps) {
  const [{ otgovori, vie, chas }, smeni] = useZapomneno(profil);
  const [nomer, setNomer] = useState(0);
  const setVie = (x: boolean) => smeni({ vie: x });
  const vpishi = (k: keyof Otgovori, t: string) => smeni({ otgovori: { ...otgovori, [k]: t } });
  const onZapisan = useCallback((slot: string) => smeni({ chas: slot }), [smeni]);

  const v: ZaTeksta = { vie, otgovori, az, link: prezentacia, chas };
  const belezhka = belezhkaZaKonsultanta(otgovori);
  const dveChasti = chasove.some((c) => vChastta(c, "sutrin")) && chasove.some((c) => vChastta(c, "sledobed"));

  function novChovek() {
    smeni({ otgovori: PRAZNI, chas: null });
    // Формата започва отначало, иначе остава екранът със записания час.
    setNomer((n) => n + 1);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="flex flex-col gap-6">
      <Kutiya>
        <label className="block">
          <span className="mb-1.5 block text-[15px] font-bold">Името на човека</span>
          <input className={POLE} value={otgovori.ime} maxLength={DALZHINI.ime} placeholder="Петър Димитров" autoComplete="off" onChange={(e) => vpishi("ime", e.target.value)} />
        </label>
        <TiVie vie={vie} setVie={setVie} />
        <p className={`mt-3 ${TIH}`}>Всички съобщения отдолу се пренаписват сами. Каквото впишеш, стои само в този прозорец, докато не запишеш часа.</p>
        <p className={`mt-3 ${TIH}`}>
          Скриптът е за собственици на фирми. За човек без фирма са{" "}
          <Link href="/afiliat/materiali#obuchenie" className={LINK}>
            съобщенията за AI обучението
          </Link>
          .
        </p>
      </Kutiya>

      {STAPKI.map((st, i) => (
        <section key={st.id} id={`stapka-${i + 1}`} aria-labelledby={`zagl-${st.id}`} className="scroll-mt-28">
          <Kutiya>
            <h2 id={`zagl-${st.id}`} className="text-[20px] font-extrabold leading-snug">
              {i + 1}. {st.zaglavie}
            </h2>
            <p className={`mt-1.5 ${TIH}`}>{st.ukazanie}</p>
            {/* Полето на целта е преди обобщението, защото то се сглобява от него. */}
            {st.id === "cel" ? (
              <>
                <Saobshteniya spisak={st.saobshtenia.slice(0, 1)} v={v} />
                <Otgovor p={st.poleta[0]} vie={vie} stoynost={otgovori.cel} smeni={(t) => vpishi("cel", t)} />
                <Saobshteniya spisak={st.saobshtenia.slice(1)} v={v} />
              </>
            ) : (
              <>
                {/* Без часове в едната половина на деня въпросът би предложил нещо, което го няма. */}
                <Saobshteniya spisak={st.saobshtenia.filter((s) => s.id !== "koga" || dveChasti)} v={v} />
                {st.id === "chas" ? <DvaChasa key={nomer} chasove={chasove} vie={vie} dveChasti={dveChasti} /> : null}
                {st.sluchai ? (
                  <details className="mt-5 border-t border-[var(--v2-line)] pt-1">
                    <summary className="cursor-pointer py-3 text-[15px] font-bold">{st.sluchai.zaglavie}</summary>
                    <Saobshteniya spisak={st.sluchai.saobshtenia} v={v} />
                  </details>
                ) : null}
                {st.poleta.map((p) => (
                  <Otgovor key={p.kluch} p={p} vie={vie} stoynost={otgovori[p.kluch]} smeni={(t) => vpishi(p.kluch, t)} />
                ))}
              </>
            )}
            {st.id === "zapis" ? (
              <div className="mt-5 border-t border-[var(--v2-line)] pt-4">
                <p className="text-[15px] font-bold">📝 Бележка за консултанта</p>
                <p className={`break-words ${TIH}`}>{belezhka || "Още е празна. Впиши отговорите му в полетата по-горе и консултантът ще знае с кого говори."}</p>
              </div>
            ) : null}
          </Kutiya>
          {st.id === "zapis" ? (
            <div className="mt-6">
              <ZapishiSreshta
                key={nomer}
                klientId={null}
                ime={otgovori.ime.trim()}
                firma={otgovori.deynost.trim()}
                belezhka={belezhka}
                chasove={chasove}
                neSeZaredi={neSeZaredi}
                otkaz={otkaz}
                obrashtenie={{ vie, setVie }}
                onZapisan={onZapisan}
              />
            </div>
          ) : null}
        </section>
      ))}

      <section aria-labelledby="ako-kazhe">
        <Kutiya>
          <h2 id="ako-kazhe" className="text-[20px] font-extrabold leading-snug">
            Ако каже…
          </h2>
          {AKO_KAZHE.map(({ ukazanie, ...s }) => (
            <details key={s.id} className="mt-3 border-t border-[var(--v2-line)] pt-1">
              <summary className="cursor-pointer py-3 text-[16px] font-bold">{s.ime}</summary>
              <p className={TIH}>{ukazanie}</p>
              <Tekst ime="Отговори му" {...sglobi(s, v)} />
            </details>
          ))}
        </Kutiya>
      </section>

      <button type="button" onClick={novChovek} className="v2-btn is-lg self-start">
        🔄 Започни с нов човек
      </button>
    </div>
  );
}
