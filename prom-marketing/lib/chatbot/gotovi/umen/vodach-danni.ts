/* Въпросите и препоръките на водача. Три въпроса, после услуга, демо и час.

   Обемът е с думите от сайта: при няколко запитвания на седмица агент още не ти трябва
   (lib/seo/rakovodstva/ai-agent-ili-chatbot.ts:232), при десетки на ден се усеща веднага
   (lib/seo/rakovodstva/ai-za-onlain-magazin.ts, въпросът „От колко поръчки на ден“).
   Затова „малко“ казва честно кое не си струва, а „средно“ и „много“ получават същата препоръка. */

import type { Buton } from "../tipove";
import { DEMO_FIRMA, pitai, str } from "./butoni-kletki";
import type { VodachDanni } from "./vodach";

/** Бранш извън списъка: пак минава през въпросите, препоръката е обща. */
export const DRUG_BRANSH = "drug";

export const VODACH_DANNI: VodachDanni = {
  v1: {
    tekst: "Три кратки въпроса и ти казвам откъде да започнеш. С какво се занимаваш? Няма ли го отдолу, напиши го с една дума.",
    butoni: [
      { tekst: "Салон", bransh: "salon" },
      { tekst: "Клиника", bransh: "klinika" },
      { tekst: "Автосервиз", bransh: "serviz" },
      { tekst: "Хотел или ресторант", bransh: "hotel" },
      { tekst: "Магазин", bransh: "magazin" },
      { tekst: "Имоти", bransh: "imoti" },
      { tekst: "Строителство", bransh: "stroitelstvo" },
      { tekst: "Друго", bransh: DRUG_BRANSH },
    ],
  },
  v2: {
    tekst: "Какво искаш да оправим първо?",
    butoni: [
      { tekst: "Пропускам обаждания", bolka: "telefon" },
      { tekst: "Не смогвам със съобщенията", bolka: "saobshteniya" },
      { tekst: "Бавя офертите", bolka: "oferti" },
      { tekst: "Искам повече клиенти", bolka: "reklama" },
    ],
  },
  v3: {
    tekst: "Последно: горе-долу по колко запитвания и обаждания ти идват?",
    butoni: [
      { tekst: "Няколко на седмица", obem: "malko" },
      { tekst: "По няколко на ден", obem: "sredno" },
      { tekst: "Десетки на ден", obem: "mnogo" },
    ],
  },
  preporaka: {
    telefon: {
      usluga: "glasov-agent",
      // източник: lib/chatbot/gotovi/baza.ts (glasov-agent)
      mnogo: "Започни с гласовия AI агент. Вдига, когато ти не можеш, записва час или заявка на твоя номер и подава сложното на човек.",
      // източник: lib/seo/rakovodstva/ai-agent-ili-chatbot.ts:232
      malko: "При толкова обаждания гласов агент вероятно още не ти трябва. Обади се на всички, които са те търсили последния месец, и си сложи напомняне за следващото обаждане. Ако станат повече, пиши пак и ще го погледнем отново.",
    },
    saobshteniya: {
      usluga: "chat-agent",
      // източник: lib/chatbot/gotovi/baza.ts (chat-agent)
      mnogo: "Започни с AI чатбота. Отговаря в сайта, Messenger, Instagram и Viber по всяко време и ти подава разговора, когато човекът е готов да купи.",
      // източник: app/ai-chatbot/page.tsx:141
      malko: "При толкова съобщения чатботът ще стои без работа. По-добре първо проследи хората, които вече са ти писали, и чак после мисли за него. Ако съобщенията станат повече, пиши пак и ще го погледнем отново.",
    },
    oferti: {
      usluga: "avtomatizacii",
      // източник: lib/chatbot/gotovi/baza.ts (avtomatizacii, stroitelstvo)
      mnogo: "Започни с автоматизация на офертите. AI прави чернова по твоите цени, а ти я преглеждаш и одобряваш. Пускаме този един процес и после надграждаме.",
      // източник: lib/seo/rakovodstva/kolko-struva-ai-avtomatizacia.ts:180, lib/seo/rakovodstva/kak-da-avtomatiziram-biznesa-si.ts:139
      malko: "Отнемат ли ти офертите под 4 часа седмично, спестеното време само няма да изплати автоматизацията. Засега шаблон за оферта и едно място за клиентите ще ти свършат работа. Ако офертите станат повече, пиши пак и ще го погледнем отново.",
    },
    reklama: {
      usluga: "reklami",
      // източник: lib/chatbot/gotovi/baza.ts (reklami)
      mnogo: "Започни с реклама в Meta и Google. Правим и видеата за нея, а човекът, който кликне, получава отговор веднага и влиза в CRM-а.",
      // източник: lib/seo/rakovodstva/propusnati-zapitvania-ot-sayta.ts:126
      malko: "При малко запитвания рекламата е смислен старт. Преди да платиш за нея, прати си пробно запитване през сайта и виж дали стига до теб. Много форми казват „изпратено“, а писмото се губи.",
    },
  },
  // едно изречение след препоръката; само при „средно“ и „много“
  zaBransh: {
    // източник: lib/seo/rakovodstva/ai-za-salon-i-fitnes.ts:19
    salon: "За салон си заслужават и напомнянията преди часа.",
    // източник: lib/seo/rakovodstva/ai-za-klinika-i-kabinet.ts:18
    klinika: "За клиника си заслужават и напомнянията ден преди прегледа.",
    // източник: lib/seo/rakovodstva/ai-za-avtoservice.ts:18
    serviz: "За сервиз си заслужават и напомнянията за ГТП и смяна на гуми.",
    // източник: lib/seo/rakovodstva/ai-za-hotel-i-restorant.ts:118
    hotel: "За хотел и ресторант си заслужават и напомнянията преди датата на резервацията.",
    // източник: lib/seo/rakovodstva/ai-za-imoten-broker.ts:103
    imoti: "За имоти си заслужава и CRM, в който виждаш откъде е дошло всяко запитване.",
    // източник: lib/seo/rakovodstva/ai-za-onlain-magazin.ts:18
    magazin: "За онлайн магазин си заслужава и потвърждаването на поръчките с наложен платеж.",
    // източник: lib/seo/rakovodstva/ai-za-advokatska-kantora.ts:18
    advokati: "За адвокатска кантора си заслужават и напомнянията за срокове.",
    // източник: lib/seo/rakovodstva/ai-za-schetovodna-kantora.ts:18
    schetovodstvo: "За счетоводна кантора си заслужава и автоматичното събиране на документи от клиентите.",
    // източник: lib/seo/rakovodstva/ai-za-stroitelna-firma.ts:18
    stroitelstvo: "За строителна фирма си заслужават и напомнянията за аванси.",
    // източник: lib/seo/rakovodstva/ai-za-transportna-firma.ts:18
    transport: "За транспортна фирма си заслужава и автоматичният отговор на „къде е пратката“.",
    // източник: app/demo/verticals.ts:249
    proizvodstvo: "За производство си заслужава и връзката с твоята ERP система.",
    // източник: lib/seo/rakovodstva/ai-za-zastrahovatelen-broker.ts:18
    zastrahovane: "За застрахователен брокер си заслужават и напомнянията за изтичащи полици.",
    // източник: lib/chatbot/gotovi/baza.ts (novak)
    novak: "Щом тепърва започваш, на консултацията ще ти кажем честно и кое е още рано.",
    // източник: lib/chatbot/gotovi/baza.ts (moyat-biznes)
    [DRUG_BRANSH]: "Кой процес да поеме AI първо, уточняваме на консултацията.",
  },
};

/** Демото за бранша: страница от сайта или честният отговор, че го правим след консултацията. */
export const VODACH_DEMO: Record<string, Buton> = {
  salon: DEMO_FIRMA,
  klinika: DEMO_FIRMA,
  serviz: DEMO_FIRMA,
  imoti: DEMO_FIRMA,
  hotel: str("Виж демото за хотел", "/demo/hotel"),
  magazin: str("Виж демото за магазин", "/demo/shop"),
  schetovodstvo: str("Виж демото", "/demo/schetovodstvo"),
  transport: str("Виж демото", "/demo/transport"),
  proizvodstvo: str("Виж демото", "/demo/proizvodstvo"),
  advokati: pitai("Демо за моята кантора", "advokati:demo"),
  stroitelstvo: pitai("Демо за моята фирма", "stroitelstvo:demo"),
  zastrahovane: pitai("Демо за моята фирма", "zastrahovane:demo"),
};
/** За останалите: общият отговор за демото. */
export const DEMO_OBSHTO: Buton = pitai("Искам демо", "demo");
