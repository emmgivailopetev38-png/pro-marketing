/* Общите части на /otzivi/sreshti, /otzivi/sreshti/grupa/<група> и /otzivi/sreshti/<клип>.
   Стилът е този на /otzivi (v2). ⛔ Без имена, фирми, градове, телефони на клиенти:
   само етикетите и цитатите от otzivi-sreshti.json. */
import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import "../../v2/v2-design.css";
import { PRIZIV } from "@/lib/site/priziv";
import Link from "next/link";
import type { Metadata } from "next";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { DemoViewTracker } from "@/components/tracking/DemoViewTracker";
import { CHESTEN_RED, SRESHTI_V, VID_LABEL, kuka, patKlip, patKorica, patLeko, patVideo, vreme, type SreshtiKlip } from "@/lib/site/otzivi-sreshti";
import { KlipVideo } from "./KlipVideo";

export const NOINDEX: Metadata["robots"] = { index: false, follow: false };

/** og:image за клип: обложката 540×960 (стабилен адрес, Viber я показва в картата). */
export function ogKorica(id: string) {
  return [{ url: patKorica(id), width: 540, height: 960 }];
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <DemoViewTracker />
      <NavbarV2 light />
      <main data-v2>{children}</main>
      <FooterV2 light />
    </div>
  );
}

export function Glava({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="v2-section pm-meko pb-geroy">
      <div className="v2-wrap">
        <Glava3D vid="sreshta" className="is-geroy is-samo-pk">
          <p className="v2-eyebrow">📍 Реални кадри от срещи</p>
          <h1 className="pm-hero-h1">
            {title.replaceAll(" · ", "\u00a0· ")}
          </h1>
          <p className="pm-hero-sub">
            {CHESTEN_RED} Натисни ▶ и го чуй със звука.
          </p>
          {children}
        </Glava3D>
      </div>
    </section>
  );
}

/** leko: има ли лек файл за телефон (от nalichniKlipove). */
type Klip = SreshtiKlip & { leko?: boolean };

/** Малката карта в мрежата: обложка → видео, вид и време, куката. */
export function KlipKarta({ k, eager = false, bezKotva = false }: { k: Klip; eager?: boolean; bezKotva?: boolean }) {
  return (
    <article id={bezKotva ? undefined : k.id} className="pb-klip" style={{ scrollMarginTop: 100 }}>
      <KlipVideo src={patVideo(k.id)} srcLeko={k.leko ? patLeko(k.id) : undefined} korica={patKorica(k.id)} opis={`${VID_LABEL[k.vid]}: ${k.etiket}`} eager={eager} />
      <div className="pb-klip-tekst">
        <p className="text-[13.5px] font-semibold leading-snug" style={{ color: "var(--v2-mint)" }}>
          {VID_LABEL[k.vid]}{"\u00a0· "}{vreme(k.sek)}
        </p>
        <p className="pb-citat">„{kuka(k).replaceAll("предизвикателствата", "предизвикател\u00adствата")}“</p>
        <p className="text-[14px] leading-snug" style={{ color: "var(--v2-faint)" }}>
          {k.etiket} ·{" "}
          <Link href={patKlip(k.id)} style={{ color: "var(--v2-cyan)" }} className="inline-block py-1.5 font-semibold underline underline-offset-4">
            само този
          </Link>
        </p>
      </div>
    </article>
  );
}

/** bezKotva: клиповете се повтарят по-долу на страницата, там е котвата (id). */
export function Mreja({ klipove, eagerPurvi = 0, bezKotva = false }: { klipove: Klip[]; eagerPurvi?: number; bezKotva?: boolean }) {
  return (
    <div className={`pb-klipove ${klipove.length % 5 === 0 ? "e-5" : ""}`}>
      {klipove.map((k, i) => (
        <KlipKarta key={k.id} k={k} eager={i < eagerPurvi} bezKotva={bezKotva} />
      ))}
    </div>
  );
}

/** Бутонът към записа на час (същият адрес като в Zapishi). */
export function ButonZapishi({ tekst }: { tekst: string }) {
  return (
    <Link href={`/booking?v=${SRESHTI_V}`} className="v2-btn v2-btn-primary is-lg max-sm:whitespace-nowrap max-sm:!px-3 max-[389px]:!text-[14px]">
      {tekst} <span className="v2-arrow max-sm:hidden">→</span>
    </Link>
  );
}

export function Zapishi() {
  return (
    <section className="v2-section">
      <div className="v2-wrap">
        <div className="pm-tamno pb-panel">
          <p className="v2-sub">{PRIZIV.obeshtanie}. Минаваме през процесите ти и казваме какво от тях може да поеме AI.</p>
          <ButonZapishi tekst={PRIZIV.buton} />
        </div>
      </div>
    </section>
  );
}
