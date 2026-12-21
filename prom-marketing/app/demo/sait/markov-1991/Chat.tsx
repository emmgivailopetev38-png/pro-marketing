"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import st from "./chat.module.css";
import { DOSTAVKA, KONTAKT, OBEKTI, evro } from "./danni";
import { PK, cenaPaket, dobaviKarta, dobaviPaket, useKolichka } from "./sklad";
import { AiTochka } from "./AiTochka";

type Deistvie = { tekst: string; pravi?: () => void; href?: string };
type Sabshtenie = { ot: "ai" | "az"; t: ReactNode; deistviya?: Deistvie[] };

const VAPROSI = ["Какво да взема за скара за 8 души?", "Колко струва доставката?", "Къде е караваната в София?", "Отворено ли е сега?", "Искам ишлеме 50 кг", "Подарък до 50 €"];

function chasSofia() {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
}

/** Отговорите са с истинските данни от сайта им; цените на кутиите са с примерна отстъпка. */
function otgovor(v: string): Sabshtenie {
  const s = v.toLowerCase();
  if (/човек|оператор|мирослав|обади/.test(s))
    return { ot: "ai", t: `Свързвам те с Мирослав от търговския отдел · ${KONTAKT.miroslav.tel}`, deistviya: [{ tekst: "Обади се на Мирослав", href: KONTAKT.miroslav.href }] };
  if (/скар|8 души|кебап/.test(s)) {
    const c = cenaPaket(PK.skara8);
    return {
      ot: "ai",
      t: `За 8 души има кутия за скара: 2 тарелки кебапчета, 2 тарелки кюфтета, кърначе, 1 кг сурова наденица и 1,5 кг свински врат. ${evro(c.nova)} вместо ${evro(c.stara)} (отстъпката е примерна).`,
      deistviya: [{ tekst: "Добави кутията в количката", pravi: () => dobaviPaket("skara8") }],
    };
  }
  if (/достав|куриер|еконт|спиди|колко струва/.test(s))
    return { ot: "ai", t: `С Еконт или Спиди доставката е ${evro(DOSTAVKA.cena)} за поръчка, а над ${evro(DOSTAVKA.bezplatnaNad)} е безплатна. Пристига за 1–2 работни дни и плащаш при получаване. От караваните в София и Благово я взимаш без доставка.` };
  if (/каравана|софия|благово/.test(s)) {
    const sofia = OBEKTI.find((x) => x.id === "sofia")!;
    return { ot: "ai", t: "Караваната в София работи всеки ден 08:00–20:00. Там взимаш и онлайн поръчката си и плащаш на място.", deistviya: [{ tekst: "Упътване", href: sofia.uput }] };
  }
  if (/отворен|работно|часа|сега/.test(s)) {
    const ch = chasSofia();
    const h = Number(ch.split(":")[0]);
    const otv = h >= 8 && h < 20;
    return { ot: "ai", t: `В София е ${ch}. Магазинът в Студено буче и караваните работят всеки ден 8:00–20:00, ${otv ? "така че сега е отворено" : "така че сега е затворено и отваряме в 8:00"}. По празници се обади, преди да тръгнеш.` };
  }
  if (/ишлеме|рецепт|50 кг/.test(s))
    return {
      ot: "ai",
      t: `Ишлеме правим от 30 кг от артикул, така че 50 кг става. Ако е само свинско, месото излиза около ${evro(50 * 6.14)} (6,14 €/кг). Крайната сума я потвърждава Мирослав по телефона.`,
      deistviya: [{ tekst: "Обади се на Мирослав", href: KONTAKT.miroslav.href }, { tekst: "Сметни го сам", href: "#ishleme" }],
    };
  if (/подар/.test(s)) {
    const c = cenaPaket(PK.severozapad);
    return {
      ot: "ai",
      t: `Кутия Северозапад е ${evro(c.nova)} (примерна отстъпка): луканка, суджук, петрохан, сушен врат и царска сланина. Има и подаръчна карта за 50 €.`,
      deistviya: [{ tekst: "Добави кутията", pravi: () => dobaviPaket("severozapad") }, { tekst: "Добави карта 50 €", pravi: () => dobaviKarta(50) }],
    };
  }
  return { ot: "ai", t: "В концепцията отговарям на готовите въпроси отдолу. В истинския сайт ще отговарям на всичко за продуктите, цените и доставката." };
}

/** Плаващият чат „💬 Попитай“: готови въпроси, „пише…“, действия, които наистина добавят в количката. */
export function Chat() {
  const { redove } = useKolichka();
  const [otvoren, setOtvoren] = useState(false);
  const [pishe, setPishe] = useState(false);
  const [vhod, setVhod] = useState("");
  const [dobaveno, setDobaveno] = useState("");
  const [sab, setSab] = useState<Sabshtenie[]>([
    { ot: "ai", t: "Здравейте, аз съм AI асистентът на Марков 1991. Питайте ме за продуктите, доставката, караваните или ишлемето." },
  ]);
  const dolu = useRef<HTMLDivElement>(null);
  const tajmer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [vhodVidim, setVhodVidim] = useState(true);

  /* Докато първият екран се вижда, бутонът е скрит, за да не закрива „Влез в месарницата“. */
  useEffect(() => {
    const el = document.getElementById("vhod");
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setVhodVidim(e.isIntersecting && e.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.6, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = dolu.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sab, pishe]);
  useEffect(() => () => {
    if (tajmer.current) clearTimeout(tajmer.current);
  }, []);

  function pitai(v: string) {
    if (!v.trim() || pishe) return;
    setSab((x) => [...x, { ot: "az", t: v }]);
    setPishe(true);
    tajmer.current = setTimeout(() => {
      setPishe(false);
      setSab((x) => [...x, otgovor(v)]);
    }, 650 + Math.min(350, v.length * 8));
  }
  function prati(e: FormEvent) {
    e.preventDefault();
    pitai(vhod);
    setVhod("");
  }

  return (
    <div className={st.chat} data-kolichka={redove.length > 0 || undefined} data-skrit={(vhodVidim && !otvoren) || undefined}>
      {otvoren && (
        <div className={st.prozorec} role="dialog" aria-label="AI асистент на Марков 1991">
          <div className={st.glava}>
            <span>
              <b>🤖 AI асистент</b>
              <small>примерни отговори</small>
            </span>
            <button type="button" onClick={() => setOtvoren(false)} aria-label="Затвори чата">✕</button>
          </div>
          <div ref={dolu} className={st.sabshtenia} aria-live="polite">
            {sab.map((m, i) => (
              <div key={i} className={m.ot === "ai" ? st.ai : st.az}>
                <p>{m.t}</p>
                {m.deistviya && (
                  <div className={st.deistviya}>
                    {m.deistviya.map((d) =>
                      d.href ? (
                        <a key={d.tekst} href={d.href} target={d.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" onClick={() => d.href?.startsWith("#") && setOtvoren(false)}>
                          {d.tekst}
                        </a>
                      ) : (
                        <button key={d.tekst} type="button" onClick={() => { d.pravi?.(); setDobaveno(d.tekst); }}>
                          {d.tekst}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
            ))}
            {pishe && <p className={st.pishe}>пише…</p>}
            {dobaveno && <p className={st.ok} role="status">✓ Готово, виж количката долу</p>}
          </div>
          <div className={st.chipove}>
            {VAPROSI.map((v) => (
              <button key={v} type="button" onClick={() => pitai(v)}>{v}</button>
            ))}
          </div>
          <form className={st.forma} onSubmit={prati}>
            <input value={vhod} onChange={(e) => setVhod(e.target.value)} placeholder="Напиши въпрос" aria-label="Твоят въпрос" />
            <button type="submit">Прати</button>
          </form>
          <button type="button" className={st.chovek} onClick={() => pitai("Искам човек")}>Искам човек</button>
        </div>
      )}
      <div className={st.btnMyasto}>
        <AiTochka etiket="Чат асистент" tekst="Отговаря денонощно за продукти, цени, доставка и караваните, и добавя в количката. Сложното го прехвърля на Мирослав." style={{ bottom: 64, right: 0 }} desno />
        <button type="button" className={st.btn} aria-expanded={otvoren} onClick={() => setOtvoren(!otvoren)}>
          {otvoren ? "✕ Затвори" : "💬 Попитай"}
        </button>
      </div>
    </div>
  );
}
