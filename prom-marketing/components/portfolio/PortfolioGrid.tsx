"use client";

/* Портфолио: филтър (Всичко · Видеа за клиенти · Пробни видеа · Системи),
   видеа 9:16 без звук, които тръгват сами, когато се видят на екрана
   (и спират, когато излязат), и екрани на системите с увеличение при клик.
   Нула байта видео при зареждане — само постерите; mp4 се тегли при показване. */

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Maximize2, Pause, Play, X } from "lucide-react";
import { track } from "@/lib/analytics/track";
import type { PortfolioSistema, PortfolioVideo } from "@/lib/site/portfolio";
import { zaklyuchiSkrola } from "@/lib/ui/zaklyuchi-skrol";
import { useBlizo } from "@/lib/ui/use-blizo";

type Filtar = "vsichko" | "klient" | "proba" | "sistemi";

const FILTRI: { k: Filtar; t: string }[] = [
  { k: "vsichko", t: "Всичко" },
  { k: "klient", t: "Видеа за клиенти" },
  { k: "proba", t: "Пробни видеа" },
  { k: "sistemi", t: "Системи" },
];

type Otvoreno = { kind: "video"; v: PortfolioVideo } | { kind: "sistema"; s: PortfolioSistema } | null;

function useReducedMotion() {
  const [rm, setRm] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setRm(mq.matches);
    const on = () => setRm(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return rm;
}

function VideoKartaPortfolio({ v, onOpen, reduced }: { v: PortfolioVideo; onOpen: () => void; reduced: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [vyrvi, setVyrvi] = useState(false);
  const [rachnoSpryano, setRachnoSpryano] = useState(false);
  const blizo = useBlizo(ref);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !rachnoSpryano) {
          el.play().then(() => setVyrvi(true)).catch(() => {});
        } else {
          el.pause();
          setVyrvi(false);
        }
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, rachnoSpryano]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      setRachnoSpryano(false);
      el.play().then(() => setVyrvi(true)).catch(() => {});
      track("portfolio_video_play", { clip: v.id });
    } else {
      setRachnoSpryano(true);
      el.pause();
      setVyrvi(false);
    }
  };

  return (
    // 22.12.2026: двата бутона са вдясно долу един над друг; долу вляво и горе вдясно е етикетът „AI“ в самото видео
    <figure className="pb-klip">
      <div className="relative w-full overflow-hidden rounded-xl" style={{ aspectRatio: "9 / 16", background: "var(--pm-dark)" }}>
        <video
          ref={ref}
          poster={blizo ? `/portfolio/${v.id}.jpg` : undefined}
          preload="none"
          muted
          loop
          playsInline
          aria-label={`${v.bransh}: ${v.title}`}
          className="h-full w-full object-cover"
          onClick={toggle}
        >
          <source src={`/portfolio/${v.id}.mp4`} type="video/mp4" />
        </video>
        <button
          type="button"
          onClick={toggle}
          aria-label={vyrvi ? `Спри: ${v.title}` : `Пусни: ${v.title}`}
          className="pb-play absolute bottom-2.5 right-2.5 flex h-11 w-11 items-center justify-center rounded-full"
        >
          {vyrvi ? <Pause className="h-4 w-4" fill="currentColor" /> : <Play className="h-4 w-4 translate-x-[1px]" fill="currentColor" />}
        </button>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Увеличи: ${v.title}`}
          className="pb-play absolute bottom-[62px] right-2.5 flex h-11 w-11 items-center justify-center rounded-full"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
      <figcaption className="pb-klip-tekst">
        <span className="pb-etiket">{v.bransh}</span>
        <span className="pb-citat">{v.title}</span>
        <span className="line-clamp-4 text-[14.5px] leading-relaxed sm:line-clamp-none" style={{ color: "var(--v2-muted)" }}>{v.what}</span>
        <span className="pb-izt">{[...v.tags, v.len].join(" · ")}</span>
        {v.etiket && <span className="pb-izt">{v.etiket}</span>}
      </figcaption>
    </figure>
  );
}

function SistemaKarta({ s, onOpen }: { s: PortfolioSistema; onOpen: () => void }) {
  return (
    <figure className="v2-card flex min-w-0 flex-col overflow-hidden p-0" style={{ padding: 0 }}>
      <button type="button" onClick={onOpen} className="relative block w-full overflow-hidden" style={{ aspectRatio: "4 / 3", background: "var(--pm-soft)" }} aria-label={`Увеличи: ${s.title}`}>
        <Image src={s.src} alt={`${s.title} — екран с демо данни`} fill loading="lazy" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px" className="object-cover object-top transition duration-500 hover:scale-[1.03]" />
      </button>
      <figcaption className="flex flex-1 flex-col gap-2.5 p-5">
        <span className="text-[18px] font-bold leading-snug" style={{ color: "var(--v2-ink)" }}>{s.title}</span>
        <span className="text-[15.5px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{s.what}</span>
        <span className="pb-izt mt-auto pt-1">{["демо данни", ...s.tags].join(" · ")}</span>
      </figcaption>
    </figure>
  );
}

const Grupa = ({ id, title, sub, children }: { id: string; title: string; sub: string; children: React.ReactNode }) => (
  <div id={id} className="mb-16 scroll-mt-28 last:mb-0">
    <div className="mb-6 flex flex-col gap-2">
      <h3 className="pm-h3">{title}</h3>
      <p className="pb-tekst max-w-[66ch]">{sub}</p>
    </div>
    {children}
  </div>
);

export function PortfolioGrid({ videa, sistemi }: { videa: PortfolioVideo[]; sistemi: PortfolioSistema[] }) {
  const [f, setF] = useState<Filtar>("vsichko");
  const [otvoreno, setOtvoreno] = useState<Otvoreno>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!otvoreno) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOtvoreno(null);
    window.addEventListener("keydown", esc);
    const otklyuchi = zaklyuchiSkrola();
    return () => {
      window.removeEventListener("keydown", esc);
      otklyuchi();
    };
  }, [otvoreno]);

  const klientski = videa.filter((v) => v.tip === "klient");
  const probni = videa.filter((v) => v.tip === "proba");
  const pokaji = (k: Filtar) => f === "vsichko" || f === k;
  const broi: Record<Filtar, number> = { vsichko: videa.length + sistemi.length, klient: klientski.length, proba: probni.length, sistemi: sistemi.length };

  const otvori = (o: Otvoreno) => {
    setOtvoreno(o);
    if (o) track("portfolio_open", { item: o.kind === "video" ? o.v.id : o.s.id, kind: o.kind });
  };

  const gridVideo = "pb-klipove";

  return (
    <div>
      <div className="mb-10">
        <div className="pb-hapove" role="tablist" aria-label="Филтър на портфолиото">
          {FILTRI.map((c) => (
            <button
              key={c.k}
              type="button"
              role="tab"
              aria-selected={f === c.k}
              onClick={() => {
                setF(c.k);
                track("portfolio_filter", { filtar: c.k });
              }}
              className="pb-hap"
            >
              {c.t} · {broi[c.k]}
            </button>
          ))}
        </div>
      </div>

      {pokaji("klient") && (
        <Grupa id="videa" title="Видеа за клиенти" sub="Реклами и видеа за мрежите, които направихме за фирми от различни браншове. Тук са съкратени и без звук — без имената, телефоните и сайтовете на клиентите.">
          <div className={gridVideo}>
            {klientski.map((v) => <VideoKartaPortfolio key={v.id} v={v} reduced={reduced} onOpen={() => otvori({ kind: "video", v })} />)}
          </div>
        </Grupa>
      )}

      {pokaji("proba") && (
        <Grupa id="probni" title="Пробни видеа" sub="Правим ги преди първата среща — от материала, който фирмата вече има. Така виждаш резултата, преди да започнем.">
          <div className={gridVideo}>
            {probni.map((v) => <VideoKartaPortfolio key={v.id} v={v} reduced={reduced} onOpen={() => otvori({ kind: "video", v })} />)}
          </div>
        </Grupa>
      )}

      {pokaji("sistemi") && (
        <Grupa id="ekrani" title="Системите" sub="CRM, AI агенти, отчети и автоматизации, които строим. Екраните са с демо данни — измислени фирми, хора и числа, за да не показваме чужди клиенти.">
          <div className="pb-ekrani">
            {sistemi.map((s) => <SistemaKarta key={s.id} s={s} onOpen={() => otvori({ kind: "sistema", s })} />)}
          </div>
        </Grupa>
      )}

      {otvoreno && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={otvoreno.kind === "video" ? otvoreno.v.title : otvoreno.s.title}
          onClick={() => setOtvoreno(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 pt-20"
          style={{ background: "rgba(18,61,36,0.96)" }}
        >
          <button type="button" aria-label="Затвори" className="absolute right-4 top-4 rounded-full p-2.5" style={{ background: "#ffffff", color: "var(--pm-g)" }}>
            <X className="h-6 w-6" />
          </button>
          <figure className="flex max-h-full max-w-5xl flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            {otvoreno.kind === "video" ? (
              <video
                src={`/portfolio/${otvoreno.v.id}.mp4`}
                poster={`/portfolio/${otvoreno.v.id}.jpg`}
                autoPlay
                muted
                loop
                playsInline
                controls
                className="max-h-[80vh] w-auto rounded-2xl"
                style={{ aspectRatio: "9 / 16" }}
              />
            ) : (
              <Image src={otvoreno.s.src} alt={`${otvoreno.s.title} — екран с демо данни`} width={otvoreno.s.width} height={otvoreno.s.height} sizes="90vw" className="h-auto max-h-[80vh] w-auto rounded-2xl" />
            )}
            <figcaption className="max-w-[60ch] text-center text-sm text-white">
              <span className="font-semibold">{otvoreno.kind === "video" ? otvoreno.v.title : otvoreno.s.title}</span>
              <span className="block opacity-70">
                {otvoreno.kind === "video" ? `${otvoreno.v.bransh}${otvoreno.v.etiket ? ` · ${otvoreno.v.etiket}` : ""}` : "демо данни · без истински клиенти"}
              </span>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
