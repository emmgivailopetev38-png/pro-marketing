/* ---------------------------------------------------------------------------
   Клетките „бранш × болка“: бранш → услуга → отговор. „В салона губим обаждания“
   стига до BOLKI.salon["glasov-agent"].

   Само двойки, за които сайтът има факт за точно този бранш (редът е отгоре).
   Първото изречение назовава бранша и казва какво се променя при него.
--------------------------------------------------------------------------- */

import type { DemoBransh } from "@/lib/site/priziv";
import type { Buton } from "../tipove";
import { CHAS, DEMO_FIRMA, pitai, str, TELEFON } from "./butoni-kletki";
import type { Kletka } from "./kontekst";

const GLASOV = pitai("Гласов AI агент", "glasov-agent");
const CHAT = pitai("AI чатбот", "chat-agent");
const AVTO = pitai("Автоматизации", "avtomatizacii");
const CRM = pitai("AI CRM", "crm");
const REKLAMI = pitai("Реклами", "reklami");

const DEMO_HOTEL = str("Виж демото за хотел", "/demo/hotel");
const DEMO_MAGAZIN = str("Виж демото за магазин", "/demo/shop");

const butoni = (demo: Buton, usluga: Buton): Buton[] => [CHAS, demo, usluga, TELEFON];

export const BOLKI: Partial<Record<DemoBransh, Record<string, Kletka>>> = {
  salon: {
    // източник: lib/seo/rakovodstva/ai-za-salon-i-fitnes.ts:19
    "glasov-agent": { otgovor: "В салона гласовият агент вдига, докато ръцете ти са заети, и записва часа в календара. Работи и вечер. Освободи ли се място, предлага го на чакащите.", butoni: butoni(DEMO_FIRMA, GLASOV) },
    // източник: lib/seo/rakovodstva/ai-za-salon-i-fitnes.ts:156
    "chat-agent": { otgovor: "Клиентите на салона могат сами да си запишат час в Instagram и Messenger. Асистентът им предлага свободните часове от твоя календар и взима име и телефон, така че няма двойни записвания.", butoni: butoni(DEMO_FIRMA, CHAT) },
    // източник: lib/seo/rakovodstva/ai-za-salon-i-fitnes.ts:154, lib/seo/rakovodstva/ai-za-salon-i-fitnes.ts:155
    avtomatizacii: { otgovor: "Срещу неявяванията в салона най-много помага напомняне ден по-рано с бутон за смяна на часа. Отказът идва навреме и мястото отива при друг. Пращаме го по Viber или SMS.", butoni: butoni(DEMO_FIRMA, AVTO) },
  },
  klinika: {
    // източник: lib/seo/rakovodstva/ai-za-klinika-i-kabinet.ts:46, lib/seo/rakovodstva/ai-za-klinika-i-kabinet.ts:137
    "glasov-agent": { otgovor: "В клиниката гласовият агент поема и обажданията, които идват едновременно, вечер или в неделя. Пита за какво е прегледът и записва в свободен час. При спешност насочва към 112 или към дежурния лекар.", butoni: butoni(DEMO_FIRMA, GLASOV) },
    // източник: lib/seo/rakovodstva/ai-za-klinika-i-kabinet.ts:105, lib/seo/rakovodstva/ai-za-klinika-i-kabinet.ts:134
    "chat-agent": { otgovor: "В клиниката чатботът поема повтарящите се въпроси за цени и подготовка и разтоварва регистратурата. Въпрос за симптом или лекарство го насочва към лекар.", butoni: butoni(DEMO_FIRMA, CHAT) },
    // източник: lib/seo/rakovodstva/ai-za-klinika-i-kabinet.ts:48, lib/seo/rakovodstva/ai-za-klinika-i-kabinet.ts:50
    avtomatizacii: { otgovor: "Пациентите на клиниката получават напомняне ден преди часа и могат да откажат с една дума. После системата звъни по реда на чакащите, докато някой вземе мястото.", butoni: butoni(DEMO_FIRMA, AVTO) },
  },
  serviz: {
    // източник: lib/seo/rakovodstva/ai-za-avtoservice.ts:18, lib/seo/rakovodstva/ai-za-avtoservice.ts:140
    "glasov-agent": { otgovor: "В сервиза гласовият агент вдига, докато екипът е под колата. Записва марката, модела и какво ѝ има и дава свободен час, за да не питаш клиента втори път. Отговаря и на „готова ли е колата“.", butoni: butoni(DEMO_FIRMA, GLASOV) },
    // източник: lib/seo/rakovodstva/ai-za-avtoservice.ts:142
    avtomatizacii: { otgovor: "За сервиз най-лесният старт са напомнянията за ГТП и смяна на гуми. Трябва само списък с телефони и дати. След първата вълна броиш записаните часове и решаваш за гласовия агент.", butoni: butoni(DEMO_FIRMA, AVTO) },
  },
  hotel: {
    // източник: app/demo/verticals.ts:374, app/demo/verticals.ts:375, app/demo/verticals.ts:376
    "glasov-agent": { otgovor: "В хотела гласовият агент вдига и когато рецепцията е заета, говори на български, английски и гръцки и приема заявката за резервация. Поиска ли гостът човек, прехвърля го.", butoni: butoni(DEMO_HOTEL, GLASOV) },
    // източник: lib/seo/rakovodstva/ai-za-hotel-i-restorant.ts:139, lib/seo/rakovodstva/ai-za-hotel-i-restorant.ts:141
    "chat-agent": { otgovor: "На гостите на хотела чатботът отговаря на езика, на който питат, с едни и същи цени и условия. Чете само от твоя ценоразпис. За дати извън него предава въпроса на рецепцията.", butoni: butoni(DEMO_HOTEL, CHAT) },
    // източник: lib/seo/rakovodstva/ai-za-hotel-i-restorant.ts:118, lib/seo/rakovodstva/ai-za-hotel-i-restorant.ts:120
    avtomatizacii: { otgovor: "За хотел автоматизираме потвържденията и напомнянията преди датата на резервацията. След напускането тръгва и молба за отзив.", butoni: butoni(DEMO_HOTEL, AVTO) },
  },
  imoti: {
    // източник: lib/seo/rakovodstva/ai-za-imoten-broker.ts:106, lib/seo/rakovodstva/ai-za-imoten-broker.ts:134
    "glasov-agent": { otgovor: "При имотите гласовият агент вдига, докато си на оглед и след края на работния ден. Точно в тези часове идват запитванията. Пита какво търси човекът и записва оглед.", butoni: butoni(DEMO_FIRMA, GLASOV) },
    // източник: lib/seo/rakovodstva/ai-za-imoten-broker.ts:104, lib/seo/rakovodstva/ai-za-imoten-broker.ts:131
    "chat-agent": { otgovor: "Купувачите на имоти се дразнят да чакат до сутринта, затова чатботът им отговаря в първите минути. Пита за бюджет и срок и предлага оглед, а ти поемаш разговора оттам.", butoni: butoni(DEMO_FIRMA, CHAT) },
    // източник: lib/seo/rakovodstva/ai-za-imoten-broker.ts:103
    crm: { otgovor: "При имотите всяко запитване влиза в CRM и виждаш откъде е дошло, кой го е поел и какво е обещано. Това е първата стъпка, преди чатбота и гласовия агент.", butoni: butoni(DEMO_FIRMA, CRM) },
    // източник: lib/site/clients.ts:59
    reklami: { otgovor: "За имоти правим видео и реклама в Meta за конкретния имот, насочена към хората, които търсят в града. Така направихме за една къща в Русе и запитванията влизат в CRM сами.", butoni: butoni(DEMO_FIRMA, REKLAMI) },
  },
  magazin: {
    // източник: lib/seo/rakovodstva/ai-za-onlain-magazin.ts:152
    "glasov-agent": { otgovor: "В онлайн магазина гласовият агент звъни за потвърждение, ако клиентът не е отговорил на съобщението след поръчка с наложен платеж. Така грешен телефон или адрес се хваща, преди пратката да тръгне.", butoni: butoni(DEMO_MAGAZIN, GLASOV) },
    // източник: app/demo/verticals.ts:209, lib/seo/rakovodstva/ai-za-onlain-magazin.ts:153
    "chat-agent": { otgovor: "При онлайн магазин чатботът обикновено поема между 60 и 80 процента от съобщенията, защото въпросите се повтарят. Размерите и наличностите ги чете на живо от магазина. Останалото отива при човек.", butoni: butoni(DEMO_MAGAZIN, CHAT) },
    // източник: lib/seo/rakovodstva/ai-za-onlain-magazin.ts:140, lib/seo/rakovodstva/ai-za-onlain-magazin.ts:152
    avtomatizacii: { otgovor: "За онлайн магазин първо автоматизираме потвърждаването на поръчките с наложен платеж, защото ефектът се вижда направо в отказаните пратки. Връщанията и въпросът „къде ми е пратката“ идват след това.", butoni: butoni(DEMO_MAGAZIN, AVTO) },
    // източник: lib/site/clients.ts:34
    reklami: { otgovor: "За онлайн магазин правим реклами с видеа, които се сменят сами: печелившите се вдигат, а губещите спират. Така работи един магазин за парфюми, с нови видеа всеки ден.", butoni: butoni(DEMO_MAGAZIN, REKLAMI) },
    // източник: components/landing/v2/ServicesV2.tsx:168, components/landing/v2/ServicesV2.tsx:170, components/landing/v2/ServicesV2.tsx:171
    kameri: { otgovor: "В магазина с каса AI сверява бележките с видеото от камерите: сторно, анулирани бележки, отстъпки и отворено чекмедже без продажба. Клипът идва при теб във Viber или Telegram, а вечерта и кратък отчет за деня.", butoni: [CHAS, str("Виж как работи", "/#kameri"), TELEFON] },
  },
};
