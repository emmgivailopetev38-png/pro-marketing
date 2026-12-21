"use client";
import { useMemo, useState } from "react";
import { aiNovi, eAiNova } from "@/lib/partnyor/ai-firmi";
import { broiachi, pyrvoIme, zaDnes, type Broiachi } from "@/lib/partnyor/rules";
import type { PartnerPortalData } from "@/lib/partnyor/types";
import { Ceni } from "./Ceni";
import { Chat } from "./Chat";
import { FirmaKarta } from "./FirmaKarta";
import { KakZapochvam, KakvoProdavame, ZaSistemite } from "./Narachnik";
import { Firmi } from "./Firmi";
import { Dogovor, Preporachai } from "./Oshte";
import { Otgovori } from "./Otgovori";
import { Videa } from "./Videa";
import { useApi } from "./ui";

/**
 * Порталът на партньора — живата част. Всичко минава през /api/partnyor/<token>.
 * Разделите са табове отгоре (лепнат ред, скрол с палец).
 */

type Tab = "nachalo" | "start" | "firmi" | "katalog" | "videa" | "otgovori" | "sistemi" | "ceni" | "dogovor" | "preporachai" | "ivailo";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "nachalo", label: "🏠 Начало" },
  { id: "start", label: "📘 Как започвам" },
  { id: "firmi", label: "🏢 Моите фирми" },
  { id: "katalog", label: "🧩 Какво продаваме" },
  { id: "videa", label: "🎬 Видео отзиви" },
  { id: "otgovori", label: "⚡ Бързи отговори" },
  { id: "sistemi", label: "💻 За системите" },
  { id: "ceni", label: "💶 Цени и %" },
  { id: "dogovor", label: "📄 Договор" },
  { id: "preporachai", label: "🤝 Препоръчай ни" },
  { id: "ivailo", label: "✉️ Ивайло" },
];

function Chisla({ b, title }: { b: Broiachi; title: string }) {
  return (
    <>
      <p className="pt-muted" style={{ margin: "0 0 6px" }}>{title}</p>
      <div className="pt-nums">
        <div className="pt-num">
          <b>{b.obazhdania}</b>
          <small>📞 обаждания</small>
        </div>
        <div className="pt-num">
          <b>{b.interes}</b>
          <small>👍 с интерес</small>
        </div>
        <div className="pt-num">
          <b>{b.sreshti}</b>
          <small>📅 поискани срещи</small>
        </div>
        <div className="pt-num">
          <b>{b.gledania}</b>
          <small>👀 гледания</small>
        </div>
      </div>
    </>
  );
}

export function PartnyorApp({ token, data }: { token: string; data: PartnerPortalData }) {
  const api = useApi(token);
  const [tab, setTab] = useState<Tab>("nachalo");
  const { partner, leads, activities, showcases, messages, demo } = data;
  const b = useMemo(() => broiachi(activities), [activities]);
  const dnes = useMemo(() => zaDnes(leads), [leads]);
  // В падащите списъци (видеа, договор): пипнатите фирми + само най-новата AI партида, не 400 реда.
  const zaIzbor = useMemo(() => [...leads.filter((l) => !eAiNova(l)), ...(aiNovi(leads)[0]?.firmi ?? [])], [leads]);
  const neprocheteni = messages.filter((m) => m.from_owner && !m.read_at).length;
  const ime = pyrvoIme(partner.full_name);

  function go(t: Tab) {
    setTab(t);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="pt-wrap">
      <header className="pt-head">
        <p className="pt-brand">Pro Marketing · партньор</p>
        <h1 className="pt-h1">Здравей, {ime} 👋</h1>
        <p className="pt-lead">Тук са твоите фирми, наръчникът, всичко, което продаваме, видеата, цените и връзката с Ивайло.</p>
      </header>

      <nav className="pt-tabs" aria-label="Раздели">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={`pt-tab ${tab === t.id ? "on" : ""}`} onClick={() => go(t.id)}>
            {t.label}
            {t.id === "ivailo" && neprocheteni > 0 && <span className="dot">{neprocheteni}</span>}
          </button>
        ))}
      </nav>

      {tab === "nachalo" && (
        <>
          <button type="button" className="pt-b go full" style={{ marginTop: 12 }} onClick={() => go("start")}>
            📘 Започни оттук: как започвам, стъпка по стъпка
          </button>
          <section className="pt-card">
            <h2>Твоите числа</h2>
            <Chisla b={b.dnes} title="Днес" />
            <div style={{ height: 12 }} />
            <Chisla b={b.sedmica} title="Тази седмица" />
          </section>
          <section className="pt-card">
            <h2>📌 Днес да се чуеш с</h2>
            {dnes.length === 0 ? (
              <p className="pt-muted" style={{ margin: 0 }}>
                Никой не чака обаждане днес. Добави фирма или избери дата „следващ контакт“ на някоя от твоите.
              </p>
            ) : (
              dnes.map((l) => (
                <FirmaKarta key={l.id} lead={l} acts={activities.filter((a) => a.lead_id === l.id)} demo={demo.filter((d) => d.lead_id === l.id)} api={api} token={token} slug={partner.slug} hot />
              ))
            )}
          </section>
          <div className="pt-grid2" style={{ marginTop: 12 }}>
            <button type="button" className="pt-b go" onClick={() => go("firmi")}>
              ➕ Добави фирма
            </button>
            <button type="button" className="pt-b" onClick={() => go("videa")}>
              🎬 Линк с видеа
            </button>
          </div>
          {neprocheteni > 0 && (
            <button type="button" className="pt-b ok full" style={{ marginTop: 8 }} onClick={() => go("ivailo")}>
              ✉️ Ивайло ти писа ({neprocheteni})
            </button>
          )}
        </>
      )}
      {tab === "start" && <KakZapochvam />}
      {tab === "katalog" && <KakvoProdavame slug={partner.slug} />}
      {tab === "sistemi" && <ZaSistemite />}
      {tab === "firmi" && <Firmi leads={leads} acts={activities} demo={demo} api={api} token={token} slug={partner.slug} />}
      {tab === "videa" && <Videa slug={partner.slug} leads={zaIzbor} showcases={showcases} api={api} />}
      {tab === "otgovori" && <Otgovori />}
      {tab === "ceni" && <Ceni />}
      {tab === "dogovor" && <Dogovor token={token} leads={zaIzbor} />}
      {tab === "preporachai" && <Preporachai partner={partner} />}
      {tab === "ivailo" && <Chat messages={messages} api={api} />}

      <p className="pt-foot">Pro Marketing · само за теб и Ивайло</p>
    </div>
  );
}
