/**
 * „Какво автоматизираме“ (/ekip/avtomatizacii) — съдържанието. Обещано на екипа на 09.12.2026:
 * файл с всичко, което можем да автоматизираме за клиента. Съдържанието се пише тук, страницата
 * само го рисува. Двата записа отдолу са примерни: сменят се с истинските.
 *
 * Полета: ime · zaKogo · bolka · kakvoPravi · primer · dokazatelstvo? · demo? (линк) · nivo? (от стълбата).
 * Текстът е за екипа и се чете на телефон: кратко, с цифри, без дълги тирета.
 */
export type Avtomatizacia = { ime: string; zaKogo: string; bolka: string; kakvoPravi: string; primer: string; dokazatelstvo?: string; demo?: string; nivo?: string };
export type Grupa = { emoji: string; zaglavie: string; opisanie: string; neshta: Avtomatizacia[] };
export const OBNOVENO = "15.12.2026";
export const GRUPI: Grupa[] = [
  {
    emoji: "📞",
    zaglavie: "Обаждания и лийдове",
    opisanie: "Всеки нов човек получава отговор за минути, денем и вечер.",
    neshta: [
      {
        ime: "AI гласов агент за нови лийдове",
        zaKogo: "Фирми, които получават заявки от реклама или сайт",
        bolka: "Лийдът изстива, докато някой се сети да му звънне.",
        kakvoPravi: "Звъни на новия лийд до минути, задава 3 въпроса и записва час за среща в календара.",
        primer: "Ели звъни на всеки нов лийд на ProMarketing в работно време и пише резултата в CRM-а.",
      },
    ],
  },
  {
    emoji: "📅",
    zaglavie: "Срещи и напомняния",
    opisanie: "По-малко неявили се и никой забравен човек.",
    neshta: [
      {
        ime: "Напомняне преди срещата",
        zaKogo: "Всеки бизнес, който работи с часове и срещи",
        bolka: "Хората забравят часа си и не идват.",
        kakvoPravi: "Праща напомняне в деня на срещата с линка и часа, а в CRM-а отбелязва, че е пратено.",
        primer: "„Срещите“ в CRM-а на ProMarketing показват кое напомняне е на ред и кое е пратено.",
      },
    ],
  },
];
