import { OtzivKarta } from "@/components/site/OtzivKarta";
import type { Karta } from "@/lib/site/otzivi-videa";
import { pyrvoIme, telE164, telZaPokaz, viberChat } from "@/lib/partnyor/rules";
import type { PartnerRow } from "@/lib/partnyor/types";
import { KlipVideo } from "@/app/otzivi/sreshti/KlipVideo";

/** Кратките отзиви от срещите (без име и лице), подредени по групи. */
export interface VitrinaGrupa {
  ime: string;
  klipove: Array<{ id: string; src: string; korica: string; opis: string; kuka: string; etiket: string }>;
}

/**
 * Страничката на партньора за клиента (/t/<slug> и /t/<slug>/<code>), на „Вие“.
 * ⛔ Без имена от екипа, без вътрешни цени и проценти. Обаждането е към партньора.
 */

const KAKVO = [
  { t: "🌐 Сайт", d: "Модерен сайт, който излиза в Google и праща запитванията направо по Viber и имейл." },
  { t: "📇 CRM и автоматизации", d: "Всички клиенти на едно място, оферти и напомняния, които тръгват сами." },
  { t: "📞 AI, който вдига телефона", d: "Отговаря на обажданията на фирмата 24/7 на български и записва часове." },
  { t: "🎓 Обучения по AI", d: "Собственикът и екипът се научават да работят с AI в маркетинга и продажбите." },
];

function Cta({ partner }: { partner: PartnerRow }) {
  const ime = pyrvoIme(partner.full_name);
  const tel = telE164(partner.phone);
  const vb = viberChat(partner.phone);
  if (!tel) return null;
  return (
    <div className="flex flex-col items-start gap-3">
      <a href={`tel:${tel}`} className="v2-btn v2-btn-primary is-lg">
        📞 Обадете се на {ime} · {telZaPokaz(partner.phone)} <span className="v2-arrow">→</span>
      </a>
      {vb && (
        <a href={vb} className="v2-btn">
          💬 Пишете във Viber
        </a>
      )}
    </div>
  );
}

export function Vitrina({ partner, title, sub, karti, sreshti = [] }: { partner: PartnerRow; title: string; sub: string; karti: Karta[]; sreshti?: VitrinaGrupa[] }) {
  return (
    <div data-v2 className="v2-scope" style={{ background: "var(--v2-void)", minHeight: "100vh" }}>
      <header className="v2-wrap flex items-center justify-between gap-4 pt-6">
        <span className="text-[15px] font-bold tracking-tight" style={{ color: "var(--v2-ink)" }}>
          Pro Marketing <span style={{ color: "var(--v2-faint)", fontWeight: 500 }}>· AI системи за малкия бизнес</span>
        </span>
      </header>
      <main>
        <section className="v2-section" style={{ paddingBlock: "clamp(28px, 6vw, 56px) clamp(8px, 2vw, 16px)" }}>
          <div className="v2-wrap">
            <p className="v2-eyebrow">📍 Реални кадри</p>
            <h1 className="v2-title mt-3" style={{ fontSize: "clamp(2rem, 6vw, 3.4rem)", lineHeight: 1.05 }}>
              {title}
            </h1>
            <p className="max-w-[60ch] text-[16px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              {sub}
            </p>
            <div className="mt-6">
              <Cta partner={partner} />
            </div>
          </div>
        </section>
        <section className="v2-section" style={{ paddingBlock: "clamp(24px, 5vw, 56px)" }}>
          <div className="v2-wrap flex flex-col gap-6">
            {karti.map((k) => (
              <OtzivKarta key={k.id} k={k} />
            ))}
          </div>
        </section>
        {sreshti.length > 0 && (
          <section className="v2-section" style={{ paddingBlock: "clamp(24px, 5vw, 56px)" }}>
            <div className="v2-wrap">
              <p className="v2-eyebrow">Още кратки отзиви от срещите · без име и лице</p>
              {sreshti.map((g) => (
                <div key={g.ime} className="mt-8">
                  <p className="text-[18px] font-bold" style={{ color: "var(--v2-ink)" }}>
                    {g.ime} · {g.klipove.length}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                    {g.klipove.map((k) => (
                      <article key={k.id} className="flex min-w-0 flex-col gap-2">
                        <KlipVideo src={k.src} korica={k.korica} opis={k.opis} />
                        <p className="text-[14px] font-semibold leading-snug" style={{ color: "var(--v2-ink)" }}>
                          „{k.kuka}“
                        </p>
                        <p className="text-[12px] leading-snug" style={{ color: "var(--v2-faint)" }}>
                          {k.etiket}
                        </p>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
              <div className="mt-8">
                <Cta partner={partner} />
              </div>
            </div>
          </section>
        )}
        <section className="v2-section" style={{ paddingBlock: "clamp(24px, 5vw, 56px)" }}>
          <div className="v2-wrap">
            <p className="v2-eyebrow">Какво правим</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {KAKVO.map((x) => (
                <div key={x.t} className="v2-card" style={{ transform: "none" }}>
                  <p className="text-[17px] font-bold" style={{ color: "var(--v2-ink)" }}>{x.t}</p>
                  <p className="text-[15px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{x.d}</p>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <Cta partner={partner} />
            </div>
          </div>
        </section>
      </main>
      <footer className="v2-wrap pb-10 pt-6">
        <p className="v2-mono border-t pt-6 text-[13px]" style={{ borderColor: "var(--v2-line)", color: "var(--v2-faint)" }}>
          🌐 petevai.com · promarketing.pw
        </p>
      </footer>
    </div>
  );
}
