/* =====================================================================
   Ръководствата.

   ЗАЩО СЪЩЕСТВУВАТ: проверка на резултатите за десет ключови заявки
   (27.08.2026) показа, че водачите в българската ниша не печелят с
   продуктови страници, а с ръководства. flowexai.bg излиза на пет от
   десет заявки и то с текстове като „Какво е AI автоматизация?
   Ръководство за бизнеса (2026)“ и „AI за малки фирми в България:
   7 автоматизации с ROI под 90 дни“.

   Останалите в надпреварата: ai-masters.bg, agenciqai.com,
   adaptica-ai.com, botko.bg, aiassist.bg, aiconsult.digital,
   simplework.bg, level8.bg, appflow.eu, avtomatizirai.bg, saitami.bg,
   upstack.bg, optimiziraime.bg, nula.bg.

   Нишата е млада, но не е празна. Печели този, който отговаря на
   въпроса по-добре — затова тук няма преразказани общи приказки, а
   числа, граници и честни „не“.

   КАК СЕ ДОБАВЯ НОВО (от 24.12.2026 всяко ръководство е в свой файл):
   1. нов файл `lib/seo/rakovodstva/<slug>.ts` по образеца на съседните;
   2. ред за внос и ред в GUIDES по-долу;
   3. ред в `lib/seo/klasteri.ts` (към кой стълб и коя тема е).
   Адресът, sitemap-ът, структурираните данни, корицата и връзките
   стълб ↔ ръководство тръгват сами. Тестът `klasteri.test.ts` гърми,
   ако ръководство остане без клъстер.
   ===================================================================== */

import aiAvtomatizaciaRakovodstvo from "./rakovodstva/ai-avtomatizacia-rakovodstvo";
import aiAgenciaBalgariaIzbor from "./rakovodstva/ai-agencia-balgaria-izbor";
import aiZaSchetovodnaKantora from "./rakovodstva/ai-za-schetovodna-kantora";
import kolkoStruvaAiAvtomatizacia from "./rakovodstva/kolko-struva-ai-avtomatizacia";
import aiAgentIliChatbot from "./rakovodstva/ai-agent-ili-chatbot";
import propusnatiteObazhdania from "./rakovodstva/propusnatite-obazhdania";
import aiZaHotelIRestorant from "./rakovodstva/ai-za-hotel-i-restorant";
import chatgptSamIliAgencia from "./rakovodstva/chatgpt-sam-ili-agencia";
import optimizaciaZaAiTarsachki from "./rakovodstva/optimizacia-za-ai-tarsachki";
import aiZaKlinikaIKabinet from "./rakovodstva/ai-za-klinika-i-kabinet";
import aiZaImotenBroker from "./rakovodstva/ai-za-imoten-broker";
import aiZaZastrahovatelenBroker from "./rakovodstva/ai-za-zastrahovatelen-broker";
import kakDaAvtomatiziramBiznesaSi from "./rakovodstva/kak-da-avtomatiziram-biznesa-si";
import n8nMakeIliAgencia from "./rakovodstva/n8n-make-ili-agencia";
import aiZaAvtoservice from "./rakovodstva/ai-za-avtoservice";
import kolkoStruvaChatbot from "./rakovodstva/kolko-struva-chatbot";
import euAiActZaMalakBiznes from "./rakovodstva/eu-ai-act-za-malak-biznes";
import aiZaSchetovoditelVsSoftuer from "./rakovodstva/ai-za-schetovoditel-vs-softuer";
import propusnatiZapitvaniaOtSayta from "./rakovodstva/propusnati-zapitvania-ot-sayta";
import aiZaOnlainMagazin from "./rakovodstva/ai-za-onlain-magazin";
import aiZaTransportnaFirma from "./rakovodstva/ai-za-transportna-firma";
import aiChatbotFacebookInstagram from "./rakovodstva/ai-chatbot-facebook-instagram";
import aiZaSalonIFitnes from "./rakovodstva/ai-za-salon-i-fitnes";
import aiZaStroitelnaFirma from "./rakovodstva/ai-za-stroitelna-firma";
import aiZaAdvokatskaKantora from "./rakovodstva/ai-za-advokatska-kantora";
import kakvoEAiAgent from "./rakovodstva/kakvo-e-ai-agent";

/* ---------------------------------------------------------------------
   ТЕКСТ С ВРЪЗКИ. В `p`, `quote`, в точките на `ul`/`ol` и в клетките на
   `table` може да има връзки: [анкор](/път) за вътрешна страница и
   [анкор](https://…) за външен първоизточник. Рендира ги
   `components/seo/Tekst.tsx`; за JSON-LD и броенето на думи текстът минава
   през `bezVrazki()` от `lib/seo/tekst.ts`.

   ⚠️ Без връзки в `title`, `metaTitle`, `description`, `answer`, `h2`, `h3`
   и във `faq`: те отиват в meta и в структурираните данни като чист текст.
   --------------------------------------------------------------------- */
export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  /** `grafikaZaglavie`: какво мери автоматичната графика над таблица с една числова колона. */
  | { type: "table"; head: string[]; rows: string[][]; grafikaZaglavie?: string }
  /**
   * Графика от числа: хоризонтални ленти, сървърен SVG/CSS (без JavaScript).
   * Ред с `ot` е диапазон от–до (напр. пазарна цена 300–800 €).
   * `iztochnik` е задължителен: число без източник не се чертае.
   */
  | {
      type: "grafika";
      zaglavie: string;
      /** Мерната единица след числото: "€", "%", "ч. на седмица", "мин." */
      edinica: string;
      redove: { etiket: string; stoinost: number; ot?: number; belezhka?: string }[];
      iztochnik: string;
    }
  /** Видео от нашия YouTube канал: лек плейър (зарежда се при клик) + VideoObject. */
  | {
      type: "video";
      youtubeId: string;
      zaglavie: string;
      opisanie: string;
      /** Дата на качване, ГГГГ-ММ-ДД. Иска я VideoObject. */
      kacheno: string;
      /** Дължина в секунди, ако я знаем (VideoObject.duration). */
      sekundi?: number;
    }
  /** Източници: външни първоизточници с датата, на която са проверени (ГГГГ-ММ-ДД). */
  | { type: "iztochnici"; items: { ime: string; url: string; provereno?: string }[] };

export type GuideSection = {
  id: string;
  h2: string;
  blocks: GuideBlock[];
};

export type Guide = {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  keywords: string[];
  /** Прекият отговор — това взимат featured snippet и AI Overviews. */
  answer: string;
  published: string;
  updated: string;
  readMinutes: number;
  sections: GuideSection[];
  faq: { q: string; a: string }[];
  related: string[];
};

export const GUIDES: Guide[] = [
  aiAvtomatizaciaRakovodstvo,
  aiAgenciaBalgariaIzbor,
  aiZaSchetovodnaKantora,
  kolkoStruvaAiAvtomatizacia,
  aiAgentIliChatbot,
  propusnatiteObazhdania,
  aiZaHotelIRestorant,
  chatgptSamIliAgencia,
  optimizaciaZaAiTarsachki,
  aiZaKlinikaIKabinet,
  aiZaImotenBroker,
  aiZaZastrahovatelenBroker,
  kakDaAvtomatiziramBiznesaSi,
  n8nMakeIliAgencia,
  aiZaAvtoservice,
  kolkoStruvaChatbot,
  euAiActZaMalakBiznes,
  aiZaSchetovoditelVsSoftuer,
  propusnatiZapitvaniaOtSayta,
  aiZaOnlainMagazin,
  aiZaTransportnaFirma,
  aiChatbotFacebookInstagram,
  aiZaSalonIFitnes,
  aiZaStroitelnaFirma,
  aiZaAdvokatskaKantora,
  kakvoEAiAgent,
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

/**
 * Свързаните ръководства — двупосочно.
 *
 * Полето `related` сочи само напред. Ако А сочи към Б, но Б не сочи към А,
 * Б получава една входяща връзка по-малко — а страница с една входяща
 * връзка е почти сирак. Тук се добавят и обратните: всяко ръководство,
 * което сочи насам, се показва и то.
 */
export function relatedFor(slug: string): Guide[] {
  const g = getGuide(slug);
  if (!g) return [];
  const forward = g.related;
  const backward = GUIDES.filter((x) => x.slug !== slug && x.related.includes(slug)).map((x) => x.slug);
  const seen = new Set<string>();
  return [...forward, ...backward]
    .filter((s) => s !== slug && !seen.has(s) && seen.add(s))
    .map((s) => getGuide(s))
    .filter((x): x is Guide => Boolean(x))
    .slice(0, 4);
}
