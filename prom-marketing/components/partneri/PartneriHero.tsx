"use client";
import { Download } from "lucide-react";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { openIvailoCalendar } from "@/lib/cal/embed";

export function PartneriHero() {
  return (
    <section className="v2-section vc-geroy vc-meko">
      <div className="v2-wrap vc-dva">
        <div>
          <span className="v2-eyebrow">01 · Партньорска програма</span>

          <h1 className="pm-hero-h1">
            Ние сме твоят <span className="v2-grad">execution екип</span>
            <br />
            за AI автоматизация.
          </h1>

          <p className="pm-hero-sub">
            За маркетинг агенции, които обслужват <strong className="text-[var(--pm-ink)]">хотели</strong> и{" "}
            <strong className="text-[var(--pm-ink)]">имотни агенции</strong>. Ти продаваш AI автоматизацията на
            твоите клиенти — ние я изграждаме под твоя бранд или явно като ProMarketing. Срок: 30–60 дни.
          </p>

          <div className="vc-butoni">
            <a href="/api/partneri/pdf" className="pm-btn">
              <Download className="h-5 w-5" aria-hidden />
              Изтегли 1-pager (PDF)
            </a>
            <button type="button" onClick={() => void openIvailoCalendar()} className="pm-btn-sec cursor-pointer">
              Запази discovery call
              <span aria-hidden>→</span>
            </button>
          </div>

          <p className="vc-pod">ProMarketing LTD · white-label партньор</p>
        </div>

        {/* 22.12.2026 — нашият AI възел, вързан със системите на клиента */}
        <Scena3D vid="integracii" razmer="golyama" className="vc-scena" />
      </div>
    </section>
  );
}
