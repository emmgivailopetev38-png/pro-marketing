"use client";
/* =====================================================================
   AuditLanding — /automation-audit: лендинг „Безплатен AI одит”.
   Целта е ЕДНО нещо: телефонът. Формата е минимална (име + телефон,
   имейл по желание) и праща към /api/leads/submit (телефонът е
   единственото задължително поле там). Това е и лендингът на
   лийд кампаниите „само телефони”.
   ===================================================================== */
import { useState } from "react";
import { Check, PhoneCall, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { SectionReveal } from "@/components/effects/SectionReveal";
import { track } from "@/lib/analytics/track";
import { ga4Event, gadsConversion } from "@/lib/google/gtag-client";
import { track as pixelTrack } from "@/lib/meta/pixel-client";
import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";

function PhoneForm({ location }: { location: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    track("audit_lead_submitted", { location });
    try {
      const res = await fetch("/api/leads/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: name,
          phone,
          message: `Заявка за безплатен AI одит (от /automation-audit, секция: ${location})`,
        }),
      });
      if (!res.ok) throw new Error("bad");
      pixelTrack("Lead", { params: { content_name: "automation_audit" } });
      gadsConversion("lead");
      ga4Event("generate_lead", { form: "AuditLanding" });
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="py-4 text-center" role="status">
        <p className="text-4xl">📞</p>
        <h3 className="mt-3 text-[24px] font-extrabold text-[var(--v2-ink)]">Прието! Ще ти позвъним днес.</h3>
        <p className="mx-auto mt-3 max-w-sm text-[17px] leading-relaxed text-[var(--v2-muted)]">
          Одитът е 60 минути, по телефона или в Zoom — както ти е удобно. Междувременно:
        </p>
        <div className="vc-dolu !pt-6">
          <a href="/demo" className="pm-btn">
            Виж живото демо →
          </a>
          <a href="/booking" className="pm-btn-sec">
            Или запази точен час
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-3.5">
      <input className="w-full" placeholder="Твоето име" aria-label="Твоето име" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      <input
        className="w-full"
        placeholder="Телефон — звъним ние, днес"
        aria-label="Телефон"
        type="tel"
        required
        minLength={6}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        autoComplete="tel"
      />
      <button type="submit" disabled={state === "sending"} className="pm-btn w-full disabled:opacity-60">
        <PhoneCall className="h-5 w-5" aria-hidden />
        {state === "sending" ? "Изпращаме…" : "Искам безплатния одит"}
      </button>
      {state === "error" && <p role="alert" className="text-[16px] font-semibold text-[var(--v2-err)]">Нещо се обърка — опитай пак или звънни на {SAIT_TEL_DISPLAY}.</p>}
      <p className="flex items-start justify-center gap-2 text-[15px] leading-snug text-[var(--v2-muted)]">
        <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-[var(--v2-cyan)]" aria-hidden /> Без спам, без насрочени продажби — само одитът.
      </p>
    </form>
  );
}

const PAINS = [
  { who: "E-commerce магазини", what: "изоставени колички, бавни отговори, ръчни поръчки" },
  { who: "B2B и услуги", what: "оферти без follow-up, запитвания в 5 канала, Excel хаос" },
  { who: "Лични брандове", what: "съобщения без отговор, продажби на ръка, съдържание на парче" },
];

export function AuditLanding({ scenaNamirame, scenaKrai, sadarzhanie }: { scenaNamirame?: ReactNode; scenaKrai?: ReactNode; sadarzhanie?: ReactNode }) {
  return (
    <main data-v2>
      {/* HERO — формата е веднага видима */}
      <section className="v2-section vc-geroy vc-meko">
        <div className="v2-wrap grid items-center gap-9 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
          <div className="min-w-0">
            <span className="v2-eyebrow">60 минути · безплатно · без ангажимент</span>
            <h1 className="pm-hero-h1">
              Безплатен AI одит:{" "}
              <br />
              кои процеси ти <span className="v2-grad">губят пари?</span>
            </h1>
            <p className="pm-hero-sub">
              Не продаваме софтуер на сляпо. Първо намираме процесите, които ти ядат време и
              клиенти — и ти казваме кои се автоматизират първи и какво ще ти върнат.
            </p>
            <ul className="vc-spisak !mt-7">
              {[
                "Звъним ти още днес — 60 минути по телефона или в Zoom",
                "Излизаш с конкретен план: какво, в какъв ред, какво връща",
                "Без ангажимент — планът е твой, каквото и да решиш",
              ].map((t) => (
                <li key={t}>
                  <Check aria-hidden />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div id="kontakti" className="scroll-mt-28 rounded-[16px] p-[clamp(22px,2.4vw,36px)]">
            <p className="vc-etiket">Остави телефон — ние звъним</p>
            <h2 className="v2-title-plain !mb-6 !mt-0 !text-[clamp(24px,1.4vw+16px,32px)]">
              Одитът е безплатен. Загубеното време не е.
            </h2>
            <PhoneForm location="hero" />
          </div>
        </div>
      </section>

      {/* За кого */}
      <section className="v2-section">
        <div className="v2-wrap">
          <div className="s3-glava">
            <div className="s3-glava-tekst">
              <SectionReveal className="v2-head">
                <h2 className="v2-title-plain">
                  Какво откриваме <span className="v2-grad">най-често</span>
                </h2>
              </SectionReveal>
            </div>
            {scenaNamirame}
          </div>
          <div className="vc-r3">
            {PAINS.map((p, i) => (
              <SectionReveal key={p.who} delay={i * 80}>
                <div className="v2-card vc-karta">
                  <h3>{p.who}</h3>
                  <p>{p.what}</p>
                </div>
              </SectionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 24.12.2026: какво гледаме, как протича, за кого е (app/automation-audit) */}
      {sadarzhanie}

      {/* Финална форма */}
      <section className="v2-section vc-meko">
        <div className="v2-wrap">
          <SectionReveal>
            <div className="v2-card grid items-center gap-6 p-[clamp(20px,3vw,44px)] lg:grid-cols-2 lg:gap-12">
              <div className="min-w-0">
                <h2 className="v2-title-plain !mb-6 !mt-0">
                  Остави си телефона — <span className="v2-grad">звъним днес</span>
                </h2>
                <PhoneForm location="final" />
              </div>
              {/* 22.12.2026 — оставяш телефон, ние звъним */}
              {scenaKrai}
            </div>
          </SectionReveal>
          <p className="vc-malki mt-7 text-center">
            ProMarketing · promarketing.pw · <a href="/privacy">Поверителност</a>
          </p>
        </div>
      </section>
    </main>
  );
}
