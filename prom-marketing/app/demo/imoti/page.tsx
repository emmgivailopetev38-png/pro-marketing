import type { Metadata, Viewport } from "next";
import st from "./imoti.module.css";
import { withSocial } from "@/lib/seo/social";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/**
 * Витрината с анонимните демота за собственик на сгради, апартаменти и хотел.
 * Един линк за имейл. Всички демота отдолу са с примерни данни. Не влиза в индекса.
 */

const TITLE = "AI за сгради, апартаменти и хотел · 4 демота · ProMarketing";
const DESCRIPTION =
  "Апартаментът в 3D преди продажбата, вход за купувача, обявите във Facebook групите и хотел с AI рецепция. Демота с примерни данни.";
const URL_PATH = "/demo/imoti";
const TEL = "+359877399963";
const SRESHTA = "https://promarketing.pw/sreshta";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_PATH },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: { type: "website", locale: "bg_BG", url: URL_PATH, siteName: "ProMarketing", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
});

export const viewport: Viewport = { themeColor: "#f6f5f2", colorScheme: "light" };

type Karta = {
  id: string;
  ime: string;
  zaKogo: string;
  tekst: string;
  href: string;
  vtori?: { tekst: string; href: string };
  etiket?: string;
};

const KARTI: Karta[] = [
  {
    id: "3d",
    ime: "Апартаментът в 3D",
    zaKogo: "купувачът и офисът",
    tekst:
      "Даваш размерите на апартамента. AI агентът го обзавежда в 3 варианта, купувачът се разхожда вътре и вижда сметка за довършването.",
    href: "/demo/imoti/apartament",
  },
  {
    id: "kupuvach",
    ime: "Вход за купувача",
    zaKogo: "купувачът, от телефона си",
    tekst:
      "Купувачът отговаря сам на около 50 въпроса за довършването, вечерта от дивана. Ти получаваш готов бриф, подреден по стаи.",
    href: "/demo/imoti/kupuvach",
  },
  {
    id: "obyavi",
    ime: "Обявите във Facebook групите",
    zaKogo: "ти и офисът",
    tekst:
      "AI качва обявите в 10–15 групи, подновява ги през ден и отговаря на първите въпроси. Сериозните купувачи звънят направо на теб.",
    href: "/demo/imoti/obyavi",
  },
  {
    id: "hotel",
    ime: "Хотелът: сайт с 3D зали и AI рецепция",
    zaKogo: "гостът и екипът ти",
    tekst:
      "Гостът влиза в залата от телефона и праща заявка. AI рецепцията вдига в 23:40, докато рецепцията е заета, и записва запитването.",
    href: "/demo/imoti/hotel",
    vtori: { tekst: "AI рецепцията отделно →", href: "/demo/imoti/hotel/recepcia" },
    etiket: "🤖 AI глас · примерен разговор",
  },
];

function Ilustracia({ id }: { id: string }) {
  if (id === "3d")
    return (
      <svg viewBox="0 0 240 150" className={st.ilu} aria-hidden="true">
        <rect x="20" y="20" width="200" height="110" rx="4" fill="#fbfaf7" stroke="#24272b" strokeWidth="5" />
        <path d="M110 20v62M20 82h90M150 82v48M110 82h40" stroke="#24272b" strokeWidth="4" fill="none" />
        <rect x="34" y="36" width="52" height="30" rx="5" fill="#dcc7a3" />
        <rect x="124" y="34" width="80" height="34" rx="6" fill="#8fb3a6" />
        <rect x="160" y="92" width="48" height="26" rx="4" fill="#cdd3d1" />
        <circle cx="62" cy="106" r="12" fill="#1c4739" />
      </svg>
    );
  if (id === "kupuvach")
    return (
      <svg viewBox="0 0 240 150" className={st.ilu} aria-hidden="true">
        <rect x="80" y="8" width="80" height="136" rx="14" fill="#141414" />
        <rect x="87" y="18" width="66" height="116" rx="8" fill="#f7f4ef" />
        <rect x="94" y="30" width="52" height="8" rx="4" fill="#141414" />
        <rect x="94" y="48" width="52" height="16" rx="8" fill="#fff" stroke="#cdc3b0" strokeWidth="2" />
        <rect x="94" y="70" width="52" height="16" rx="8" fill="#141414" />
        <rect x="94" y="92" width="52" height="16" rx="8" fill="#fff" stroke="#cdc3b0" strokeWidth="2" />
        <rect x="170" y="50" width="56" height="70" rx="4" fill="#fffdf9" stroke="#b08a5a" strokeWidth="3" />
        <path d="M178 66h40M178 78h32M178 90h40M178 102h24" stroke="#b08a5a" strokeWidth="3" />
      </svg>
    );
  if (id === "obyavi")
    return (
      <svg viewBox="0 0 240 150" className={st.ilu} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${30 + i * 22} ${16 + i * 16})`}>
            <rect width="140" height="92" rx="10" fill="#fff" stroke="#d9ddd3" strokeWidth="2" />
            <circle cx="16" cy="16" r="8" fill="#1f5c45" />
            <rect x="30" y="11" width="60" height="9" rx="4" fill="#cfd5cb" />
            <rect x="12" y="34" width="116" height="44" rx="6" fill={i === 2 ? "#8fb3a6" : "#e9ece5"} />
          </g>
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 240 150" className={st.ilu} aria-hidden="true">
      <rect x="60" y="14" width="120" height="58" rx="4" fill="#fbfaf7" stroke="#12392c" strokeWidth="5" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3, 4, 5].map((c) => (
          <rect key={`${r}-${c}`} x={36 + c * 30 - r * 4} y={86 + r * 20} width={20 + r * 3} height="14" rx="4" fill="#12392c" opacity={0.65 + r * 0.15} />
        )),
      )}
      <circle cx="208" cy="30" r="14" fill="#d6a548" />
    </svg>
  );
}

export default function ImotiVitrina() {
  return (
    <div className={st.koren}>
      <style>{"html,body{background:#f6f5f2;color-scheme:light}"}</style>
      <header className={st.hero}>
        <div className={st.obvivka}>
          <DemoDiorama tema="kvartal" kade="desktop" className={dk.plava} />
          <p className={st.nad}>За собственик на сгради, апартаменти и хотел</p>
          <h1 className={st.h1}>Купувачът вижда апартамента си обзаведен, преди да подпише. Хотелът вдига телефона и в 23:40.</h1>
          <DemoDiorama tema="kvartal" kade="telefon" className={dk.podH1} />
          <p className={st.pod}>
            4 демота с примерни данни. Отваряш ги от телефона и минаваш през тях като купувач или като собственик.
          </p>
          <div className={dk.sled} />
        </div>
      </header>

      <main className={st.obvivka}>
        <ul className={st.karti}>
          {KARTI.map((k, i) => (
            <li key={k.id} className={st.karta}>
              <a href={k.href} className={st.kartaSnimka} tabIndex={-1} aria-hidden="true">
                <Ilustracia id={k.id} />
              </a>
              <div className={st.kartaTyalo}>
                <p className={st.nomer}>Демо {i + 1}</p>
                <h2 className={st.kartaIme}>{k.ime}</h2>
                <p className={st.zaKogo}>
                  <span>За кого:</span> {k.zaKogo}
                </p>
                <p className={st.kartaTekst}>{k.tekst}</p>
                {k.etiket ? <p className={st.etiket}>{k.etiket}</p> : null}
                <div className={st.butoni}>
                  <a href={k.href} className={`${st.btn} ${st.btnGlaven}`}>
                    ▶︎ Отвори демото
                  </a>
                  {k.vtori ? (
                    <a href={k.vtori.href} className={`${st.btn} ${st.btnVtori}`}>
                      {k.vtori.tekst}
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <p className={st.primerno}>
          Всичко е примерно: сградите, апартаментите, цените и клиентите са измислени. В системата влизат твоите.
        </p>

        <section className={st.krai} aria-labelledby="krai-z">
          <h2 id="krai-z" className={st.kraiZ}>
            Искаш да го видиш с твоите сгради и хотела?
          </h2>
          <p className={st.kraiTekst}>Ивайло ще ти го покаже с твоите апартаменти, обяви и стаи.</p>
          <div className={st.butoni}>
            <a href={`tel:${TEL}`} className={`${st.btn} ${st.btnBjal}`}>
              <span>
                📞 Обади се на Ивайло <span className="hidden sm:inline">· </span>
                <span className="whitespace-nowrap">0877 399 963</span>
              </span>
            </a>
            <a href={SRESHTA} className={`${st.btn} ${st.btnKontur}`} target="_blank" rel="noopener noreferrer">
              📅 Запиши час за разговор
            </a>
          </div>
        </section>
      </main>

      <footer className={st.dolu}>
        <div className={st.obvivka}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</div>
      </footer>
    </div>
  );
}
