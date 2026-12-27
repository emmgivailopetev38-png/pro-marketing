/* ---------------------------------------------------------------------------
   Клетките „тема × аспект“ за стъпките: демо, консултация, тестов период,
   поддръжка, обучения и сродните им теми.

   Срок за демото и дни за тестовия период не се казват никъде: числото го няма
   и на сайта (lib/site/priziv.ts). Източникът е над всяка клетка.
--------------------------------------------------------------------------- */

import type { Aspekt } from "../tipove";
import { CHAS, DEMO_3D, DEMO_FIRMA, pitai, str, TELEFON } from "./butoni-kletki";
import type { Kletka } from "./kontekst";

const DEMOTA = str("Разгледай демотата", "/demo");
const DEMO = pitai("Какво е демото?", "demo");
const KURS = str("Виж курса", "/kurs");
const MENTOR = str("Виж менторството", "/mentor");
const VAUCHER = str("Виж обученията", "/obuchenia-s-vaucher");

export const ASPEKTI_STAPKI: Record<string, Partial<Record<Aspekt, Kletka>>> = {
  demo: {
    // източник: components/booking/booking-seo.ts:46, components/booking/booking-seo.ts:58
    cena: {
      otgovor: "Демото е безплатно, както и консултацията преди него. Цена има за самата система и я получаваш писмено в оферта, за да я гледаш спокойно.",
      butoni: [CHAS, DEMO_FIRMA, pitai("Колко струва системата?", "ceni"), TELEFON],
    },
    // източник: lib/site/priziv.ts:12, lib/seo/home-content.ts:15, lib/site/priziv.ts:38
    srok: {
      otgovor: "Демото го правим след консултацията. Точен срок тук не обещавам, защото зависи какво ще показваме. Още сега можеш да напишеш името на фирмата си на началната страница и да видиш примерен разговор.",
      butoni: [CHAS, DEMO_FIRMA, TELEFON],
    },
    // източник: lib/seo/home-content.ts:15, components/booking/booking-seo.ts:46
    kak: {
      otgovor: "Демото е работещ пример с името и услугите на твоята фирма. Виждаш как агентът отговаря на клиентите ти и какво стига до теб. Правим го след консултацията, защото тогава знаем какво ти трябва.",
      butoni: [CHAS, DEMO_FIRMA, DEMOTA, TELEFON],
    },
    // източник: components/booking/booking-seo.ts:46, app/demo/page.tsx:50
    nuzhno: {
      otgovor: "За демото стига да минеш през консултацията и да ни разкажеш как работи фирмата ти. Готовите демота на сайта се отварят веднага, там не искаме нито имейл, нито телефон.",
      butoni: [CHAS, DEMOTA, DEMO_FIRMA, TELEFON],
    },
    // източник: app/demo/page.tsx:46, app/demo/page.tsx:50
    primer: {
      otgovor: "Готовите демота са на сайта и се отварят без регистрация. Данните вътре са примерни, а екраните и логиката са същите, които клиентите ни ползват в работата си.",
      butoni: [CHAS, DEMOTA, DEMO_3D, DEMO_FIRMA],
    },
    // източник: app/demo/page.tsx:54
    "za-kogo": {
      otgovor: "Демо правим и ако браншът ти го няма на сайта, защото сглобяваме системата по процеси. На консултацията минаваме през твоите и казваме кое се пренася наготово и кое се строи.",
      butoni: [CHAS, DEMOTA, TELEFON],
    },
  },

  konsultaciya: {
    // източник: components/booking/booking-seo.ts:42
    cena: { otgovor: "Консултацията е безплатна и няма условие. Ако после решиш да работиш сам или с друг, списъкът с процесите пак остава при теб.", butoni: [CHAS, DEMO, TELEFON] },
    // източник: components/booking/booking-seo.ts:66, lib/site/priziv.ts:25
    srok: { otgovor: "Консултацията е 60 минути онлайн, в Google Meet. Денят и часът ги избираш ти от календара, а линкът идва в поканата на имейла ти.", butoni: [CHAS, DEMO, TELEFON] },
    // източник: components/booking/booking-seo.ts:54
    nuzhno: {
      otgovor: "За консултацията си помисли за 3 неща, които правиш всяка седмица и те дразнят. Ако знаеш приблизително колко запитвания получаваш на месец и колко стават клиенти, още по-добре.",
      butoni: [CHAS, DEMO, TELEFON],
    },
    // източник: components/booking/booking-seo.ts:62, components/booking/booking-seo.ts:58
    kak: {
      otgovor: "На консултацията консултант от екипа минава с теб през работата на фирмата и прави списък с процесите. Попиташ ли за цена, чуваш приблизителна сума. Офертата идва писмено след разговора.",
      butoni: [CHAS, DEMO, TELEFON],
    },
    // източник: lib/seo/home-content.ts:40, components/booking/booking-seo.ts:42
    "za-kogo": { otgovor: "Консултацията е и за малки фирми, започваме дори от един процес или един агент. Един час стига, за да разберем как работиш и къде можем да помогнем.", butoni: [CHAS, DEMO, TELEFON] },
    // източник: components/booking/booking-seo.ts:46
    demo: { otgovor: "След консултацията правим безплатно демо с името и услугите на твоята фирма. Тогава вече знаем какво ти трябва и ти го показваме как би работило при теб.", butoni: [CHAS, DEMO_FIRMA, TELEFON] },
  },

  "testov-period": {
    // източник: components/booking/booking-seo.ts:50, lib/site/priziv.ts:13
    srok: { otgovor: "Колко трае тестовият период, уточняваме на консултацията, според това какво ще пробваш. Там чуваш и какво точно включва.", butoni: [CHAS, DEMO, TELEFON] },
    // източник: components/booking/booking-seo.ts:50
    cena: { otgovor: "Дали и какво се плаща за тестовия период, се уточнява на консултацията, според това какво ще пробваш. Самата консултация и демото преди него са безплатни.", butoni: [CHAS, DEMO, TELEFON] },
    // източник: lib/seo/home-content.ts:19, components/booking/booking-seo.ts:50
    kak: { otgovor: "В тестовия период пробваш системата в истинската си работа, с твоите запитвания. Идва след демото, така че вече знаеш какво пускаме.", butoni: [CHAS, DEMO, TELEFON] },
    // източник: components/booking/booking-seo.ts:50
    demo: { otgovor: "Първо е демото, а тестовият период идва след него. На демото гледаш пример за твоята фирма, после пробваш системата с истински запитвания.", butoni: [CHAS, DEMO_FIRMA, TELEFON] },
  },

  poddrazhka: {
    // източник: components/landing/v2/ServicesV2.tsx:90, components/booking/booking-seo.ts:58
    cena: { otgovor: "Поддръжката е месечен абонамент и сумата зависи от това каква е системата ти. Приблизително число чуваш на безплатната консултация, а офертата идва писмено." },
    // източник: components/landing/v2/ServicesV2.tsx:90, lib/seo/home-content.ts:35
    kak: { otgovor: "При поддръжката следим процесите да работят, поправяме бъгове и обновяваме знанията на агента. Излезе ли по-добър AI модел, минаваме на него. Всеки месец получаваш отчет." },
    // източник: lib/chatbot/gotovi/baza.ts:508
    "za-kogo": { otgovor: "Поддръжката е за системите, които сме направили ние. Ако твоята е от друг, първо я преглеждаме и казваме какво можем да поемем." },
  },

  obucheniya: {
    // източник: app/kurs/page.tsx:24, app/mentor/page.tsx:53
    srok: { otgovor: "Обучението в онлайн курса е 30 дни. Менторската програма е 4 месеца, с 16 лични сесии по 60 минути в Google Meet.", butoni: [KURS, MENTOR, TELEFON] },
    // източник: app/mentor/page.tsx:212 (сайтът не показва цена, условията са на безплатния разговор)
    cena: { otgovor: "Цената на обучението я казваме на безплатен разговор, защото курсът и менторската програма са различни. Остави телефон и ще ти звъннем, а какво влиза в тях, пише на страниците им.", butoni: [TELEFON, KURS, MENTOR] },
    // източник: app/mentor/page.tsx:80
    nuzhno: { otgovor: "За обучението в менторската програма технически знания не трябват. Ако се оправяш с ChatGPT и Excel, започваме оттам.", butoni: [MENTOR, KURS, TELEFON] },
    // източник: app/mentor/page.tsx:65
    "za-kogo": { otgovor: "Обучението 1 на 1 е за собственици, които искат AI във фирмата си, и за маркетолози, които искат да го предлагат. Подходящо е и ако сменяш професията си.", butoni: [MENTOR, KURS, TELEFON] },
    // източник: app/kurs/page.tsx:60, app/mentor/page.tsx:53, app/mentor/page.tsx:84
    kak: { otgovor: "Обучението в курса е с видео уроци и шаблони, а всяка седмица има живи въпроси и отговори. Менторството е 1 на 1 онлайн и сесиите се записват.", butoni: [KURS, MENTOR, TELEFON] },
    // източник: lib/site/rezultati.ts:201, lib/site/rezultati.ts:205
    primer: { otgovor: "Терапевт от нашето обучение 1 на 1 стигна 278 000 гледания на един клип във Facebook, по нейния скрийншот. Видеото го направи сама с AI.", butoni: [MENTOR, str("Виж портфолиото", "/portfolio"), TELEFON] },
  },

  seo: {
    // източник: lib/seo/rakovodstva/optimizacia-za-ai-tarsachki.ts:18
    kak: {
      otgovor: "За да те намират в Google и ChatGPT, страницата трябва да отговаря на въпроса още в началото и да има ясен автор. Трябва и да е отворена за роботите на търсачките и да се чете без JavaScript.",
      butoni: [str("Виж ръководството", "/rakovodstva/optimizacia-za-ai-tarsachki"), pitai("Изработка на сайт", "sait"), CHAS],
    },
  },

  "demo-3d": {
    // източник: lib/site/demota3d.ts:39, lib/site/demota3d.ts:49, lib/site/demota3d.ts:59, lib/site/demota3d.ts:69
    primer: { otgovor: "На сайта има 4 демота в 3D: къща, хотел, магазин и апартамент. Отварят се в браузъра, и на телефон.", butoni: [DEMO_3D, CHAS, TELEFON] },
    // източник: lib/site/demota3d.ts:39, lib/site/demota3d.ts:49, lib/site/demota3d.ts:59
    "za-kogo": { otgovor: "3D демотата са за строители, дизайнери, хотели със зали и агенции за имоти. Имаме и за месарници и магазини за храни.", butoni: [DEMO_3D, CHAS, TELEFON] },
    // източник: lib/site/demota3d.ts:41, lib/site/demota3d.ts:71
    nuzhno: { otgovor: "За 3D на къща ни даваш чертежа, а за апартамент стигат размерите. AI агентът прави по 3 варианта на интериора и сметка към тях.", butoni: [DEMO_3D, CHAS, TELEFON] },
    // източник: lib/site/demota3d.ts:41, lib/site/demota3d.ts:51
    kak: { otgovor: "В 3D демото клиентът влиза в къщата или залата от телефона си и избира какво му харесва. При хотела накрая праща запитване с всичко избрано.", butoni: [DEMO_3D, CHAS, TELEFON] },
  },

  vaucher: {
    // източник: app/obuchenia-s-vaucher/page.tsx:36
    srok: { otgovor: "Дата за обученията с ваучер още няма, защото кандидатстваме за вписване в Агенцията по заетостта. Какво готвим, пише на страницата.", butoni: [TELEFON, VAUCHER, pitai("Курс и менторство", "obucheniya")] },
    // източник: app/obuchenia-s-vaucher/page.tsx:36, app/obuchenia-s-vaucher/page.tsx:39
    kak: { otgovor: "С ваучер ще можеш да избереш нас, след като Агенцията по заетостта ни впише. Готвим две обучения: изкуствен интелект в работата и цифрова компетентност.", butoni: [VAUCHER, TELEFON, pitai("Курс и менторство", "obucheniya")] },
  },
};
