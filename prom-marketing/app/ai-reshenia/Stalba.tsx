/* „③ Системи на нива“ като стълба (24.12.2026): всяко ниво стои едно стъпало
   по-високо от предишното. Текстовете са същите, цени тук няма. */
import type { CSSProperties } from "react";
import { Bot, Megaphone, Rocket, Wrench } from "lucide-react";
import { OrderDialog } from "@/components/store/OrderDialog";
import { SectionReveal } from "@/components/effects/SectionReveal";
import "@/app/v2/drugi.css";

const NIVA = [
  {
    icon: Bot,
    lvl: "Ниво 1",
    name: "CRM Основата",
    desc: "CRM ядро, контакти, AI лийд капта от сайта и Meta. Достъпът, с който всичко започва.",
    stapalo: "1",
    ton: "#a6d6ac",
    tonTekst: "var(--pm-dark)",
  },
  {
    icon: Rocket,
    lvl: "Ниво 2",
    name: "CRM + AI Автопилот",
    desc: "AI агенти за чат и имейл, автоматичен follow-up, оферти, напомняния — продажбите тръгват сами.",
    stapalo: "2",
    ton: "#5fa877",
    tonTekst: "var(--pm-dark)",
  },
  {
    icon: Megaphone,
    lvl: "Ниво 3",
    name: "CRM + Реклами и Мащаб",
    desc: "Управление на реклами, аналитика, AI отчети и оптимизация — пълният команден център.",
    stapalo: "3",
    ton: "var(--pm-g)",
    tonTekst: "#fff",
  },
  {
    icon: Wrench,
    lvl: "Всичко",
    name: "Уебсайт + CRM + Реклами + Цялата автоматизация",
    desc: "Трите нива заедно + уебсайтът — от първата реклама до автоматичната продажба.",
    stapalo: "1+2+3",
    ton: "var(--pm-dark)",
    tonTekst: "#fff",
    glavna: true,
  },
];

export function Stalba() {
  return (
    <SectionReveal>
      <ol className="dr-stalba">
        {NIVA.map((l, i) => (
          <li key={l.name} style={{ "--i": i, "--ton": l.ton, "--ton-tekst": l.tonTekst } as CSSProperties}>
            <div className={`v2-card vc-karta ${l.glavna ? "is-glavna !border-2 !border-[var(--pm-g)]" : ""}`}>
              <span className="vc-ikona"><l.icon aria-hidden /></span>
              <p className="vc-etiket !mt-0 flex flex-wrap items-center justify-between gap-2">
                {l.lvl}
                {l.glavna && (
                  <span className="rounded-lg bg-[var(--pm-mark)] px-2.5 py-1 text-[13px] text-[var(--pm-g-d)]">Най-изгодно</span>
                )}
              </p>
              <h3>{l.name}</h3>
              <p>{l.desc}</p>
              <div className="mt-auto pt-5">
                <OrderDialog service={`${l.lvl} · ${l.name}`} buttonLabel="Поръчай нивото" className="pm-btn-sec cursor-pointer max-[559px]:w-full" />
              </div>
            </div>
            <div className="dr-stapalo" aria-hidden>
              {l.stapalo}
            </div>
          </li>
        ))}
      </ol>
    </SectionReveal>
  );
}
