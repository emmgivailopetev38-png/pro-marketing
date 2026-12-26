/* =====================================================================
   „Картата на AI системата“: шестте услуги като една система. Едно
   запитване тръгва отляво, минава през чатбота или гласовия агент, влиза в
   CRM-а, агентът и автоматизацията го движат, а маркетингът връща нови хора
   в началото. Под всяка услуга има по 2-3 ръководства.

   Сървърен компонент: истински <a href> в HTML, SVG файлове и CSS, без JavaScript.
   Движи се само пунктирът по връзките (без prefers-reduced-motion).

   <KartaSistema aktiven="/ai-crm" />   в стълб: осветява текущата услуга
   <KartaSistema />                     на началната и в други страници
   ===================================================================== */
import Link from "next/link";
import "./karta.css";
import type { Guide } from "@/lib/seo/guides";
import { KUTIYA, type VidIkona } from "./ikoni";
import { rakovodstvaNaKartata } from "./izbor";

type Vazel = { path: string; vid: Exclude<VidIkona, "zapitvane">; ime: string; text: string };

const VAZLI: Record<Vazel["vid"], Vazel> = {
  chatbot: { path: "/ai-chatbot", vid: "chatbot", ime: "AI чатбот", text: "Отговаря на сайта, в Messenger, Instagram и Viber." },
  glasov: { path: "/glasov-ai-agent", vid: "glasov", ime: "Гласов AI агент", text: "Вдига телефона, приема заявката и записва час." },
  crm: { path: "/ai-crm", vid: "crm", ime: "AI CRM система", text: "Пази всеки клиент, всеки разговор и следващата стъпка с него." },
  agenti: { path: "/ai-agenti", vid: "agenti", ime: "AI агенти", text: "Подготвят офертата и пишат на клиента навреме." },
  avtomatizacia: { path: "/ai-avtomatizacia", vid: "avtomatizacia", ime: "AI автоматизация", text: "Движи документите, известията и ръчното преписване." },
  marketing: { path: "/ai-marketing", vid: "marketing", ime: "AI маркетинг", text: "Гледа в CRM-а коя реклама носи клиенти и води още такива хора." },
};

/** Услуга за цялата карта: стои под нея, защото не е стъпка от пътя на запитването. */
const POD_KARTATA = { href: "/kibersigurnost", title: "Киберсигурност и поддръжка" };

/** Украса до заглавието: файл от public/karta/, зарежда се чак когато картата наближи екрана. */
const Kartinka = ({ vid }: { vid: VidIkona }) => (
  // eslint-disable-next-line @next/next/no-img-element -- SVG: next/image няма какво да смали
  <img src={`/karta/${vid}.svg`} alt="" width={KUTIYA.w} height={KUTIYA.h} loading="lazy" decoding="async" className="ks-ikona" />
);

/** Връзка между колоните: линиите се разтягат с картите, дебелината им не. */
const Vrazka = ({ c, d }: { c: string; d: string }) => (
  <svg className={`ks-vrazka ${c}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
    <path d={d} className="ks-pat" />
    <path d={d} className="ks-tok" />
  </svg>
);

export function KartaSistema({
  aktiven,
  className = "",
  zaglavie = "Картата на AI системата",
  uvod = "Едно запитване минава през шест услуги. Всяка работи и сама. Свързани, те си предават клиента една на друга, без някой да преписва на ръка.",
  oshte,
}: {
  aktiven?: string;
  className?: string;
  zaglavie?: string;
  uvod?: string;
  /** Още страници по темата: ред с връзки под картата. */
  oshte?: { href: string; title: string }[];
}) {
  const rakovodstva = rakovodstvaNaKartata((path) => (path === "/ai-crm" || path === "/ai-marketing" ? 3 : 2));
  const drugi = (oshte ?? []).filter((o) => o.href !== POD_KARTATA.href);
  const vazel = (vid: Vazel["vid"]) => {
    const v = VAZLI[vid];
    const tuk = v.path === aktiven;
    return (
      <li className={`ks-vazel ks-${vid}${tuk ? " is-tuk" : ""}`}>
        <Kartinka vid={vid} />
        <div className="ks-tekst">
          <h3>{tuk ? <span aria-current="page">{v.ime}</span> : <Link href={v.path}>{v.ime}</Link>}</h3>
          <p>{v.text}</p>
        </div>
        <Spisak spisak={rakovodstva[v.path]} />
      </li>
    );
  };
  return (
    <section className={`v2-section ks ${className}`} id="karta">
      <div className="v2-wrap">
        <h2 className="v2-title-plain">{zaglavie}</h2>
        <p className="ks-uvod">{uvod}</p>
        <div className="ks-shema">
          <ol className="ks-mreja">
            <li className="ks-vazel ks-nachalo">
              <Kartinka vid="zapitvane" />
              <div className="ks-tekst">
                <h3>Запитването</h3>
                <p>От реклама, от сайта, по телефона или в чата.</p>
              </div>
            </li>
            {vazel("chatbot")}
            {vazel("glasov")}
            {vazel("crm")}
            {vazel("agenti")}
            {vazel("avtomatizacia")}
            {vazel("marketing")}
          </ol>
          <Vrazka c="ks-v1" d="M0 50H50V25H100M50 50V75H100" />
          <Vrazka c="ks-v2" d="M0 25H50V50H100M0 75H50V50" />
          <Vrazka c="ks-v3" d="M0 50H50V25H100M50 50V75H100" />
          <Vrazka c="ks-v4" d="M50 0V100" />
          <Vrazka c="ks-v5" d="M50 100V0" />
        </div>
        {aktiven === POD_KARTATA.href ? null : (
          <p className="ks-oshte">
            Пазим и поддържаме цялата система:
            <Link href={POD_KARTATA.href}>{POD_KARTATA.title}</Link>
          </p>
        )}
        {drugi.length ? (
          <p className="ks-oshte">
            Още по темата:
            {drugi.map((o) => (
              <Link key={o.href} href={o.href}>{o.title}</Link>
            ))}
          </p>
        ) : null}
      </div>
    </section>
  );
}

const Spisak = ({ spisak }: { spisak: Guide[] }) =>
  spisak.length ? (
    <ul className="ks-spisak">
      {spisak.map((g) => (
        <li key={g.slug}>
          <Link href={`/rakovodstva/${g.slug}`}>{g.title}</Link>
        </li>
      ))}
    </ul>
  ) : null;
