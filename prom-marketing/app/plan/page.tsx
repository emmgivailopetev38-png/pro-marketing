"use client";

import Link from "next/link";
import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { AVTO_OBSHTO, CRM } from "@/lib/site/rezultati";
import { AICore } from "./AICore";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

/* Крайното състояние се подава винаги: сървърът не знае за „намали движението“ и праща
   opacity:0, затова при намалено движение отпада само времето. `data-razkriy` показва
   текста и без JavaScript (noscript в app/layout.tsx). */
function rise(reduced: boolean, delay = 0) {
  return {
    "data-razkriy": "",
    initial: { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: reduced ? { duration: 0 } : { duration: 0.8, ease: EASE, delay },
  };
}

function load(reduced: boolean, delay = 0) {
  return {
    "data-razkriy": "",
    initial: { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: reduced ? { duration: 0 } : { duration: 0.9, ease: EASE, delay },
  };
}

function CountUp({ to, reduced }: { to: number; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  // Сървърният HTML носи истинското число (за Google и без JavaScript); броенето тръгва от 0 в кадър.
  const [val, setVal] = useState(to);

  useEffect(() => {
    if (reduced || !inView) return;
    let raf = 0;
    const start = performance.now();
    const dur = 1400;
    const tick = (now: number) => {
      const p = Math.min((now - start) / dur, 1);
      setVal(Math.round((1 - Math.pow(1 - p, 3)) * to));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, to]);

  return <span ref={ref}>{reduced ? to : val}</span>;
}

export default function PlanPage() {
  const reduced = useReducedMotion();

  return (
    <main data-v2 className="pl-root">
      {/* ===== HERO ===== */}
      <section className="v2-section vc-geroy vc-meko">
        <div className="v2-wrap">
          <div className="pl-hero">
            <div className="pl-copy">
              <motion.div {...load(reduced)}>
                <span className="v2-eyebrow">Премиум AI платформа</span>
              </motion.div>
              <motion.h1 className="pm-hero-h1" {...load(reduced, 0.07)}>
                Бизнес система <span className="v2-grad">от бъдещето</span>
              </motion.h1>
              <motion.p className="pm-hero-sub" {...load(reduced, 0.18)}>
                Изграждаме платформата ти на 3 фази — с изкуствен интелект във всяка.
                Премиум изпълнение, ясен план, без изненади.
              </motion.p>
              <motion.ul className="pl-chips" {...load(reduced, 0.24)}>
                <li>AI във всяка фаза</li>
                <li>Премиум поддръжка</li>
                <li>Готово за растеж</li>
              </motion.ul>
              <motion.div className="vc-butoni" {...load(reduced, 0.3)}>
                <Link className="pm-btn" href="/booking">
                  Заяви консултация →
                </Link>
                <a className="pm-btn-sec" href="#pl-build">
                  Виж плана
                </a>
              </motion.div>
            </div>

            <motion.div className="pl-stage" {...load(reduced, 0.18)}>
              <AICore />
              <div className="pl-stagetag">
                <span className="pl-d" /> AI CORE · LIVE
              </div>
              <div className="pl-stagecap">
                <b>AI Екип</b> · 6 агента · денонощно
              </div>
            </motion.div>
          </div>

        {/* ===== STATS ===== */}
        <div className="pl-stats">
          <motion.div className="pl-stat" {...rise(reduced, 0)}>
            <div className="pl-statn">
              <CountUp to={AVTO_OBSHTO} reduced={reduced} />
            </div>
            <div className="pl-statl">автоматизации и AI агента работят при нас</div>
          </motion.div>
          <motion.div className="pl-stat" {...rise(reduced, 0.08)}>
            <div className="pl-statn">24/7</div>
            <div className="pl-statl">работа без почивка</div>
          </motion.div>
          <motion.div className="pl-stat" {...rise(reduced, 0.16)}>
            <div className="pl-statn">
              <CountUp to={CRM.klienti} reduced={reduced} />
            </div>
            <div className="pl-statl">клиента досега</div>
          </motion.div>
          <motion.div className="pl-stat" {...rise(reduced, 0.24)}>
            <div className="pl-statn">∞</div>
            <div className="pl-statl">капацитет за растеж</div>
          </motion.div>
        </div>
        </div>
      </section>

        {/* ===== PHASES ===== */}
      <section id="pl-build" className="v2-section scroll-mt-20">
        <div className="v2-wrap">
        <motion.div className="v2-head" {...rise(reduced)}>
          <h2 className="v2-title-plain">
            <span className="v2-grad">Изработка</span> · 3 фази, всяка с 3 модула
          </h2>
        </motion.div>
        <div className="vc-r3">
          <motion.article
            className="pl-card"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.04)}
          >
            <div className="pl-ph">Фаза 01</div>
            <h3 className="pl-name">Основа</h3>
            <div className="pl-tag">Достъпи · Управление · Хора</div>
            <p className="pl-desc">Сигурният гръбнак, върху който стъпва всичко.</p>
            <ul className="pl-mods">
              <li>
                <div className="pl-mt">Достъпи &amp; роли</div>
                <div className="pl-ms">роли за управление, служители и клиенти</div>
              </li>
              <li>
                <div className="pl-mt">Управление &amp; табло</div>
                <div className="pl-ms">централно управление, настройки, преглед</div>
              </li>
              <li>
                <div className="pl-mt">
                  AI асистент „Управление" <i className="pl-ai">AI</i>
                </div>
                <div className="pl-ms">дневен бриф и приоритети за екипа</div>
              </li>
            </ul>
            <div className="pl-out">Получаваш: сигурна основа, готова за растеж.</div>
            <div className="pl-meta">
              <span className="pl-time">⏱ 3–4 седмици</span>
            </div>
          </motion.article>

          <motion.article
            className="pl-card"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.12)}
          >
            <div className="pl-ph">Фаза 02</div>
            <h3 className="pl-name">Клиенти &amp; операции</h3>
            <div className="pl-tag">Профили · Срещи · Процеси</div>
            <p className="pl-desc">Ежедневието ти — подредено и под контрол.</p>
            <ul className="pl-mods">
              <li>
                <div className="pl-mt">Клиентски профил 360°</div>
                <div className="pl-ms">цялата история на клиента на едно място</div>
              </li>
              <li>
                <div className="pl-mt">Сделки, срещи &amp; записки</div>
                <div className="pl-ms">pipeline, напомняния, записки от срещи</div>
              </li>
              <li>
                <div className="pl-mt">
                  AI бриф преди среща <i className="pl-ai">AI</i>
                </div>
                <div className="pl-ms">AI те подготвя за всеки клиент</div>
              </li>
            </ul>
            <div className="pl-out">Получаваш: повече сделки, нулево изпускане.</div>
            <div className="pl-meta">
              <span className="pl-time">⏱ 2–3 седмици</span>
            </div>
          </motion.article>

          <motion.article
            className="pl-card pl-gold"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.2)}
          >
            <div className="pl-flag">премиум</div>
            <div className="pl-ph">Фаза 03</div>
            <h3 className="pl-name">Растеж &amp; AI</h3>
            <div className="pl-tag">Агенти · Автоматизации · Интеграции</div>
            <p className="pl-desc">Машината, която работи вместо теб.</p>
            <ul className="pl-mods">
              <li>
                <div className="pl-mt">Автоматизации</div>
                <div className="pl-ms">welcome, лийдове, follow-up последователности</div>
              </li>
              <li>
                <div className="pl-mt">
                  AI Екип (агенти) <i className="pl-ai">AI</i>
                </div>
                <div className="pl-ms">агенти със споделено учене</div>
              </li>
              <li>
                <div className="pl-mt">Авто-оферти &amp; интеграции</div>
                <div className="pl-ms">авто-оферти + Meta/омниканал</div>
              </li>
            </ul>
            <div className="pl-out">Получаваш: растеж без да наемаш екип.</div>
            <div className="pl-meta">
              <span className="pl-time">⏱ 1–2 седмици</span>
            </div>
          </motion.article>
        </div>
        </div>
      </section>

      {/* ===== PACKAGES ===== */}
      <section className="v2-section vc-meko">
        <div className="v2-wrap">
        <motion.div className="v2-head" {...rise(reduced)}>
          <h2 className="v2-title-plain">Пакети за изработка</h2>
        </motion.div>
        <div className="vc-r3">
          <motion.article
            className="pl-card pl-pkg pl-pkg-value"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.04)}
          >
            <div className="pl-flag pl-flag-cy">★ най-пълно</div>
            <div className="pl-top">
              <b>Пълна платформа</b>
            </div>
            <p className="pl-pd">
              И трите фази — система от край до край.
            </p>
            <div className="pl-team">
              🤖 <b>6</b> AI · 👤 <b>до 10</b> служителя
            </div>
            <ul className="pl-inc">
              <li>Всичките 9 модула (Фаза 1 + 2 + 3)</li>
              <li>Базови интеграции (имейл, Meta, Cal.com)</li>
              <li>Обучение на екипа</li>
              <li>1–3 мес. хостинг включен (вкл. AI)</li>
            </ul>
          </motion.article>

          <motion.article
            className="pl-card pl-pkg pl-gold"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.12)}
          >
            <div className="pl-flag">✦ премиум</div>
            <div className="pl-top">
              <b>Премиум</b>
            </div>
            <p className="pl-pd">За по-сериозен бизнес — изцяло по поръчка.</p>
            <div className="pl-team">
              🤖 <b>6+</b> AI · 👤 <b>до 20</b> служителя
            </div>
            <ul className="pl-inc">
              <li>Всичко от Пълната платформа</li>
              <li>Custom интеграции (ERP, счетоводство, телефония)</li>
              <li>Брандиран дизайн „от бъдещето"</li>
              <li>Повече AI агенти, специфични за бизнеса</li>
            </ul>
          </motion.article>

          <motion.article
            className="pl-card pl-pkg"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.2)}
          >
            <div className="pl-top">
              <b>Къстъм</b>
              <span className="pl-pp pl-pp-c">без таван</span>
            </div>
            <p className="pl-pd">За мащабни и сложни проекти.</p>
            <div className="pl-team">
              🤖 <b>∞</b> AI · 👤 <b>30+</b> служителя
            </div>
            <ul className="pl-inc">
              <li>Мулти-екип / мулти-локация</li>
              <li>Интеграции по поръчка + миграция</li>
              <li>Специални модули за твоята ниша</li>
              <li>Dedicated инфраструктура + SLA</li>
            </ul>
          </motion.article>
        </div>
        </div>
      </section>

      {/* ===== SUPPORT ===== */}
      <section className="v2-section">
        <div className="v2-wrap">
        <motion.div className="v2-head" {...rise(reduced)}>
          <h2 className="v2-title-plain">
            <span className="v2-grad">Поддръжка</span> · месечен абонамент
          </h2>
        </motion.div>
        <div className="vc-r3">
          <motion.article
            className="pl-card pl-plan"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.04)}
          >
            <h3 className="pl-pn">Базов</h3>
            <ul className="pl-feats">
              <li>
                <b>4</b> тикета за промяна / мес
              </li>
              <li>до 1 000 контакта · 5 автоматизации</li>
              <li>
                <i className="pl-ai pl-ai-l">AI</i> 1 агент
              </li>
              <li>имейл поддръжка · до 48ч</li>
            </ul>
          </motion.article>

          <motion.article
            className="pl-card pl-plan pl-plan-pop"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.12)}
          >
            <div className="pl-pop">Най-избиран</div>
            <h3 className="pl-pn">Про</h3>
            <ul className="pl-feats">
              <li>
                <b>6</b> тикета за промяна / мес
              </li>
              <li>до 5 000 контакта · 12 автоматизации</li>
              <li>
                <i className="pl-ai pl-ai-l">AI</i> до 3 агента
              </li>
              <li>приоритет · до 24ч</li>
            </ul>
          </motion.article>

          <motion.article
            className="pl-card pl-plan pl-gold"
            whileHover={reduced ? undefined : { y: -6 }}
            {...rise(reduced, 0.2)}
          >
            <h3 className="pl-pn">Премиум</h3>
            <ul className="pl-feats">
              <li>
                <b>10</b> тикета за промяна / мес
              </li>
              <li>високи лимити</li>
              <li>
                <i className="pl-ai pl-ai-l">AI</i> цял AI Екип
              </li>
              <li>приоритет · 12ч + тримесечна стратегия</li>
            </ul>
          </motion.article>
        </div>
        </div>
      </section>

      {/* ===== CLOSING ===== */}
      <section className="v2-section pm-tamno pl-krai">
        <motion.div className="v2-wrap pl-foot" {...rise(reduced)}>
          <p className="pl-terms">
            ☁️ платформи <b>включени</b> · 🧭 работим <b>на фази</b> · 📅 обхватът се уговаря на{" "}
            <b>безплатната консултация</b>
          </p>
          <Link className="pm-btn" href="/booking">
            Заяви консултация →
          </Link>
        </motion.div>
      </section>

      <style>{`
        /* 22.12.2026: зелената гама; под 13 px няма текст */
        .pl-hero{display:grid;gap:32px;align-items:center}
        .pl-hero>*{min-width:0}
        @media (min-width:1024px){.pl-hero{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:48px}}
        .pl-chips{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0 0;padding:0;list-style:none}
        .pl-chips li{font-size:15.5px;font-weight:600;line-height:1.3;color:var(--pm-g-d);background:var(--pm-mark);padding:8px 14px;border-radius:8px}

        /* 3D ядрото: тъмнозелена сцена със светлозелени линии */
        .pl-stage{position:relative;overflow:hidden;height:clamp(340px,44vw,500px);border-radius:16px;background:var(--pm-grain),radial-gradient(70% 70% at 50% 45%,#1d5c38,var(--pm-dark) 78%)}
        .pl-canvas{position:absolute!important;inset:0}
        .pl-stagetag{position:absolute;top:16px;left:18px;z-index:2;display:flex;align-items:center;gap:8px;font-family:var(--pm-display);font-size:13px;font-weight:700;letter-spacing:.08em;color:var(--pm-mark)}
        .pl-d{width:8px;height:8px;border-radius:50%;background:var(--pm-mark);animation:pl-blink 1.6s infinite}
        @keyframes pl-blink{50%{opacity:.35}}
        .pl-stagecap{position:absolute;bottom:16px;left:12px;right:12px;z-index:2;text-align:center;font-size:15px;line-height:1.3;color:var(--pm-onDark-mut)}
        .pl-stagecap b{color:#fff}
        .pl-fallback{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
        .pl-orb{width:210px;height:210px;border-radius:50%;background:radial-gradient(circle at 38% 34%,#f3f8f4,#a6d6ac 34%,#2e9e5b 82%)}

        .pl-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:clamp(28px,4vw,48px)}
        @media (min-width:900px){.pl-stats{grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}}
        .pl-stat{text-align:center;background:var(--pm-bg);border:1px solid var(--pm-line);border-radius:14px;padding:22px 12px}
        .pl-statn{font-family:var(--pm-display);font-weight:800;font-size:clamp(26px,2vw + 14px,38px);line-height:1.05;letter-spacing:-.02em;color:var(--pm-g);font-variant-numeric:tabular-nums;white-space:nowrap}
        .pl-statl{font-size:15.5px;line-height:1.35;color:var(--pm-mut);margin-top:8px}

        .pl-card{position:relative;display:flex;flex-direction:column;background:var(--pm-bg);border:1px solid var(--pm-line);border-radius:14px;padding:clamp(28px,1vw + 20px,34px) clamp(20px,1.2vw + 14px,28px) clamp(20px,1.2vw + 14px,28px);transition:border-color .2s}
        .pl-card:hover{border-color:var(--pm-line-hover)}
        @media (max-width:899px){.pl-root .vc-r3{gap:30px}}
        .pl-gold,.pl-pkg-value,.pl-plan-pop{border-color:var(--pm-g)}
        .pl-card .pl-ph{font-family:var(--pm-display);font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--pm-g)}
        .pl-name{font-size:24px;font-weight:800;line-height:1.2;margin:8px 0 6px;color:var(--pm-ink)}
        .pl-tag{font-size:15px;line-height:1.45;color:var(--pm-faint)}
        .pl-desc{font-size:16.5px;color:var(--pm-mut);margin:14px 0 6px;line-height:1.55}
        .pl-mods{list-style:none;margin:0 0 20px;padding:0}
        .pl-mods li{padding:14px 0;border-bottom:1px solid var(--pm-line)}
        .pl-mods li:last-child{border:0}
        .pl-mt{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:700;line-height:1.3;color:var(--pm-ink)}
        .pl-mt::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--pm-g);flex:none}
        .pl-ms{font-size:15.5px;color:var(--pm-mut);margin-top:4px;padding-left:18px;line-height:1.5}
        .pl-ai{font-family:var(--pm-display);font-style:normal;font-size:13px;font-weight:800;line-height:1;color:#fff;background:var(--pm-g);padding:5px 8px;border-radius:6px;margin-left:auto;flex:none}
        .pl-ai-l{margin-left:0}
        .pl-out{margin-top:auto;font-size:16px;font-weight:600;line-height:1.45;color:var(--pm-g-d);background:var(--pm-soft);border:1px solid var(--pm-line);border-radius:10px;padding:12px 14px}
        .pl-meta{margin-top:14px;font-size:15.5px;font-weight:600;color:var(--pm-mut)}

        /* етикетът стъпва на горния ръб, за да са заглавията на един ред */
        .pl-flag,.pl-pop{position:absolute;top:-15px;left:clamp(18px,1.2vw + 12px,26px);font-family:var(--pm-display);font-size:13px;font-weight:800;line-height:1.2;letter-spacing:.04em;color:var(--pm-g-d);background:var(--pm-mark);padding:7px 12px;border-radius:8px}
        .pl-pop,.pl-flag-cy{color:#fff;background:var(--pm-g)}
        .pl-flag{text-transform:uppercase}
        .pl-top{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
        .pl-top b{font-family:var(--pm-display);font-size:22px;font-weight:800;line-height:1.2;color:var(--pm-ink)}
        .pl-pp{font-family:var(--pm-display);font-weight:800;font-size:16px;color:var(--pm-g)}
        .pl-pd{font-size:16.5px;color:var(--pm-mut);margin:10px 0 16px;line-height:1.55}
        .pl-team{align-self:flex-start;font-size:15.5px;line-height:1.4;color:var(--pm-ink);background:var(--pm-soft);border:1px solid var(--pm-line);border-radius:10px;padding:8px 13px;margin-bottom:12px}
        .pl-inc,.pl-feats{list-style:none;margin:0;padding:0}
        .pl-inc li{position:relative;font-size:16.5px;color:var(--pm-ink);padding:8px 0 8px 22px;line-height:1.45}
        .pl-inc li::before{content:"";position:absolute;left:2px;top:17px;width:8px;height:8px;border-radius:50%;background:var(--pm-g)}
        .pl-pn{font-size:24px;font-weight:800;margin:0 0 8px;color:var(--pm-ink)}
        .pl-feats li{display:flex;align-items:center;gap:10px;font-size:16.5px;line-height:1.45;color:var(--pm-ink);padding:13px 0;border-bottom:1px solid var(--pm-line)}
        .pl-feats li:last-child{border:0;padding-bottom:0}
        .pl-feats li b{font-family:var(--pm-display);font-size:20px;font-weight:800;color:var(--pm-g)}

        .pm-vatreshna main>section.v2-section.pl-krai{padding-block:clamp(48px,5vw,76px)!important}
        .pl-foot{display:flex;flex-wrap:wrap;gap:24px;align-items:center;justify-content:space-between}
        .pl-terms{flex:1 1 420px;font-size:18px;line-height:1.7;color:var(--v2-muted)}
        .pl-terms b{color:var(--v2-ink)}
        @media (max-width:559px){.pl-foot .pm-btn{width:100%}}
      `}</style>
    </main>
  );
}
