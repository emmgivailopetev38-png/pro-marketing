import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { IVAILO_KONTAKT } from "@/lib/site/kontakt";
import { Meniu } from "./Meniu";

/** Обвивката на всички екрани: горното меню на сайта, разделите на профила и долният колонтитул. */
export function Rama({ vlyazal, children }: { vlyazal: boolean; children: React.ReactNode }) {
  return (
    <div data-v2 className="v2-scope" style={{ background: "var(--v2-void)", minHeight: "100vh" }}>
      <NavbarV2 tel={IVAILO_KONTAKT} />
      <main data-v2 style={{ paddingTop: 90, paddingBottom: 60 }}>
        <div className="v2-wrap" style={{ color: "var(--v2-ink)", fontFamily: "var(--v2-font-display)" }}>
          {vlyazal ? <Meniu /> : null}
          {children}
        </div>
      </main>
      <FooterV2 />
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
