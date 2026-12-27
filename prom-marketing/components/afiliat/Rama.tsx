import { PM_KLAS } from "@/app/v2/pm";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { GOST_PROFIL } from "@/lib/afiliat/pomoshtnik/tipove";
import { IVAILO_KONTAKT } from "@/lib/site/kontakt";
import { Meniu } from "./Meniu";
import { Pomoshtnik } from "./pomoshtnik/Pomoshtnik";

/** `profil`: id на влезлия или GOST_PROFIL.
    Обвивката на всички екрани: горното меню на сайта, разделите на профила, долният колонтитул и помощникът. */
export function Rama({ profil, noviOtgovori, children }: { profil: string; noviOtgovori?: string[]; children: React.ReactNode }) {
  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light tel={IVAILO_KONTAKT} />
      <main data-v2 style={{ paddingTop: 90, paddingBottom: 60 }}>
        <div className="v2-wrap text-[var(--v2-ink)]">
          {profil !== GOST_PROFIL ? <Meniu /> : null}
          {children}
        </div>
      </main>
      <FooterV2 light />
      <Pomoshtnik profil={profil} novi={noviOtgovori} />
    </div>
  );
}

export function Glava({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="mb-6 mt-8">
      <h1 className="text-[clamp(1.6rem,5vw,2.4rem)] font-extrabold leading-tight">{title}</h1>
      {sub ? <p className="mt-2 max-w-[62ch] text-[15.5px] leading-relaxed text-[var(--v2-muted)]">{sub}</p> : null}
    </header>
  );
}

export function Karta({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`v2-card min-w-0 p-5 ${className}`} style={{ transform: "none" }}>
      {children}
    </div>
  );
}

export function Podzaglavie({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2 id={id} className="mb-3 mt-10 scroll-mt-28 text-[20px] font-bold leading-snug">
      {children}
    </h2>
  );
}
