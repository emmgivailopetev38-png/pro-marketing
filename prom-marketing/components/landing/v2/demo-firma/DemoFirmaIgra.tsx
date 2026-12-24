"use client";
/* ---------------------------------------------------------------------------
   Играта на живото демо: полето, браншовете, ходът на разговора и бутонът.
   • Сървърът рисува КРАЙНОТО състояние (без JS и при prefers-reduced-motion се
     вижда всичко). Щом страницата оживее, сцената се връща в началото извън
     кадър и тръгва, когато телефонът влезе в кадър.
   • Всички реплики и плочки са в HTML през цялото време и само се показват,
     затова височината не мърда.
   • Името на фирмата стои на екрана и в sessionStorage. В track() и в адреса
     не влиза; ph-no-capture го пази и от записа на екрана.
--------------------------------------------------------------------------- */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { track } from "@/lib/analytics/track";
import { openBookingPopup } from "@/lib/cal/embed";
import { bookingAdres, DEMO_BRANSHOVE, DEMO_FIRMA_KLUCH, PRIZIV, type DemoBransh } from "@/lib/site/priziv";
import { chistoIme, IME_MAX, KRAI, SCENARII, STAPKI } from "@/lib/site/primeren-razgovor";
import { nb } from "@/lib/site/tipografia";
import { Telefon } from "./Telefon";
import { Plochki } from "./Plochki";
import { Vrazki } from "./Vrazki";
import st from "./demo-firma.module.css";

const BRANSHOVE = Object.entries(DEMO_BRANSHOVE) as [DemoBransh, string][];

const spokoino = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function DemoFirmaIgra({ children }: { children: ReactNode }) {
  const [bransh, setBransh] = useState<DemoBransh>("salon");
  /** Сам ли е избрал бранша: „салон“ е само примерът, с който тръгва сцената. */
  const [izbran, setIzbran] = useState(false);
  const [pole, setPole] = useState("");
  const [stapka, setStapka] = useState(KRAI);
  const [vidimo, setVidimo] = useState(false);
  const [pauza, setPauza] = useState(false);

  const scena = useRef<HTMLDivElement>(null);
  const telefon = useRef<HTMLDivElement>(null);
  const tablo = useRef<HTMLDivElement>(null);
  const izchakai = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const imeOtcheteno = useRef(false);

  const ime = chistoIme(pole);
  const sc = SCENARII[bransh];
  const sega = STAPKI[stapka];
  const vHod = stapka < KRAI;

  const otnachalo = useCallback(() => {
    clearTimeout(izchakai.current);
    setPauza(false);
    setStapka(spokoino() ? KRAI : 0);
  }, []);

  /* Тръгва, щом телефонът влезе в кадър; спира, когато и той, и плочките са извън. */
  useEffect(() => {
    const t = telefon.current;
    const p = tablo.current;
    if (!t || !p) return;
    let parvi = true;
    let zapochnato = false;
    const vKadar = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (zapisi) => {
        if (parvi) {
          parvi = false;
          if (!spokoino()) setStapka(0);
          try {
            const pazeno = chistoIme(sessionStorage.getItem(DEMO_FIRMA_KLUCH) ?? "");
            if (pazeno) setPole((sega) => sega || pazeno);
          } catch {
            /* частен режим */
          }
        }
        for (const z of zapisi) vKadar.set(z.target, z.intersectionRatio >= (z.target === t ? 0.35 : 0.2));
        if (vKadar.get(t)) zapochnato = true;
        setVidimo(zapochnato && [...vKadar.values()].some(Boolean));
      },
      { threshold: [0, 0.2, 0.35] },
    );
    io.observe(t);
    io.observe(p);
    return () => io.disconnect();
  }, []);

  /* Ходът: всяка стъпка чака своето време и вика следващата. */
  useEffect(() => {
    if (!vidimo || pauza || stapka >= KRAI) return;
    const t = setTimeout(() => setStapka((s) => Math.min(s + 1, KRAI)), STAPKI[stapka].ms);
    return () => clearTimeout(t);
  }, [vidimo, pauza, stapka]);

  useEffect(() => () => clearTimeout(izchakai.current), []);

  function smeniIme(v: string) {
    const novo = v.slice(0, IME_MAX);
    const chisto = chistoIme(novo);
    setPole(novo);
    try {
      if (chisto) sessionStorage.setItem(DEMO_FIRMA_KLUCH, chisto);
      else sessionStorage.removeItem(DEMO_FIRMA_KLUCH);
    } catch {
      /* частен режим: името остава само на екрана */
    }
    if (chisto === ime) return;
    clearTimeout(izchakai.current);
    izchakai.current = setTimeout(() => {
      otnachalo();
      if (chisto && !imeOtcheteno.current) {
        imeOtcheteno.current = true;
        track("demo_firma_ime");
      }
    }, 700);
  }

  /* На телефон разговорът е под екрана: след избора слизаме до него, за да се види, че тръгва. */
  function kamTelefona() {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    telefon.current?.scrollIntoView({ block: "start", behavior: spokoino() ? "instant" : "smooth" });
  }

  function smeniBransh(b: DemoBransh) {
    setIzbran(true);
    kamTelefona();
    if (b === bransh) return;
    setBransh(b);
    otnachalo();
    track("demo_firma_bransh", { bransh: b });
  }

  const spryano = pauza || !vidimo;

  return (
    <div ref={scena} className={st.scena} data-spryano={spryano || undefined}>
      <div className={st.glava}>{children}</div>

      <div className={st.izbor}>
        <div>
          <label htmlFor="demo-firma-ime" className={st.etiket}>
            Как се казва фирмата ти?
          </label>
          <input
            id="demo-firma-ime"
            className={`${st.pole} ph-no-capture`}
            type="text"
            value={pole}
            maxLength={IME_MAX}
            autoComplete="off"
            enterKeyHint="done"
            placeholder={`Например ${sc.primer}`}
            onChange={(e) => smeniIme(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.currentTarget.blur();
              kamTelefona();
            }}
          />
        </div>
        <div role="group" aria-labelledby="demo-firma-b">
          <p id="demo-firma-b" className={st.etiket}>
            С какво се занимаваш?
          </p>
          <div className={st.branshove}>
            {BRANSHOVE.map(([k, etiket]) => (
              <button
                key={k}
                type="button"
                className={st.bransh}
                aria-pressed={k === bransh}
                onClick={() => smeniBransh(k)}
              >
                {etiket}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={st.telefonKol}>
        <p className="sr-only" role="status">
          Примерен разговор: {DEMO_BRANSHOVE[bransh]}
        </p>
        <div ref={telefon} className={st.telefonObvivka}>
          <Telefon sc={sc} ime={ime} sega={sega} />
        </div>
        <div className={st.upravlenie}>
          <button
            type="button"
            className={st.malak}
            onClick={() => {
              track("demo_firma_pusni_pak");
              clearTimeout(izchakai.current);
              setPauza(false);
              setStapka(0);
            }}
          >
            <RotateCcw size={18} aria-hidden /> Пусни пак
          </button>
          <button
            type="button"
            className={`${st.malak} ${st.kragal}`}
            aria-label={pauza ? "Продължи разговора" : "Спри разговора на пауза"}
            // aria-disabled, за да не се губи фокусът, когато разговорът свърши
            aria-disabled={!vHod || undefined}
            onClick={() => {
              if (vHod) setPauza((p) => !p);
            }}
          >
            {pauza ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
          </button>
        </div>
      </div>

      <div ref={tablo} className={st.tablo}>
        <Plochki sc={sc} svetyat={sega.plochki} />
      </div>

      <div className={st.priziv}>
        <button
          type="button"
          className={`pm-btn ${st.buton}`}
          onClick={() => {
            track("cta_clicked", { location: "demo_firma", target: "booking", bransh: izbran ? bransh : null });
            openBookingPopup(bookingAdres(izbran ? bransh : null));
          }}
        >
          {PRIZIV.butonDemo}
        </button>
        <p className={st.podButon}>
          {nb("Първо е безплатната консултация. После правим демото, а накрая пробваш системата в тестов период.")}
        </p>
      </div>

      <Vrazki scena={scena} svetyat={sega.plochki} kluch={`${bransh}|${ime}`} />
    </div>
  );
}
