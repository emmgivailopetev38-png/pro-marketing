"use client";

import "./reka.css";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type JSX, type ReactNode, type RefObject } from "react";

import { Chekmedzhe, SpisakHora } from "@/components/admin/viz/Chekmedzhe";
import { RekaPariPole } from "@/components/admin/viz/RekaPariPole";
import { VizRamka, type VizTablica } from "@/components/admin/viz/VizRamka";
import { chislo, evro } from "@/lib/viz/format";
import {
  cvyat, cvyatNaStapka, dyalNadpis, izvodNaRekata, kadeEKapkata, napraviKapki, narediReka, sabranite, struya,
  type RekaChovek, type RekaGeometriya, type RekaVhod,
} from "@/lib/viz/reka";

export type { RekaVhod } from "@/lib/viz/reka";

/* ---------- изборът „Спри течението“: помни се в браузъра ---------- */
const KLYUCH = "adm-reka-techenie";
const SABITIE = "adm-reka-techenie";
const PO_MALKO = "(prefers-reduced-motion: reduce)";
function abonat(f: () => void) {
  const m = matchMedia(PO_MALKO);
  m.addEventListener("change", f);
  addEventListener(SABITIE, f);
  addEventListener("storage", f);
  return () => {
    m.removeEventListener("change", f);
    removeEventListener(SABITIE, f);
    removeEventListener("storage", f);
  };
}
function spryanoLi(): boolean {
  let izbor: string | null = null;
  try {
    izbor = localStorage.getItem(KLYUCH);
  } catch {}
  return izbor ? izbor === "spryano" : matchMedia(PO_MALKO).matches;
}
function zapomni(spryano: boolean) {
  try {
    localStorage.setItem(KLYUCH, spryano ? "spryano" : "teche");
  } catch {}
  dispatchEvent(new Event(SABITIE));
}

/** Течащите точки върху canvas: спират извън екрана, при скрит таб и при `spryano`. */
function useTechenie(ref: RefObject<HTMLCanvasElement | null>, g: RekaGeometriya, spryano: boolean) {
  const sek = useRef(0);
  useEffect(() => {
    const c = ref.current;
    const x = c?.getContext("2d");
    if (!c || !x || g.prazna) return;
    const kapki = napraviKapki(g);
    const dp = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(g.W * dp);
    c.height = Math.round(g.H * dp);
    x.scale(dp, dp);
    let boya = "";
    const cveta = () => {
      boya = getComputedStyle(c).getPropertyValue("--reka-kapka").trim() || "#ffffff";
    };
    const kadar = () => {
      x.clearRect(0, 0, g.W, g.H);
      x.fillStyle = boya;
      for (const q of kapki) {
        const m = kadeEKapkata(g, q, sek.current);
        if (!m) continue;
        x.globalAlpha = m[2];
        x.beginPath();
        x.arc(m[0], m[1], q.klient ? 2.3 : 1.7, 0, 6.3);
        x.fill();
      }
      x.globalAlpha = 1;
    };
    let raf = 0, posl = 0, vizhda = true;
    const cikal = (n: number) => {
      sek.current += Math.min(0.05, (n - posl) / 1000);
      posl = n;
      kadar();
      raf = requestAnimationFrame(cikal);
    };
    const red = () => {
      cancelAnimationFrame(raf);
      posl = performance.now();
      if (!spryano && vizhda && !document.hidden) raf = requestAnimationFrame(cikal);
    };
    const io = new IntersectionObserver((e) => {
      vizhda = e[e.length - 1].isIntersecting;
      red();
    });
    io.observe(c);
    document.addEventListener("visibilitychange", red);
    const tema = c.closest("[data-tema]");
    const mo = new MutationObserver(() => {
      cveta();
      kadar();
    });
    if (tema) mo.observe(tema, { attributes: true, attributeFilter: ["data-tema"] });
    cveta();
    kadar();
    red();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", red);
    };
  }, [ref, g, spryano]);
}

type Otvoreno = { zaglavie: string; chislo?: string; opisanie?: string; hora: RekaChovek[]; obshto: number; href?: string; trevoga?: boolean };

const poNaGolyamo = (s: string) => s.charAt(0).toLocaleUpperCase("bg") + s.slice(1);

function tablicaNaRekata(d: RekaVhod): VizTablica {
  const obshto = d.stapki[0]?.broi ?? 0;
  const redove: (string | number)[][] = sabranite(d.iztochnici, obshto).map((z) => [`Откъде: ${z.dalgo ?? z.ime}`, z.broi, dyalNadpis(z.broi, obshto) ?? ""]);
  d.stapki.forEach((s, i) => {
    redove.push([poNaGolyamo(s.zaglavie ?? s.ime), s.broi, (i > 0 && dyalNadpis(s.broi, d.stapki[i - 1].broi)) || ""]);
    const r = d.rakavi.find((q) => q.sledStapka === s.kluch);
    if (r) redove.push([poNaGolyamo(r.ime), r.broi, dyalNadpis(r.broi, s.broi) ?? ""]);
  });
  if (d.pari) {
    redove.push([`Получени за ${d.pari.mesec}`, evro(d.pari.polucheni), ""], ["Разходи", evro(d.pari.razhodi), ""], ["Разлика", evro(d.pari.polucheni - d.pari.razhodi), ""]);
  }
  return { kolony: ["Какво", "Брой", "Дял от предишното"], redove };
}

/** Надписът върху картата: бутон към чекмеджето, линк или чист текст. */
function Nadpis(p: { klas: string; stil: CSSProperties; etiket: string; /** при посочване, ако надписът е съкратен */ podskazka?: string; href?: string; naOtvori?: () => void; data?: Record<string, string | undefined>; children: ReactNode }) {
  const obshto = { className: p.klas, style: p.stil, title: p.podskazka, ...p.data };
  if (p.naOtvori) return <button type="button" {...obshto} aria-haspopup="dialog" aria-label={`${p.etiket}, покажи хората`} onClick={p.naOtvori}>{p.children}</button>;
  if (p.href) return <Link href={p.href} prefetch={false} {...obshto} aria-label={p.etiket}>{p.children}</Link>;
  return <div {...obshto}>{p.children}</div>;
}

/**
 * Героят на таблото: хората текат от източниците през стъпките до клиент, а спрелите
 * се отклоняват в „съзвездия“. Парите за месеца стоят отделно и нищо не ги свързва с хората.
 */
export function Reka(props: { danni: RekaVhod; zaglavie: string; pod?: string; prazno?: string; deistvie?: ReactNode; className?: string }): JSX.Element {
  const { danni, zaglavie, pod, prazno = "Още няма нови контакти за периода. Щом влезе първият, тук ще потече.", deistvie, className } = props;
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const karta = useRef<HTMLDivElement>(null);
  const platno = useRef<HTMLCanvasElement>(null);
  const [W, setW] = useState<number | null>(null);
  const [otv, setOtv] = useState<Otvoreno | null>(null);
  const [vidimo, setVidimo] = useState(false);
  const spryano = useSyncExternalStore(abonat, spryanoLi, () => false);
  const g = useMemo(() => narediReka(danni, W ?? 940), [danni, W]);
  useTechenie(platno, g, spryano);

  const imaVoda = !g.prazna;
  useEffect(() => {
    const e = karta.current;
    if (!e) return;
    const ro = new ResizeObserver(([z]) => setW(Math.round(z.contentRect.width)));
    ro.observe(e);
    return () => ro.disconnect();
  }, [imaVoda]);

  const pokazhi = (o: Otvoreno) => {
    setOtv(o);
    setVidimo(true);
  };
  const leg = g.posoka === "legnala";
  const n = g.stapki.length;
  /* дялът се пише дълго („47 % от контактите“) само ако всички се побират: еднакво е навсякъде */
  const dalgi = g.stapki.every((s) => !s.dyal || s.pod || s.dyal.length * 7.6 <= s.shirina);
  const px = (x: number) => `${(x / g.W) * 100}%`;
  const poyasi = leg ? [200, 134, 78, 32] : [120, 80, 46, 20];
  const [ot, doo] = [g.prelivane.ot, g.prelivane.do];

  const reka = imaVoda ? (
    <div className="reka-karta" ref={karta} data-posoka={g.posoka} data-izmereno={W !== null || undefined}>
      {leg ? null : (
        <ul className="reka-otkade" aria-label="Откъде идват">
          {g.iztochnici.map((z) => (
            <li key={z.kluch} title={z.dalgo}>
              <i style={{ background: cvyat(z.cvyat) }} aria-hidden />
              {z.href ? <Link href={z.href} prefetch={false}>{z.ime}</Link> : z.ime} <b>{chislo(z.broi)}</b>
            </li>
          ))}
        </ul>
      )}
      <div className="reka-platno" style={{ height: g.H, maxWidth: leg ? undefined : g.W }}>
        <svg viewBox={`0 0 ${g.W} ${g.H}`} preserveAspectRatio="none" role="img" aria-label={izvodNaRekata(danni)}>
          <defs>
            <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1={ot[0]} y1={ot[1]} x2={doo[0]} y2={doo[1]}>
              {g.prelivane.stopove.map((o, i) => (
                <stop key={i} offset={o} style={{ stopColor: cvyatNaStapka(i, n) }} />
              ))}
            </linearGradient>
            {g.iztochnici.map((z) => {
              const k = g.koryta.find((q) => q.kluch === `iz-${z.kluch}`)!;
              return (
                <linearGradient key={z.kluch} id={`${id}iz-${z.kluch}`} gradientUnits="userSpaceOnUse" x1={leg ? k.a[0][0] : 0} y1={leg ? 0 : k.a[0][1]} x2={leg ? k.a[3][0] : 0} y2={leg ? 0 : k.a[3][1]}>
                  <stop offset="0" style={{ stopColor: cvyat(z.cvyat) }} />
                  <stop offset=".45" style={{ stopColor: cvyat(z.cvyat) }} />
                  <stop offset="1" style={{ stopColor: "var(--reka-1)" }} />
                </linearGradient>
              );
            })}
            {g.rakavi.map((r) => {
              const k = g.koryta.find((q) => q.kluch === `ra-${r.stapka}`)!;
              const c = r.tesnina ? "var(--viz-trevoga)" : cvyatNaStapka(r.stapka, n);
              return (
                <linearGradient key={r.stapka} id={`${id}ra-${r.stapka}`} gradientUnits="userSpaceOnUse" x1={leg ? 0 : k.a[0][0]} y1={leg ? k.a[0][1] : 0} x2={leg ? 0 : r.ezero.x} y2={leg ? r.ezero.y : 0}>
                  <stop offset="0" style={{ stopColor: c }} />
                  <stop offset=".45" style={{ stopColor: c, stopOpacity: 0.9 }} />
                  <stop offset="1" style={{ stopColor: c, stopOpacity: 0 }} />
                </linearGradient>
              );
            })}
          </defs>
          <g strokeLinejoin="round">
            {poyasi.map((w, i) => (
              <g key={w}>
                <path d={g.silueta} fill="none" stroke="var(--dno-lin)" strokeWidth={w + 2.5} />
                <path d={g.silueta} fill={`var(--dno-${i + 1})`} stroke={`var(--dno-${i + 1})`} strokeWidth={w} />
              </g>
            ))}
          </g>
          {g.koryta.filter((k) => k.vid === "rakav").map((k) => (
            <path key={k.kluch} d={k.put} fill={`url(#${id}${k.kluch})`} />
          ))}
          {g.koryta.filter((k) => k.vid !== "rakav").map((k) => {
            const boya = `url(#${id}${k.vid === "iztochnik" ? k.kluch : "g"})`;
            return <path key={k.kluch} d={k.put} fill={boya} stroke={k.vid === "iztochnik" ? undefined : boya} strokeWidth=".6" />;
          })}
          <g fill="none" stroke="var(--reka-struya)">
            {g.koryta.flatMap((k) => {
              const m = Math.min(6, Math.floor(k.debelina / 12));
              return Array.from({ length: m }, (_, i) => <path key={`${k.kluch}${i}`} d={struya(k, (i + 1) / (m + 1))} />);
            })}
          </g>
          {g.suho.length ? <polyline points={g.suho.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--viz-os)" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" /> : null}
          {g.rakavi.map((r) => (
            <g key={r.stapka} className="reka-savezdie" style={{ "--c": r.tesnina ? "var(--viz-trevoga)" : cvyatNaStapka(r.stapka, n) } as CSSProperties}>
              {r.ezero.tochki.map((t, i) => (
                <circle key={i} cx={t[0]} cy={t[1]} r={r.ezero.rt} />
              ))}
            </g>
          ))}
          {g.krai ? (
            <g className="reka-krai">
              <circle cx={g.krai.x} cy={g.krai.y} r={g.krai.r} />
              {g.krai.tochki.map((t, i) => (
                <circle key={i} className="t" cx={t[0]} cy={t[1]} r={g.krai!.rt} />
              ))}
            </g>
          ) : null}
          {g.stapki.map((s) => (s.cherta ? <line key={s.kluch} className="reka-cherta" x1={s.cherta[0][0]} y1={s.cherta[0][1]} x2={s.cherta[1][0]} y2={s.cherta[1][1]} data-suho={s.broi === 0 || undefined} /> : null))}
        </svg>
        <canvas ref={platno} aria-hidden="true" />
        {g.iztochnici.map((z) =>
          leg ? (
            <Nadpis key={z.kluch} klas="reka-izt" stil={{ top: z.y, width: px(z.x - 10) }} etiket={`${z.dalgo ?? z.ime}: ${z.broi}`} podskazka={z.dalgo} href={z.href}>
              <span>{z.ime}</span> <b>{chislo(z.broi)}</b>
            </Nadpis>
          ) : (
            <b key={z.kluch} className="reka-izt-broi" style={{ left: px(z.x) }} aria-hidden>
              {chislo(z.broi)}
            </b>
          ),
        )}
        {g.stapki.map((s) => {
          const pobira = s.pod ? s.pod.length * 7.1 <= s.shirina : dalgi;
          const poyasnenie = pobira ? (s.pod ?? s.dyal) : s.dyalKratak;
          const pal = `${chislo(s.broi)} ${s.imeVid}`;
          return (
            <Nadpis
              key={s.kluch}
              klas="reka-stapka"
              stil={{ left: px(s.x), top: s.y, width: s.shirina }}
              etiket={[pal, s.dyal, s.pod].filter(Boolean).join(", ")}
              href={s.href}
              naOtvori={s.hora?.length ? () => pokazhi({ zaglavie: s.zaglavie ?? pal, chislo: s.zaglavie ? chislo(s.broi) : undefined, opisanie: [s.dyal, s.pod].filter(Boolean).join(", ") || undefined, hora: s.hora ?? [], obshto: s.broi, href: s.href }) : undefined}
              data={{ "data-nula": s.broi === 0 ? "" : undefined }}
            >
              <b>{chislo(s.broi)}</b>
              <span>{s.imeVid}</span>
              {poyasnenie ? <small title={pobira ? undefined : (s.pod ?? s.dyal ?? undefined)}>{poyasnenie}</small> : null}
            </Nadpis>
          );
        })}
        {g.rakavi.map((r) => (
          <Nadpis
            key={r.stapka}
            klas="reka-rakav"
            stil={{ left: px(r.x), top: r.ezero.y - r.ezero.r - 4, paddingTop: r.y - r.ezero.y + r.ezero.r + 4, minWidth: Math.max(leg && r.tesnina ? 136 : 88, r.ezero.r * 2 + 8) }}
            etiket={`${r.broi} ${r.ime}${r.tesnina ? `, ${r.tesnina.toLocaleLowerCase("bg")}` : ""}`}
            href={r.href}
            naOtvori={r.hora?.length ? () => pokazhi({ zaglavie: poNaGolyamo(r.ime), chislo: chislo(r.broi), opisanie: `Спрели след „${g.stapki[r.stapka].zaglavie ?? g.stapki[r.stapka].ime}“ и още чакат следващата стъпка.`, hora: r.hora ?? [], obshto: r.broi, href: r.href, trevoga: Boolean(r.tesnina) }) : undefined}
          >
            <b>{chislo(r.broi)}</b>
            <span>{r.ime}</span>
            {r.tesnina ? <em>{r.tesnina}</em> : null}
          </Nadpis>
        ))}
      </div>
    </div>
  ) : (
    <p className="viz-prazno reka-prazna">{prazno}</p>
  );

  return (
    <VizRamka
      zaglavie={zaglavie}
      pod={pod}
      tablica={imaVoda || danni.pari ? tablicaNaRekata(danni) : undefined}
      className={className}
      deistvie={
        <div className="reka-deistviya">
          {deistvie}
          {imaVoda ? (
            <button type="button" className="reka-spri" onClick={() => zapomni(!spryano)}>
              {spryano ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
              {spryano ? "Пусни течението" : "Спри течението"}
            </button>
          ) : null}
        </div>
      }
    >
      <div className="reka">
        <div className="reka-red" data-pari={danni.pari ? "" : undefined}>
          {reka}
          {danni.pari ? <RekaPariPole pari={danni.pari} id={id} /> : null}
        </div>
      </div>
      {otv ? (
        <Chekmedzhe
          otvoreno={vidimo}
          naZatvori={() => setVidimo(false)}
          zaglavie={otv.zaglavie}
          chislo={otv.chislo}
          opisanie={otv.opisanie}
          trevoga={otv.trevoga}
          dolu={otv.href ? <Link href={otv.href} prefetch={false} className="chekm-vsichki">Отвори целия списък</Link> : undefined}
        >
          <SpisakHora hora={otv.hora} obshto={otv.obshto} />
        </Chekmedzhe>
      ) : null}
    </VizRamka>
  );
}
