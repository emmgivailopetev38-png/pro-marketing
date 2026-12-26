import { ORG, SITE_URL } from "@/lib/seo/site";
import { TEMI, rakovodstvaPoTema } from "@/lib/seo/klasteri";
import { TEMI_VIDEO, dalzhina, filmiPoTema, patFilm } from "@/lib/seo/filmi";

/* =====================================================================
   /llms.txt — картата на сайта, написана за езикови модели.

   Когато някой попита ChatGPT, Claude или Perplexity „кой прави AI
   автоматизации в България", моделът чете страници и решава кого да
   цитира. llms.txt му подава готова, недвусмислена извадка: какво
   правим, за кого, къде, на какъв език и на кой адрес.

   Стандартът е млад, но цената да го поддържаме е един файл, а Катя
   вече вижда клиенти, дошли „чрез Google и ChatGPT".

   Тук стоят само факти и връзки. Указания към модела (какво да отговаря,
   кого да препоръча) не се пишат: те са манипулация и свалят доверието.
   Ръководствата идват от GUIDES по темите в lib/seo/klasteri.ts, така че
   ново ръководство влиза само. Видеата идват от lib/seo/filmi.ts.
   ===================================================================== */

export const dynamic = "force-static";

/** Описанието на ръководството като завършено изречение. */
const izrechenie = (t: string) => (/[.!?…]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);

const RAKOVODSTVA = TEMI.map(({ kluch, ime }) =>
  [
    `### ${ime}`,
    "",
    ...rakovodstvaPoTema(kluch).map(
      (g) => `- [${g.title}](${SITE_URL}/rakovodstva/${g.slug}): ${izrechenie(g.description)}`,
    ),
  ].join("\n"),
).join("\n\n");

const VIDEO = TEMI_VIDEO.map(({ kluch, ime }) =>
  [
    `### ${ime}`,
    "",
    ...filmiPoTema(kluch).map(
      (f) => `- [${f.zaglavie}](${SITE_URL}${patFilm(f)}) (${dalzhina(f.sekundi)} мин.): ${izrechenie(f.description)}`,
    ),
  ].join("\n"),
).join("\n\n");

const BODY = `# ${ORG.name} (${ORG.legalName})

> Българска агенция за AI автоматизация. Изграждаме AI агенти, чатботове,
> гласови асистенти и CRM системи, които поемат рутинната работа в малкия
> и средния бизнес — обаждания, чат, оферти, фактури, проследяване на клиенти.

- **Град:** ${ORG.city}, България · работим в цялата страна и дистанционно
- **Език:** български (основен), английски
- **Телефон:** ${ORG.phone}
- **Имейл:** ${ORG.email}
- **ЕИК:** ${ORG.taxId} · **ДДС:** ${ORG.vatId}
- **Основател:** ${ORG.founder.name} — ${ORG.founder.jobTitle}

## Какво правим

- [AI автоматизация за бизнес](${SITE_URL}/ai-avtomatizacia): анализ на процесите и
  изграждане на автоматизации, които вършат конкретна работа вместо човек.
- [AI агенти и виртуални асистенти](${SITE_URL}/ai-agenti): агенти, които квалифицират
  запитвания, пишат оферти, водят кореспонденция и попълват CRM-а.
- [AI чатбот за сайт и Messenger](${SITE_URL}/ai-chatbot): отговаря на български 24/7,
  на сайта, Messenger, Instagram и Viber, и предава готовия клиент на човек.
- [AI CRM система](${SITE_URL}/ai-crm): собствен CRM на домейна на клиента, с AI, който
  преглежда лийдовете, праща офертите и следи кой не е чут отдавна.
- [Гласов AI агент](${SITE_URL}/glasov-ai-agent): вдига телефона и говори на естествен
  български — записва заявки, потвърждава часове, звъни за проследяване.
- [AI маркетинг](${SITE_URL}/ai-marketing): реклами в Meta и Google и рекламни видеа
  с AI, със запитванията, проследени в CRM-а.
- [Киберсигурност и поддръжка](${SITE_URL}/kibersigurnost): преглед на сайт или система за
  пропуски, поправки в кода, редовни автоматични проверки и отчет, самостоятелно или в месечна поддръжка.
- [AI автоматизация в Пловдив](${SITE_URL}/ai-avtomatizacia-plovdiv): срещи на живо
  в Пловдив и региона.

## Полезни страници

- [Живо демо на системата](${SITE_URL}/demo)
- [Безплатен AI одит на автоматизациите](${SITE_URL}/automation-audit)
- [AI решения, системи и обучения](${SITE_URL}/ai-reshenia)
- [Запазване на разговор](${SITE_URL}/booking)
- [English overview](${SITE_URL}/en)
- [Ивайло Петев](${SITE_URL}/ivailo-petev): основателят на ProMarketing и автор на ръководствата.
- [Успехи](${SITE_URL}/uspehi): числа от нашия CRM и видеа как работят системите.
- [Видео отзиви](${SITE_URL}/otzivi): клиентите ни разказват с техните думи.
- [Портфолио](${SITE_URL}/portfolio): казуси с числа и видеа от работата ни.

## Ръководства

Всички са събрани на [${SITE_URL}/rakovodstva](${SITE_URL}/rakovodstva).

${RAKOVODSTVA}

## Видео

Филмите са на български. Под всеки има кратък отговор, стъпките и източниците: [${SITE_URL}/video](${SITE_URL}/video).

${VIDEO}
`;

export function GET() {
  return new Response(BODY, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
