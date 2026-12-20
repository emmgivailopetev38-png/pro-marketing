/* Общите части на /otzivi/sreshti, /otzivi/sreshti/grupa/<група> и /otzivi/sreshti/<клип>.
   Стилът е този на /otzivi (v2). ⛔ Без имена, фирми, градове, телефони на клиенти:
   само етикетите и цитатите от otzivi-sreshti.json. */
import "../../v2/v2-design.css";
import Link from "next/link";
import type { Metadata } from "next";
import { DemoViewTracker } from "@/components/tracking/DemoViewTracker";
import { CHESTEN_RED, SRESHTI_V, VID_LABEL, kuka, patKlip, patKorica, patVideo, vreme, type SreshtiKlip } from "@/lib/site/otzivi-sreshti";
import { KlipVideo } from "./KlipVideo";

export const NOINDEX: Metadata["robots"] = { index: false, follow: false };

/** og:image за клип: обложката 540×960 (стабилен адрес, Viber я показва в картата). */
export function ogKorica(id: string) {
  return [{ url: patKorica(id), width: 540, height: 960 }];
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div data-v2 className="v2-scope" style={{ background: "var(--v2-void)", minHeight: "100vh" }}>
      <DemoViewTracker />
      <header className="v2-wrap flex items-center justify-between gap-4 pt-6">
        <Link href="/" className="text-[15px] font-bold tracking-tight" style={{ color: "var(--v2-ink)" }}>
          ProMarketing <span style={{ color: "var(--v2-faint)", fontWeight: 500 }}>· Ивайло Петев</span>
        </Link>
      </header>
      <main>{children}</main>
      <footer className="v2-wrap pb-10 pt-6">
        <p className="v2-mono border-t pt-6 text-[13px]" style={{ borderColor: "var(--v2-line)", color: "var(--v2-faint)" }}>
          🌐{" "}
          <a href="https://petevai.com" style={{ color: "var(--v2-muted)" }}>
            petevai.com
          </a>{" "}
          ·{" "}
          <Link href="/" style={{ color: "var(--v2-muted)" }}>
            promarketing.pw
          </Link>
        </p>
      </footer>
    </div>
  );
}

export function Glava({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="v2-section" style={{ paddingBlock: "clamp(24px, 5vw, 56px) clamp(8px, 2vw, 16px)" }}>
      <div className="v2-wrap">
        <p className="v2-eyebrow">📍 Реални кадри от срещи</p>
        <h1 className="v2-title mt-3" style={{ fontSize: "clamp(1.8rem, 5.5vw, 3.2rem)", lineHeight: 1.08 }}>
          {title}
        </h1>
        <p className="max-w-[60ch] text-[15px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
          {CHESTEN_RED} Натисни ▶ и го чуй със звука.
        </p>
        {children}
      </div>
    </section>
  );
}

/** Малката карта в мрежата: обложка → видео, вид и време, куката. */
export function KlipKarta({ k, eager = false }: { k: SreshtiKlip; eager?: boolean }) {
  return (
    <article id={k.id} className="flex min-w-0 flex-col gap-2" style={{ scrollMarginTop: 16 }}>
      <KlipVideo src={patVideo(k.id)} korica={patKorica(k.id)} opis={`${VID_LABEL[k.vid]}: ${k.etiket}`} eager={eager} />
      <p className="v2-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: "var(--v2-mint)" }}>
        {VID_LABEL[k.vid]} · {vreme(k.sek)}
      </p>
      <p className="text-[14px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>
        „{kuka(k)}“
      </p>
      <p className="text-[12px] leading-snug" style={{ color: "var(--v2-faint)" }}>
        {k.etiket} ·{" "}
        <Link href={patKlip(k.id)} style={{ color: "var(--v2-muted)" }} className="underline-offset-2 hover:underline">
          само този
        </Link>
      </p>
    </article>
  );
}

export function Mreja({ klipove, eagerPurvi = 0 }: { klipove: SreshtiKlip[]; eagerPurvi?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
      {klipove.map((k, i) => (
        <KlipKarta key={k.id} k={k} eager={i < eagerPurvi} />
      ))}
    </div>
  );
}

export function Zapishi() {
  return (
    <section className="v2-section" style={{ paddingBlock: "clamp(24px, 4vw, 48px)" }}>
      <div className="v2-wrap flex flex-col items-start gap-3">
        <Link href={`/booking?v=${SRESHTI_V}`} className="v2-btn v2-btn-primary is-lg">
          Избери си час · 60 минути <span className="v2-arrow">→</span>
        </Link>
        <p className="max-w-[56ch] text-[14px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
          Безплатен разговор за процесите във фирмата ти и какво от тях може да поеме AI.
        </p>
      </div>
    </section>
  );
}
