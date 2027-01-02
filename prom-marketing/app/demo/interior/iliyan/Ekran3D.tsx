"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DRUGI_STILOVE, STAI_BUTONI, VARIANTI, variant as nameriVariant } from "./danni";
import { PLAY, type Demo } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import Scena3DLazy from "./Scena3DLazy";
import st from "./interior.module.css";

/* Екранът „3D разходка“. Остава монтиран и когато човекът е на друг екран
   (скрит встрани), за да не се строи сцената наново и листът за брокера да
   може да вземе кадри от нея. */

type FsEl = HTMLDivElement & { webkitRequestFullscreen?: () => void };
type FsDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void;
};

type Cyal = "ne" | "api" | "css";

export function Ekran3D({ d, skrit }: { d: Demo; skrit: boolean }) {
  const obvivka = useRef<HTMLDivElement>(null);
  const zatvori = useRef<HTMLButtonElement>(null);
  const [cyal, setCyal] = useState<Cyal>("ne");
  const [bavno, setBavno] = useState(false);
  const [dobaveni, setDobaveni] = useState(0);
  // Първото, което вижда в 3D, е по неговите рендери; вариантите са един бутон встрани.
  const [klasika, setKlasika] = useState(true);

  const { setStatus, setVideo, setApi } = d;
  const priGotovo = useCallback(() => setStatus("gotovo"), [setStatus]);
  const priGreshka = useCallback(() => setStatus("greshka"), [setStatus]);
  const priKraiNaVideoto = useCallback(() => setVideo("spryano"), [setVideo]);

  const v = nameriVariant(d.vhod.variant);
  const zarezhda = d.status === "zarezhda";
  const stsena = d.status === "zarezhda" || d.status === "gotovo";

  // На бавен интернет: след 12 s едно спокойно изречение под скелета.
  useEffect(() => {
    if (!zarezhda) return;
    const t = window.setTimeout(() => setBavno(true), 12000);
    return () => {
      window.clearTimeout(t);
      setBavno(false);
    };
  }, [zarezhda]);

  // Истинският цял екран (Fullscreen API): следим кога браузърът го пусне.
  useEffect(() => {
    const promyana = () => {
      const doc = document as FsDoc;
      const el = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      setCyal((c) =>
        el && el === obvivka.current ? "api" : c === "api" ? "ne" : c,
      );
    };
    document.addEventListener("fullscreenchange", promyana);
    document.addEventListener("webkitfullscreenchange", promyana);
    return () => {
      document.removeEventListener("fullscreenchange", promyana);
      document.removeEventListener("webkitfullscreenchange", promyana);
    };
  }, []);

  // Резервният цял екран (CSS): страницата не се скролва, Esc затваря.
  useEffect(() => {
    if (cyal !== "css") return;
    const html = document.documentElement;
    const predi = html.style.overflow;
    html.style.overflow = "hidden";
    zatvori.current?.focus();
    const klavish = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCyal("ne");
    };
    window.addEventListener("keydown", klavish);
    return () => {
      html.style.overflow = predi;
      window.removeEventListener("keydown", klavish);
    };
  }, [cyal]);

  const naCyalEkran = () => {
    const el = obvivka.current as FsEl | null;
    const doc = document as FsDoc;
    if (!el) return;
    if (typeof el.requestFullscreen === "function" && document.fullscreenEnabled) {
      el.requestFullscreen().catch(() => setCyal("css"));
    } else if (el.webkitRequestFullscreen && doc.webkitFullscreenEnabled) {
      el.webkitRequestFullscreen();
    } else {
      setCyal("css");
    }
  };

  const izlez = () => {
    if (cyal === "api") {
      const doc = document as FsDoc;
      if (document.exitFullscreen) document.exitFullscreen().catch(() => setCyal("ne"));
      else doc.webkitExitFullscreen?.();
    } else {
      setCyal("ne");
    }
  };

  const snimai = () => {
    if (d.snimai()) setDobaveni((n) => n + 1);
  };

  const butoniStai = (
    <div className={st.stai} role="group" aria-label="Отиди в стая">
      {STAI_BUTONI.map((s) => (
        <button
          key={s.id}
          type="button"
          className={st.chip}
          data-akt={d.cel?.staia === s.id ? "1" : undefined}
          onClick={() => d.letiDo(s.id)}
        >
          {s.ime}
        </button>
      ))}
    </div>
  );

  return (
    <div
      className={`${st.ekran3d} ${skrit ? st.skritEkran : ""}`}
      aria-hidden={skrit || undefined}
      inert={skrit}
    >
      <div
        ref={obvivka}
        id="platno"
        className={st.platno}
        data-cyal={cyal !== "ne" ? cyal : undefined}
        role="region"
        aria-label="3D разходка из къщата по твоя чертеж"
      >
        {d.status === "chaka" ? (
          <div className={st.pregled}>
            <PlanSvg
              proekt={d.proekt}
              zaglavie="План по твоя чертеж"
              dekorativno
              className={st.pregledPlan}
            />
            <div className={st.pregledSreda}>
              <button
                type="button"
                className={`${st.btn} ${st.btnGlaven}`}
                onClick={d.zapochni3d}
              >
                {PLAY} Влез в къщата
              </button>
              <p>3D разходка в браузъра · по рендерите, които прати</p>
            </div>
          </div>
        ) : null}

        {stsena ? (
          <Scena3DLazy
            proekt={d.proekt}
            rezhim={d.rezhim}
            cel={d.cel}
            razmeri={d.razmeri}
            video={d.video}
            onVideoKrai={priKraiNaVideoto}
            onGotovo={priGotovo}
            onGreshka={priGreshka}
            onApi={setApi}
            className={st.scena}
            stil={klasika ? "klasika" : d.vhod.variant}
          />
        ) : null}

        {zarezhda ? (
          <div className={st.skelet} role="status">
            <span className={st.skeletKarkas} aria-hidden="true" />
            <p>Строя къщата по чертежа…</p>
            {bavno ? (
              <p className={st.skeletPod}>
                Още малко. При по-бавен интернет отнема до 30 секунди.
              </p>
            ) : null}
          </div>
        ) : null}

        {d.status === "greshka" ? (
          <div className={st.greshka}>
            <PlanSvg
              proekt={d.proekt}
              zaglavie="План по чертежа в мащаб, с размерите на банята"
              razmeri
              grupaKoti="banya"
              className={st.greshkaPlan}
            />
            <p role="alert">
              Разходката не тръгна на този браузър. Отвори линка в Chrome или
              Safari.
            </p>
          </div>
        ) : null}

        {cyal !== "ne" ? (
          <div className={st.cyalLenta}>
            {butoniStai}
            <button
              ref={zatvori}
              type="button"
              className={`${st.chip} ${st.chipTamen}`}
              onClick={izlez}
            >
              ✕ Затвори
            </button>
          </div>
        ) : null}
      </div>

      <div className={st.kontroli}>
        <div className={st.red3d}>
          <button
            type="button"
            className={st.chip}
            aria-pressed={klasika}
            onClick={() => setKlasika((k) => !k)}
          >
            🏡 Топла класика
          </button>
          <p className={st.dreben} aria-live="polite">
            {klasika
              ? `3D-то е по рендерите, които прати. Сметката е за вариант ${v.id}.`
              : `3D-то показва вариант ${v.id} „${v.ime}“.`}
          </p>
        </div>
        <div className={st.varianti} role="group" aria-label="Вариант">
          {VARIANTI.map((x) => (
            <button
              key={x.id}
              type="button"
              className={st.variantBtn}
              aria-pressed={d.vhod.variant === x.id}
              onClick={() => {
                d.promeni({ variant: x.id });
                setKlasika(false);
              }}
            >
              <span className={st.mostra} aria-hidden="true">
                {x.mostra.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              <span className={st.variantIme}>
                <b>{x.id}</b> {x.ime}
              </span>
            </button>
          ))}
        </div>
        <p className={st.dreben} aria-live="polite">
          {v.tablo ? `„${v.ime}“ е сглобен по таблото ти ${v.tablo}. ` : ""}
          Още {DRUGI_STILOVE.length} стила от твоите табла влизат в системата:{" "}
          {DRUGI_STILOVE.join(", ")}.
        </p>

        {stsena ? (
          <>
            <div className={st.red3d}>
              <div className={st.segment} role="group" aria-label="Изглед">
                <button
                  type="button"
                  aria-pressed={d.rezhim === "otgore"}
                  onClick={() => d.setRezhim("otgore")}
                >
                  Отгоре
                </button>
                <button
                  type="button"
                  aria-pressed={d.rezhim === "razhodka"}
                  onClick={() => d.setRezhim("razhodka")}
                >
                  Разходка
                </button>
              </div>
              {butoniStai}
            </div>

            <div className={st.red3d}>
              <button
                type="button"
                className={st.chip}
                aria-pressed={d.razmeri}
                onClick={() => d.setRazmeri(!d.razmeri)}
              >
                📏 Размери
              </button>
              <button
                type="button"
                className={st.chip}
                onClick={snimai}
                disabled={!d.api}
              >
                📸 Снимка
              </button>
              {d.video === "spryano" ? (
                <button
                  type="button"
                  className={st.chip}
                  onClick={() => d.setVideo("varvi")}
                  disabled={d.status !== "gotovo"}
                >
                  {PLAY} Видео разходка
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className={st.chip}
                    data-akt="1"
                    onClick={() =>
                      d.setVideo(d.video === "varvi" ? "pauza" : "varvi")
                    }
                  >
                    {d.video === "varvi" ? "⏸ Пауза" : `${PLAY} Продължи`}
                  </button>
                  <button
                    type="button"
                    className={st.chip}
                    onClick={() => d.setVideo("spryano")}
                  >
                    ■ Спри
                  </button>
                </>
              )}
              <button type="button" className={st.chip} onClick={naCyalEkran}>
                ⤢ На цял екран
              </button>
            </div>

            <p className={st.podskazka}>
              {d.rezhim === "razhodka"
                ? "Плъзни по картината, за да се огледаш. Докосни кръгче на пода, за да отидеш там, или мебел, за да я видиш отблизо."
                : "Плъзни, за да завъртиш къщата. Бутоните със стаите те водят вътре."}
            </p>
          </>
        ) : null}

        <div className={st.zaDizainera}>
          <h4>За дизайнера: {v.zaDizainera.length} неща за решаване</h4>
          <ul>
            {v.zaDizainera.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>

        <section className={st.snimki} aria-labelledby="snimki-z">
          <h4 id="snimki-z">
            Снимки за клиента <span>{d.snimki.length} от 6</span>
          </h4>
          {d.snimki.length === 0 ? (
            <p className={st.dreben}>
              Натисни „📸 Снимка“. Кадърът идва тук и после отива в листа за
              брокера.
            </p>
          ) : (
            <ul className={st.snimkiLenta}>
              {d.snimki.map((s, i) => (
                <li key={s.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.src}
                    alt={`Снимка ${i + 1} от разходката, вариант ${s.variant}`}
                  />
                </li>
              ))}
            </ul>
          )}
          <p className={st.skrito} aria-live="polite">
            {dobaveni > 0 ? `Снимката е добавена. Снимки: ${d.snimki.length} от 6.` : ""}
          </p>
        </section>
      </div>
    </div>
  );
}
