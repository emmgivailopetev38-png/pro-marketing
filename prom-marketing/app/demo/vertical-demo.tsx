"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BRANDS, type BrandKey } from "@/components/brands";
import { VERTICALS, VERTICAL_ORDER, VERTICAL_SEO, type Vertical } from "./verticals";
import { demoNaKontakt, vitrinaNaKontakt, type DemoKontakt } from "./demo-kontakt";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";
import { TEMA_BRANSH } from "@/components/scena3d/demo/raztvorki";
import { PrizivVrazka } from "@/components/landing/v2/PrizivRed";
import { PRIZIV } from "@/lib/site/priziv";
import { commissionerPm, montserratPm } from "@/app/v2/shrift";

/* ============================================================================
   VerticalDemo — конфигуруем демо-двигател за един бранш (темплейт на живо).
   Ползва се от десетте страници /demo/<бранш>; имената им идват от ./verticals.
   Самостоятелно, нула връзки към CRM. Тема (--d-*) идва от app/demo/layout.
   24.12.2026: заглавието (h1) и текстът под него се рендират на сървъра; таблото идва след монтиране.
   ========================================================================== */

type Auto = { key: string; name: string; desc: string; icon: string; feed: string[] };
/* steady = число, което по природа не расте (камиони на път, активни камери, ROAS).
   Такива само трептят около началната си стойност вместо да се качват безкрайно. */
type Kpi = { label: string; value: number; prefix?: string; suffix?: string; steady?: boolean };
type Config = {
  headline: string; headlineAccent: string; sub: string;
  kpis: Kpi[];
  autos: Auto[];
  studio: "content" | "shop" | "crm";
  stages?: string[];
  wonMsg?: string;
  studioTitle: string;
  /* индексът на показателя, който се вдига при затворена сделка (по подразбиране 1) */
  wonKpi?: number;
  brands: BrandKey[];
};

const CONFIGS: Record<Vertical, Config> = {
  influencer: {
    headline: "Личният Ви бранд —", headlineAccent: "на автопилот.",
    sub: "Свързваме каналите Ви, пишем и пускаме съдържание, отговаряме на всеки и хващаме лийдове — докато Вие творите.",
    kpis: [
      { label: "Обхват / седмица", value: 184, suffix: "K", steady: true },
      { label: "Отговорени DM", value: 1240 },
      { label: "Публикации", value: 86 },
      { label: "Нови последователи", value: 3920 },
      { label: "Лийдове", value: 214 },
    ],
    autos: [
      { key: "connect", name: "Instagram + Facebook", icon: "◎", desc: "Всичко свързано на едно място", feed: ["Instagram акаунт синхронизиран", "Facebook страница свързана", "Нов коментар → обработен"] },
      { key: "ads", name: "Meta реклами + Lead форми", icon: "✦", desc: "Реклами, които носят последователи и лийдове", feed: ["Lead форма → нов контакт", "Аудитория оптимизирана", "Цена на лийд −14%"] },
      { key: "assistant", name: "Личен AI асистент", icon: "❖", desc: "Отговаря и организира 24/7", feed: ["Запитване за колаборация обработено", "Календарът подреден за седмицата", "Гласова бележка → задача"] },
      { key: "content", name: "Авто-постове + Reels", icon: "▷", desc: "Съдържание във Вашия стил", feed: ["Reel генериран и насрочен", "Карусел готов за преглед", "3 поста добавени в календара"] },
      { key: "dm", name: "DM + имейл автоматизация", icon: "✶", desc: "Мигновени лични отговори", feed: ["Авто-отговор в Instagram DM", "Имейл до бранд изпратен", "Нов абонат добре дошъл"] },
      { key: "leads", name: "Лийдове на едно място", icon: "◈", desc: "Нито една възможност изпусната", feed: ["Запитване за реклама записано", "Гореща оферта маркирана", "Партньорство в проследяване"] },
    ],
    studio: "content", studioTitle: "Студио за съдържание",
    brands: ["instagram", "facebook", "tiktok", "youtube", "messenger", "gmail", "meta"],
  },
  shop: {
    headline: "Магазинът Ви продава,", headlineAccent: "докато спите.",
    sub: "Реклами, поръчки, отговори и справки — автоматизирани. Вие гледате как влизат продажбите, без да висите на телефона.",
    kpis: [
      { label: "Поръчки / месец", value: 312 },
      { label: "Оборот", value: 48, prefix: "€", suffix: "K" },
      { label: "ROAS реклами", value: 4, suffix: "×", steady: true },
      { label: "Отговорени запитвания", value: 980 },
      { label: "Публикации", value: 124 },
    ],
    autos: [
      { key: "ads", name: "Meta реклами + ретаргет", icon: "✦", desc: "Продажби от реклами на автопилот", feed: ["Ретаргет кампания пусната", "Бюджет към печелившия продукт", "Нова продажба от реклама"] },
      { key: "social", name: "Соц. присъствие + постове", icon: "✎", desc: "Редовно съдържание без усилие", feed: ["Пост за нов продукт публикуван", "Story с промоция качено", "Reels за бестселър готов"] },
      { key: "orders", name: "Поръчки → CRM", icon: "◈", desc: "Всяка поръчка подредена", feed: ["Нова поръчка #8841 записана", "Адрес валидиран за доставка", "Куриерът уведомен автоматично"] },
      { key: "reports", name: "Справки + статистика", icon: "▦", desc: "Виждате какво работи", feed: ["Дневен отчет генериран", "Топ продукт за деня отчетен", "Изоставена количка засечена"] },
      { key: "assistant", name: "AI асистент за клиенти", icon: "❖", desc: "Отговаря на въпроси за секунди", feed: ["Въпрос за наличност обработен", "Статус на поръчка изпратен", "Запитване → продажба"] },
      { key: "content", name: "Авто-съдържание за продукти", icon: "▷", desc: "Описания и визии автоматично", feed: ["Описание на продукт генерирано", "Продуктово видео готово", "Банер за промоция създаден"] },
    ],
    studio: "shop", studioTitle: "Поръчки на живо + съдържание",
    brands: ["facebook", "instagram", "tiktok", "google", "whatsapp", "gmail", "meta"],
  },
  b2b: {
    headline: "Цялата фирма", headlineAccent: "в една система.",
    sub: "CRM, оферти, фактури, проекти и отчети — свързани и автоматизирани. Пълен контрол върху всеки клиент и всяко евро.",
    kpis: [
      { label: "Активни лийдове", value: 142, steady: true },
      { label: "Сделки / месец", value: 28 },
      { label: "Оборот", value: 167, prefix: "€", suffix: "K" },
      { label: "Оферти", value: 64 },
      { label: "Фактури", value: 91 },
    ],
    autos: [
      { key: "crm", name: "CRM: лийд → оферта → сделка", icon: "⇄", desc: "Всеки клиент проследен докрай", feed: ["Лийд преместен в „Оферта“", "Сделка спечелена — €12K", "Дубликат обединен"] },
      { key: "report", name: "Reporting + дашборди", icon: "▦", desc: "Живи числа за управителя", feed: ["Седмичен отчет изпратен", "KPI обновени в реално време", "Прогноза за месеца преизчислена"] },
      { key: "erp", name: "ERP: фактури, проекти", icon: "₿", desc: "Документи и пари под контрол", feed: ["Фактура №2026-0142 издадена", "Плащане маркирано", "Проект придвижен към доставка"] },
      { key: "site", name: "Сайт + лийд форми", icon: "◎", desc: "Запитванията влизат автоматично", feed: ["Форма от сайта → нов лийд", "Чат запитване поето", "Обаждане транскрибирано"] },
      { key: "followup", name: "Follow-up машина", icon: "↻", desc: "Никой клиент не пропада", feed: ["Напомняне за оферта изпратено", "Follow-up #2 насрочен", "Замълчал клиент върнат"] },
      { key: "docs", name: "Документи + е-подпис", icon: "◆", desc: "Договори за минути", feed: ["Договор изпратен за подпис", "Документ подписан електронно", "Архив обновен"] },
      { key: "it", name: "IT / интеграции", icon: "✦", desc: "Свързваме каквото ползвате", feed: ["Интеграция със счетоводство", "Данни синхронизирани", "Бекъп завършен"] },
    ],
    studio: "crm", studioTitle: "CRM поток на живо",
    brands: ["linkedin", "google", "googleads", "gmail", "facebook", "telegram", "meta"],
  },
  proizvodstvo: {
    headline: "Целият цех —", headlineAccent: "в реално време.",
    sub: "Поръчки, машини, склад и качество на един екран. Виждате всяко забавяне още преди да е станало проблем.",
    kpis: [
      { label: "Изпълнени поръчки", value: 856 },
      { label: "Спестено време", value: 47, suffix: "ч" },
      { label: "Машини на линия", value: 13, steady: true },
      { label: "Качество", value: 96, suffix: "%" },
      { label: "Проследени партиди", value: 1240 },
    ],
    autos: [
    { key: "plan", name: "План на производството", icon: "⬢", desc: "Графиците се подреждат сами", feed: ["График за смяната публикуван", "Суровини заведени на склад", "Линия №4 пусната"] },
    { key: "quality", name: "Контрол на качеството", icon: "✦", desc: "Всяка партида проверена", feed: ["Партида №812 приета", "Дефект отбелязан в системата", "Протокол за качество издаден"] },
    { key: "stock", name: "Склад и материали", icon: "⊞", desc: "Наличностите се водят сами", feed: ["Склад №2 попълнен", "Заявка за материал приета", "Изписване от склада записано"] },
    { key: "maint", name: "Поддръжка на машините", icon: "✎", desc: "Предупреждава преди авария", feed: ["Профилактика на преса №2 извършена", "Смяна на масло отчетена", "Технически преглед завършен"] },
    { key: "orders", name: "Проследяване на поръчки", icon: "⇄", desc: "Клиентът вижда докъде е стигнало", feed: ["Поръчка придвижена в цеха", "Пратка предадена на куриер", "Клиентът уведомен за готовност"] },
    { key: "waste", name: "Отчет за брака", icon: "◎", desc: "Загубите излизат наяве", feed: ["Брак от смяната отчетен", "Седмичен отчет генериран", "Анализ подготвен за преглед"] },
    ],
    studio: "crm", studioTitle: "Производството на живо",
    wonMsg: "Поръчка изпълнена", wonKpi: 0,
    stages: ["Заявка", "Планиран", "В цеха", "Готов"],
    brands: ["linkedin", "gmail", "google", "meta"],
  },
  schetovodstvo: {
    headline: "Документите се движат", headlineAccent: "без Вас.",
    sub: "Фактури, ДДС, банка и заплати вървят по график. Оставате със свободно време за клиентите, не за папките.",
    kpis: [
      { label: "Обработени фактури", value: 1245 },
      { label: "Спестено време", value: 186, suffix: "ч" },
      { label: "Точност на данните", value: 99, suffix: "%" },
      { label: "Генерирани справки", value: 540 },
      { label: "Обслужени фирми", value: 63, steady: true },
    ],
    autos: [
    { key: "invoice", name: "Издаване на фактури", icon: "✎", desc: "Готови и изпратени автоматично", feed: ["Фактура №2026-0340 издадена", "Фактура изпратена по имейл", "Клиентът потвърди получаване"] },
    { key: "vat", name: "ДДС и декларации", icon: "⬢", desc: "Срокът не се изпуска", feed: ["Дневник по ДДС подготвен", "Декларацията подадена в НАП", "Протоколът потвърден"] },
    { key: "bank", name: "Банкови извлечения", icon: "⇄", desc: "Плащанията се разнасят сами", feed: ["Извлечение импортирано", "Плащанията разнесени по фактури", "Салдото изравнено"] },
    { key: "salary", name: "Заплати и осигуровки", icon: "✶", desc: "Ведомостта излиза навреме", feed: ["Ведомостта изготвена", "Осигуровките начислени", "Фишовете разпратени"] },
    { key: "law", name: "Промени в закона", icon: "◎", desc: "Системата се обновява сама", feed: ["Нова наредба отразена", "Данъчните ставки обновени", "Клиентите уведомени за промяната"] },
    { key: "report", name: "Справки за собственика", icon: "◐", desc: "Числата са налични по всяко време", feed: ["Отчет за печалбата готов", "Разходите обобщени по пера", "Прогнозата преизчислена"] },
    ],
    studio: "crm", studioTitle: "Документи на живо",
    wonMsg: "Декларация подадена", wonKpi: 3,
    stages: ["Постъпил", "Обработка", "За подпис", "Подаден"],
    brands: ["gmail", "google", "linkedin", "viber"],
  },
  ohrana: {
    headline: "Обектите Ви —", headlineAccent: "под око денонощно.",
    sub: "Камери, достъп и аларми на едно табло. Получавате сигнал в секундата, а записите се пазят подредени.",
    kpis: [
      { label: "Активни камери", value: 487, steady: true },
      { label: "Спестено време", value: 320, suffix: "ч" },
      { label: "Обработени сигнали", value: 156 },
      { label: "Обекти под наблюдение", value: 24, steady: true },
      { label: "Часа архив", value: 89, suffix: "K" },
    ],
    autos: [
    { key: "motion", name: "Засичане на движение", icon: "✦", desc: "Сигнал в момента на събитието", feed: ["Камера №4 засече движение", "Известие изпратено до охраната", "Записът запазен"] },
    { key: "access", name: "Контрол на достъпа", icon: "◈", desc: "Кой влиза и кога — записано", feed: ["Карта №5 сканирана", "Служителят допуснат", "Влизането вписано в дневника"] },
    { key: "archive", name: "Архив на записите", icon: "⬢", desc: "Старите записи се подреждат сами", feed: ["Записите от седмицата архивирани", "Място на диска освободено", "Копие качено в облака"] },
    { key: "alarm", name: "Аларма и реакция", icon: "✶", desc: "Никой сигнал не остава без отговор", feed: ["Алармата задействана", "Операторът поел случая", "Клиентът уведомен по телефон"] },
    { key: "night", name: "Нощен режим", icon: "◐", desc: "Осветлението и камерите се превключват сами", feed: ["Нощният режим включен", "Прожекторите активирани", "Чувствителността повишена"] },
    { key: "check", name: "Проверка на системата", icon: "⊞", desc: "Повредена камера се хваща веднага", feed: ["Всички камери проверени", "Камера №9 обявена за офлайн", "Техникът уведомен автоматично"] },
    ],
    studio: "crm", studioTitle: "Сигнали на живо",
    wonMsg: "Обект в наблюдение", wonKpi: 3,
    stages: ["Оглед", "Оферта", "Монтаж", "Активен"],
    brands: ["viber", "whatsapp", "gmail", "telegram"],
  },
  hotel: {
    headline: "Нито едно обаждане —", headlineAccent: "на земята.",
    sub: "Телефонът се вдига и в три през нощта, запитването получава отговор за минути, а отзивът се иска сам след всяко напускане.",
    kpis: [
      { label: "Вдигнати обаждания", value: 312 },
      { label: "Спестено време", value: 96, suffix: "ч" },
      { label: "Директни резервации", value: 47 },
      { label: "Нови отзива", value: 68 },
      { label: "Заетост", value: 78, suffix: "%", steady: true },
    ],
    autos: [
      { key: "phone", name: "Гласов агент на рецепцията", icon: "✆", desc: "Вдига денонощно, на три езика", feed: ["Обаждане в 23:40 — агентът вдигна", "Свободна стая за уикенда потвърдена", "Резервацията записана в таблото"] },
      { key: "inbox", name: "Запитвания от всички канали", icon: "◈", desc: "Сайт, Messenger, Instagram, имейл", feed: ["Запитване от сайта на английски", "Отговор с цени изпратен за 2 минути", "Гостът поиска втора стая"] },
      { key: "booking", name: "Директна резервация", icon: "⬢", desc: "Без комисионна за платформите", feed: ["Стаята запазена директно", "Капарото платено онлайн", "Потвърждението тръгна по имейл"] },
      { key: "stay", name: "Писмата около престоя", icon: "✶", desc: "Преди пристигане и след напускане", feed: ["Упътване изпратено 3 дни по-рано", "Гостът се настани", "Благодарност и молба за отзив"] },
      { key: "reviews", name: "Отзиви и репутация", icon: "★", desc: "Молбата тръгва сама, отговорът е готов", feed: ["Нов отзив в Google — 5 звезди", "Отговорът предложен за одобрение", "Оценката се вдигна на 9,3"] },
      { key: "social", name: "Мрежите по график", icon: "◐", desc: "Месецът е готов предварително", feed: ["Публикацията за басейна излезе", "Коментар с въпрос за цена — отговорен", "Три нови запитвания от Instagram"] },
    ],
    studio: "content", studioTitle: "Публикации на живо",
    wonMsg: "Резервация потвърдена", wonKpi: 2,
    stages: ["Запитване", "Оферта", "Резервация", "Настанен"],
    brands: ["viber", "whatsapp", "gmail", "telegram"],
  },
  reciklirane: {
    headline: "Целият цикъл", headlineAccent: "под контрол.",
    sub: "Събиране, сортиране, документи и отчети на едно място. Всяка партида е проследима от контейнера до везната.",
    kpis: [
      { label: "Обработени тонове", value: 342 },
      { label: "Спестено време", value: 54, suffix: "ч" },
      { label: "Активни партньори", value: 87, steady: true },
      { label: "Обслужени контейнери", value: 1240 },
      { label: "Проследени партиди", value: 1580 },
    ],
    autos: [
    { key: "routes", name: "Оптимизация на маршрути", icon: "⬢", desc: "По-малко километри за същия обем", feed: ["Маршрут №42 приключен", "Камион №14 натоварен", "Маршрутът за утре преизчислен"] },
    { key: "permits", name: "Разрешителни и срокове", icon: "▦", desc: "Нито един срок не се изпуска", feed: ["Разрешително №88 подготвено", "Срокът проверен", "Документите качени в архива"] },
    { key: "stock", name: "Наличности по материали", icon: "◈", desc: "Виждате какво имате в момента", feed: ["Партида №405 приета", "Количествата обновени", "Складът инвентаризиран"] },
    { key: "notify", name: "Известия за извозване", icon: "⇄", desc: "Клиентът знае кога идвате", feed: ["Известието изпратено", "Графикът потвърден", "Датата съгласувана с клиента"] },
    { key: "audit", name: "Екологични отчети", icon: "✎", desc: "Отчетът към институциите е готов", feed: ["Месечният отчет изготвен", "Данните за партидите проверени", "Справката подадена"] },
    { key: "sensors", name: "Ниво на контейнерите", icon: "◐", desc: "Отивате само там, където е пълно", feed: ["Сензорът отчете 80% пълнота", "Контейнерът добавен в маршрута", "Сигналът обработен"] },
    ],
    studio: "crm", studioTitle: "Партидите на живо",
    wonMsg: "Партида отчетена", wonKpi: 4,
    stages: ["Заявка", "Извозване", "Сортиране", "Отчетен"],
    brands: ["google", "whatsapp", "gmail", "googleads"],
  },
  dokumenti: {
    headline: "Всеки документ", headlineAccent: "намерен за секунди.",
    sub: "Сканирате веднъж и системата разпознава, подрежда и напомня. Хартията спира да се губи между бюрата.",
    kpis: [
      { label: "Архивирани документи", value: 1482 },
      { label: "Спестено време", value: 54, suffix: "ч" },
      { label: "Спазени срокове", value: 98, suffix: "%" },
      { label: "Обработени заявки", value: 389 },
      { label: "Дигитализирани папки", value: 217 },
    ],
    autos: [
    { key: "archive", name: "Автоматичен архив", icon: "⬢", desc: "Старите преписки се прибират сами", feed: ["Документът архивиран", "Срокът за съхранение отчетен", "Папката преместена в архива"] },
    { key: "ocr", name: "Разпознаване на текст", icon: "✎", desc: "Търсите вътре в сканираното", feed: ["Сканираният документ разчетен", "Данните извлечени", "Файлът станал търсим"] },
    { key: "approve", name: "Съгласуване и подпис", icon: "⇄", desc: "Одобрението минава за минути", feed: ["Заявката изпратена за одобрение", "Документът подписан от управителя", "Процесът приключен"] },
    { key: "remind", name: "Напомняния за срокове", icon: "◈", desc: "Договорът не изтича неусетно", feed: ["Наближаващ срок засечен", "Отговорникът уведомен", "Напомнянето изпратено"] },
    { key: "access", name: "Кой какво е видял", icon: "▦", desc: "Всеки достъп остава в дневника", feed: ["Достъпът разрешен", "Действието записано в дневника", "Правата проверени"] },
    { key: "tags", name: "Автоматично класиране", icon: "✦", desc: "Документът сам си намира мястото", feed: ["Етикетът поставен", "Видът на документа разпознат", "Данните за търсене записани"] },
    ],
    studio: "crm", studioTitle: "Документите на живо",
    wonMsg: "Документ архивиран", wonKpi: 0,
    stages: ["Постъпил", "Разчетен", "За одобрение", "Архивиран"],
    brands: ["gmail", "google", "linkedin", "viber"],
  },
  transport: {
    headline: "Всяка пратка", headlineAccent: "и всеки курс — видими.",
    sub: "Курсове, шофьори, документи и клиенти в една система. Знаете къде е товарът, без да звъните на никого.",
    kpis: [
      { label: "Доставени пратки", value: 1248 },
      { label: "Спестено време", value: 154, suffix: "ч" },
      { label: "Камиони на път", value: 43, steady: true },
      { label: "Изминати километри", value: 89, suffix: "K" },
      { label: "Доставки в срок", value: 97, suffix: "%" },
    ],
    autos: [
    { key: "track", name: "Проследяване на пратки", icon: "◈", desc: "Клиентът пита по-рядко", feed: ["Статусът обновен", "Доставката потвърдена", "Разтоварването отчетено"] },
    { key: "routes", name: "Планиране на курсове", icon: "⇄", desc: "По-малко празни курсове", feed: ["Маршрутът преизчислен", "Курсът разпределен на шофьор", "Времето за път скъсено"] },
    { key: "docs", name: "Транспортни документи", icon: "▦", desc: "ЧМР и товарителници автоматично", feed: ["ЧМР издадена", "Товарителницата изпратена", "Разрешителното приложено"] },
    { key: "drivers", name: "Дневник на шофьорите", icon: "✎", desc: "Часовете се водят сами", feed: ["Смяната записана", "Часовете зад волана отчетени", "Почивката потвърдена"] },
    { key: "fleet", name: "Поддръжка на автопарка", icon: "⬢", desc: "Прегледът не изненадва", feed: ["Сервизът планиран", "Технически преглед отчетен", "Ремонтът приключен"] },
    { key: "notify", name: "Известия до клиента", icon: "▷", desc: "Знае кога да чака", feed: ["Известието изпратено", "Часът на доставка потвърден", "Получателят уведомен"] },
    ],
    studio: "crm", studioTitle: "Курсовете на живо",
    wonMsg: "Пратка доставена", wonKpi: 0,
    stages: ["Заявка", "Натоварен", "В движение", "Доставен"],
    brands: ["viber", "whatsapp", "gmail", "google"],
  },
};


/* ---------- helpers ---------- */
const rid = (() => { let n = 1; return () => n++; })();
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const clock = () => new Date().toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmt = (n: number) => Math.round(n).toLocaleString("bg-BG");
/* трепти около базата в границите −1…+2, без да минава над тавана */
const jitter = (v: number, base: number, cap = Infinity) => {
  if (Math.random() > 0.45) return v;
  const next = v + (Math.random() > 0.5 ? 1 : -1);
  return Math.max(base - 1, Math.min(next, base + 2, cap));
};

function useInterval(cb: () => void, delay: number | null) {
  const saved = useRef(cb);
  useEffect(() => { saved.current = cb; }, [cb]);
  useEffect(() => { if (delay === null) return; const id = setInterval(() => saved.current(), delay); return () => clearInterval(id); }, [delay]);
}

type FeedItem = { id: number; t: string; name: string; text: string };
type Order = { id: number; name: string; item: string; sum: number };
type Lead = { id: number; name: string; stage: number };
type Card = { id: number; title: string; published: boolean; kind: string };

const SHOP_ITEMS = ["Суитшърт", "Маратонки", "Чанта", "Парфюм", "Часовник", "Слушалки", "Яке", "Шапка"];
const NAMES = ["Г. Иванов", "С. Петрова", "М. Костов", "Е. Димитрова", "Н. Стоянов", "Р. Колева", "Д. Маринов", "А. Николова"];
const CRM_STAGES = ["Нов", "Контакт", "Оферта", "Сделка"];

export function VerticalDemo({ vertical, kontakt }: { vertical: Vertical; kontakt?: DemoKontakt }) {
  const cfg = CONFIGS[vertical];
  // кадърът на диорамата е най-голямото на първия екран: заявява се още в <head>
  preload(`/demo-3d/${TEMA_BRANSH[vertical]}.webp`, { as: "image", fetchPriority: "high" });
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [running, setRunning] = useState<Set<string>>(() => new Set(cfg.autos.slice(0, 3).map((a) => a.key)));
  const [kpi, setKpi] = useState<number[]>(() => cfg.kpis.map((k) => k.value));
  /* базата, около която трептят наличностите; спечелена сделка я вдига трайно */
  const base = useRef<number[]>(cfg.kpis.map((k) => k.value));
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [leads, setLeads] = useState<Lead[]>(() => NAMES.slice(0, 6).map((n, i) => ({ id: rid(), name: n, stage: i % 4 })));
  const [cards, setCards] = useState<Card[]>([]);
  const [busy, setBusy] = useState(false);
  const [topic, setTopic] = useState(vertical === "shop" ? "Промоция -20%" : "Нов проект");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { setMounted(true); }, []);

  const flash = useCallback((m: string) => { setToast(m); window.setTimeout(() => setToast(null), 2200); }, []);
  const pushFeed = useCallback((name: string, text: string) => {
    setFeed((f) => [{ id: rid(), t: clock(), name, text }, ...f].slice(0, 22));
  }, []);

  useInterval(() => {
    if (!mounted) return;
    const active = cfg.autos.filter((a) => running.has(a.key));
    if (!active.length) return;
    const a = pick(active);
    pushFeed(a.name, pick(a.feed));
    setKpi((prev) => prev.map((v, i) => {
      const k = cfg.kpis[i];
      // процентите играят леко нагоре и надолу, но никога не стигат 100
      if (k.suffix === "%") return jitter(v, base.current[i], 99);
      // наличностите не растат безкрайно — камионите на път си остават толкова
      if (k.steady) return jitter(v, base.current[i]);
      if (Math.random() <= 0.4) return v;
      return v + (i === 1 && k.prefix ? Math.floor(Math.random() * 2) : Math.floor(Math.random() * 3));
    }));
    if (cfg.studio === "shop" && a.key === "orders" && Math.random() > 0.4) {
      setOrders((o) => [{ id: rid(), name: pick(NAMES), item: pick(SHOP_ITEMS), sum: 30 + Math.floor(Math.random() * 220) }, ...o].slice(0, 8));
    }
  }, 1600);

  const toggle = useCallback((k: string) => {
    setRunning((prev) => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  }, []);

  const genCard = (kind: string) => {
    if (busy) return;
    setBusy(true);
    window.setTimeout(() => {
      setCards((c) => [{ id: rid(), title: topic, published: false, kind }, ...c].slice(0, 8));
      setBusy(false);
      flash("Готово ✓");
      pushFeed(cfg.studio === "shop" ? "Авто-съдържание" : "Студио", `${kind}: ${topic}`);
    }, 900);
  };

  const advance = (id: number) => {
    const last = (cfg.stages ?? CRM_STAGES).length - 1;
    const wi = cfg.wonKpi ?? 1;
    setLeads((ls) => ls.map((l) => {
      if (l.id !== id) return l;
      const ns = Math.min(last, l.stage + 1);
      if (ns === last && l.stage !== last) {
        if (cfg.kpis[wi].suffix !== "%") {
          base.current[wi] += 1;
          setKpi((kv) => kv.map((v, i) => (i === wi ? v + 1 : v)));
        }
        pushFeed("CRM", `${cfg.wonMsg ?? "Сделка спечелена"} — ${l.name}`);
      }
      return { ...l, stage: ns };
    }));
  };

  return (
    <div className={`vd-root${kontakt ? "" : " vd-sait"} ${montserratPm.variable} ${commissionerPm.variable}`}>
      <style>{CSS}</style>

      <header className="vd-hud">
        {kontakt ? (
          <a className="vd-back" href={vitrinaNaKontakt(kontakt)}>← Видео отзиви</a>
        ) : (
          <a className="vd-back" href="/demo">← Всички демота</a>
        )}
        <div className="vd-brand"><span className="vd-dot" />ProMarketing OS</div>
        <div className="vd-clock"><LiveClock /></div>
      </header>

      <nav className="vd-switch" aria-label="Демота по браншове">
        <span className="vd-switch-l">Вижте друг бранш:</span>
        <div className="vd-switch-row">
          {VERTICAL_ORDER.map((slug) => (
            <a key={slug} href={kontakt ? demoNaKontakt(kontakt, slug) : `/demo/${slug}`}
               className={`vd-pill${slug === vertical ? " vd-pill-on" : ""}`}
               aria-current={slug === vertical ? "page" : undefined}>
              {VERTICALS[slug].pill}
            </a>
          ))}
        </div>
      </nav>

      <div className="vd-main">
        <DemoDiorama tema={TEMA_BRANSH[vertical]} kade="desktop" className={dk.plava} />
        {!kontakt && (
          <nav aria-label="Трохи" className="vd-trohi">
            <a href="/">Начало</a><span>/</span><a href="/demo">Живо демо</a><span>/</span><span>{VERTICALS[vertical].name}</span>
          </nav>
        )}
        {kontakt ? (
          // партньорската витрина (/t/<slug>/demo) си носи свой H1: тук остава H2, както досега
          <h2 className="vd-h1">{cfg.headline} <span className="vd-marker">{cfg.headlineAccent}</span></h2>
        ) : (
          <>
            {/* Единственият H1 на страницата; vertical-seo.tsx започва с „Накратко“. */}
            <h1 className="vd-h1">{VERTICAL_SEO[vertical].h1}</h1>
            <p className="vd-kuka">{cfg.headline} <span className="vd-marker">{cfg.headlineAccent}</span></p>
          </>
        )}
        <DemoDiorama tema={TEMA_BRANSH[vertical]} kade="telefon" className={dk.podH1} />
        <p className="vd-sub">{cfg.sub}</p>
        <div className="vd-brands">
          {cfg.brands.map((k) => { const b = BRANDS[k]; const Icon = b.Icon; return (
            <span className="vd-brand-chip" key={k} title={b.name} style={{ "--bc": k === "tiktok" ? "#1c1917" : b.color } as React.CSSProperties}><Icon /></span>
          ); })}
        </div>
        <div className={dk.sled} />

        {!mounted ? <p className="vd-zarezhda">Зареждам демото…</p> : <>
        <div className="vd-kpis">
          {cfg.kpis.map((k, i) => (
            <div className="vd-kpi" key={k.label}>
              <div className="vd-kpi-v">{k.prefix || ""}{fmt(kpi[i])}{k.suffix || ""}</div>
              <div className="vd-kpi-l">{k.label}</div>
            </div>
          ))}
        </div>

        <div className="vd-cols">
          <section className="vd-card">
            <div className="vd-card-h"><span className="vd-card-t">Автоматизации в темплейта</span><span className="vd-live"><span className="vd-pulse" /> {running.size} активни</span></div>
            <div className="vd-autos">
              {cfg.autos.map((a) => {
                const on = running.has(a.key);
                return (
                  <button key={a.key} className={`vd-auto ${on ? "is-on" : ""}`} onClick={() => toggle(a.key)}>
                    <span className="vd-auto-ico">{a.icon}</span>
                    <span className="vd-auto-main"><span className="vd-auto-name">{a.name}</span><span className="vd-auto-desc">{a.desc}</span></span>
                    <span className={`vd-auto-sw ${on ? "is-on" : ""}`}><span className="vd-knob" /></span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="vd-card">
            <div className="vd-card-h"><span className="vd-card-t">Жив поток</span><span className="vd-live"><span className="vd-pulse" /> live</span></div>
            <div className="vd-feed">
              <AnimatePresence initial={false}>
                {feed.length === 0 && <div className="vd-empty">Пуснете автоматизация, за да тръгне потокът…</div>}
                {feed.map((f) => (
                  <motion.div key={f.id} layout={!reduce} initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="vd-feed-row">
                    <span className="vd-feed-t">{f.t}</span><span className="vd-feed-n">{f.name}</span><span className="vd-feed-x">{f.text}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        </div>

        {/* Студио */}
        <section className="vd-card vd-studio">
          <div className="vd-card-h"><span className="vd-card-t">{cfg.studioTitle}</span></div>

          {cfg.studio === "crm" ? (
            <div className="vd-board">
              {(cfg.stages ?? CRM_STAGES).map((s, si) => (
                <div className="vd-col" key={s}>
                  <div className="vd-col-h">{s}<span>{leads.filter((l) => l.stage === si).length}</span></div>
                  <div className="vd-col-b">
                    <AnimatePresence initial={false}>
                      {leads.filter((l) => l.stage === si).map((l) => (
                        <motion.div key={l.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="vd-lead">
                          <span>{l.name}</span>
                          {l.stage < (cfg.stages ?? CRM_STAGES).length - 1 ? <button onClick={() => advance(l.id)} className="vd-lead-b">напред →</button> : <span className="vd-won">✓</span>}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="vd-studio-grid">
              <div className="vd-studio-panel">
                <label className="vd-label" htmlFor="vd-tema">{cfg.studio === "shop" ? "Тема за продуктов пост" : "Тема за съдържание"}</label>
                <input id="vd-tema" className="vd-input" value={topic} onChange={(e) => setTopic(e.target.value)} />
                <div className="vd-gen-row">
                  <button className="vd-btn" disabled={busy} onClick={() => genCard("Пост")}>{busy ? "…" : "✎ Пост"}</button>
                  <button className="vd-btn" disabled={busy} onClick={() => genCard(cfg.studio === "shop" ? "Видео" : "Reel")}>{busy ? "…" : (cfg.studio === "shop" ? "▷ Видео" : "▷ Reel")}</button>
                </div>
                {cfg.studio === "shop" && (
                  <div className="vd-orders">
                    <div className="vd-orders-h">Поръчки на живо</div>
                    <AnimatePresence initial={false}>
                      {orders.length === 0 && <div className="vd-empty" style={{ padding: "10px 2px" }}>Пуснете „Поръчки → CRM“…</div>}
                      {orders.map((o) => (
                        <motion.div key={o.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="vd-order">
                          <span>{o.name}</span><span className="vd-order-i">{o.item}</span><span className="vd-order-s">€{o.sum}</span>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
              <div className="vd-cards">
                {cards.length === 0 && <div className="vd-empty">Генерирайте първото съдържание.</div>}
                <AnimatePresence initial={false}>
                  {cards.map((c) => (
                    <motion.div key={c.id} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="vd-content-card">
                      <div className="vd-cc-thumb">{c.kind === "Пост" ? "✎" : "▷"}</div>
                      <div className="vd-cc-body"><div className="vd-cc-kind">{c.kind}</div><div className="vd-cc-title">{c.title}</div></div>
                      <button className={`vd-cc-btn ${c.published ? "is-pub" : ""}`} onClick={() => { setCards((cs) => cs.map((x) => x.id === c.id ? { ...x, published: !x.published } : x)); flash(c.published ? "Свалено" : "Публикувано ✓"); }}>{c.published ? "✓" : "↑ Публикувай"}</button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </section>
        </>}

        {kontakt ? (
          <div className="vd-cta-row">
            <a className="vd-cta" href={`tel:${kontakt.tel}`}><span>📞 Обадете се на {kontakt.ime} · <span style={{ whiteSpace: "nowrap" }}>{kontakt.telefon}</span></span></a>
            {kontakt.viber && <a className="vd-cta" href={kontakt.viber}>💬 Пишете във Viber</a>}
            <a className="vd-cta" href={vitrinaNaKontakt(kontakt)}>▶ Видео отзиви от клиенти</a>
          </div>
        ) : (
          <>
            <div className="vd-cta-row">
              <PrizivVrazka location="demo_bransh" className="vd-cta vd-cta-cherven">{PRIZIV.buton}</PrizivVrazka>
              <a className="vd-cta" href="/demo">← Всички демота</a>
            </div>
            <p className="vd-obeshtanie">{PRIZIV.obeshtanie}</p>
          </>
        )}
      </div>

      <AnimatePresence>
        {toast && <motion.div className="vd-toast" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>{toast}</motion.div>}
      </AnimatePresence>
    </div>
  );
}

function LiveClock() {
  const [t, setT] = useState("--:--:--");
  useEffect(() => { setT(clock()); const id = setInterval(() => setT(clock()), 1000); return () => clearInterval(id); }, []);
  return <>{t}</>;
}

const CSS = `

/* 24.12.2026: браншовите демота са в зелената гама на сайта (app/v2/zeleno.css): светлозелен
   фон, бели карти с тънък кант, тъмнозелен акцент, червен само бутонът за записване.
   Шрифтовете са тези на сайта (Montserrat + Commissioner). */
.vd-root{--ac:#17693a;--ac-ink:#0f4d2a;--vd-mark:#cdeccf;--vd-tint:#f0f7f1;
  --d-display:var(--font-pm),system-ui,sans-serif;--d-body:var(--font-pm-text),system-ui,sans-serif;
  position:relative;min-height:100vh;overflow:clip;background:var(--d-bg);color:var(--d-text);font-family:var(--d-body);}
.vd-sait{padding-top:84px;}
@media(min-width:768px){.vd-sait{padding-top:96px;}}
.vd-root *{box-sizing:border-box;}
.vd-root button{font-family:inherit;cursor:pointer;}
.vd-root :is(a,button,input):focus-visible{outline:3px solid var(--ac);outline-offset:2px;}

.vd-hud{display:flex;align-items:center;justify-content:space-between;gap:14px;max-width:1120px;margin:0 auto;padding:6px 26px;}
.vd-back{flex:1;color:var(--ac);text-decoration:none;font-size:14px;font-weight:700;min-height:44px;display:flex;align-items:center;white-space:nowrap;}
.vd-back:hover{text-decoration:underline;text-underline-offset:4px;}
.vd-brand{display:flex;align-items:center;gap:9px;font-family:var(--d-display);font-weight:800;font-size:16px;white-space:nowrap;flex:none;}
.vd-dot{width:10px;height:10px;border-radius:50%;background:var(--ac);}
.vd-clock{font-size:13px;font-variant-numeric:tabular-nums;color:var(--d-faint);flex:1;text-align:right;white-space:nowrap;}

.vd-switch{display:flex;align-items:center;gap:12px;max-width:1120px;margin:0 auto;padding:6px 26px 0;}
.vd-switch-l{flex:none;font-size:13px;font-weight:700;color:var(--d-faint);}
.vd-switch-row{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;padding:4px 2px;}
.vd-switch-row::-webkit-scrollbar{display:none;}
.vd-pill{flex:none;display:flex;align-items:center;min-height:36px;padding:0 15px;border:1px solid var(--d-line);border-radius:999px;font-size:13.5px;font-weight:600;color:var(--d-dim);text-decoration:none;white-space:nowrap;background:#fff;transition:border-color .18s;}
.vd-pill:hover{color:var(--ac-ink);border-color:var(--ac);}
.vd-pill-on,.vd-pill-on:hover{color:#fff;background:var(--ac);border-color:var(--ac);}
@media(max-width:720px){.vd-switch{padding:4px 14px 0;gap:9px;}.vd-switch-l{display:none;}.vd-hud{padding:4px 14px;}.vd-pill{min-height:44px;}}
@media(max-width:440px){.vd-hud{gap:8px;}.vd-back{font-size:13px;}.vd-brand{font-size:14px;gap:7px;}.vd-clock{font-size:12px;}}

.vd-main{position:relative;max-width:1120px;margin:0 auto;padding:36px 26px 72px;}
.vd-trohi{display:flex;flex-wrap:wrap;align-items:center;gap:0 10px;margin-bottom:8px;font-size:14px;color:var(--d-faint);}
.vd-trohi a{display:inline-flex;align-items:center;min-height:44px;color:var(--ac);font-weight:600;text-decoration:underline;text-underline-offset:4px;}
.vd-h1{font-family:var(--d-display);font-weight:800;font-size:clamp(28px,2vw + 18px,40px);line-height:1.12;letter-spacing:-.022em;margin:0;text-wrap:balance;}
.vd-kuka{font-family:var(--d-display);font-weight:700;font-size:clamp(18px,.9vw + 14px,24px);line-height:1.35;margin:18px 0 0;}
.vd-marker{background:linear-gradient(transparent 62%,var(--vd-mark) 62%);-webkit-box-decoration-break:clone;box-decoration-break:clone;}
.vd-sub{color:var(--d-dim);font-size:clamp(16px,.4vw + 14.5px,18px);line-height:1.65;max-width:582px;margin:12px 0 0;}
.vd-brands{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px;}
.vd-brand-chip{display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;font-size:20px;color:var(--bc);border:1px solid var(--d-line);background:#fff;}
.vd-zarezhda{min-height:60vh;margin:36px 0 0;font-size:15px;color:var(--d-faint);text-align:center;}

.vd-kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:13px;margin:36px 0 18px;}
.vd-kpi{border:1px solid var(--d-line);border-radius:14px;background:#fff;padding:18px 16px;}
.vd-kpi-v{font-family:var(--d-display);font-weight:800;font-size:23px;color:var(--ac-ink);line-height:1;font-variant-numeric:tabular-nums;}
.vd-kpi-l{font-size:13px;color:var(--d-dim);margin-top:7px;line-height:1.3;}

.vd-cols{display:grid;grid-template-columns:1.15fr 1fr;gap:16px;}
.vd-card{border:1px solid var(--d-line);border-radius:18px;background:#fff;padding:24px;min-width:0;}
.vd-card-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;}
.vd-card-t{font-family:var(--d-display);font-weight:800;font-size:16px;letter-spacing:-.012em;}
.vd-live{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--ac);white-space:nowrap;}
.vd-pulse{width:7px;height:7px;border-radius:50%;background:var(--ac);animation:vdp 1.8s infinite;}

.vd-autos{display:flex;flex-direction:column;gap:8px;}
.vd-auto{display:flex;align-items:center;gap:13px;width:100%;text-align:left;padding:13px 15px;border-radius:12px;border:1px solid var(--d-line);background:#fff;transition:background .2s,border-color .2s;}
/* изключеният агент бледнее само в иконата и ключа: текстът остава четим */
.vd-auto:not(.is-on) :is(.vd-auto-ico,.vd-auto-sw){opacity:.6;}
.vd-auto.is-on{border-color:var(--d-line-bright);background:var(--vd-tint);}
.vd-auto-ico{flex:none;width:40px;height:40px;border-radius:10px;border:1px solid var(--d-line);background:#fff;display:flex;align-items:center;justify-content:center;font-size:17px;color:var(--ac-ink);}
.vd-auto-main{flex:1;min-width:0;display:flex;flex-direction:column;}
.vd-auto-name{font-size:14.5px;font-weight:700;}
.vd-auto-desc{font-size:13px;color:var(--d-dim);margin-top:2px;}
.vd-auto-sw{flex:none;width:38px;height:21px;border-radius:20px;background:#c9d3cc;position:relative;transition:background .2s;}
.vd-auto-sw.is-on{background:var(--ac);}
.vd-knob{position:absolute;top:2px;left:2px;width:17px;height:17px;border-radius:50%;background:#fff;transition:left .2s;}
.vd-auto-sw.is-on .vd-knob{left:19px;}

.vd-feed{display:flex;flex-direction:column;gap:7px;max-height:330px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--d-line-bright) transparent;}
.vd-empty{color:var(--d-faint);font-size:13.5px;padding:16px 4px;line-height:1.5;}
.vd-feed-row{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:9px;background:var(--vd-tint);border:1px solid var(--d-line);}
.vd-feed-t{font-size:12px;font-variant-numeric:tabular-nums;color:var(--d-faint);}
.vd-feed-n{font-size:12.5px;font-weight:700;color:var(--ac-ink);}
.vd-feed-x{font-size:13px;color:var(--d-dim);line-height:1.4;}

.vd-studio{margin-top:16px;}
.vd-studio-grid{display:grid;grid-template-columns:320px 1fr;gap:16px;align-items:start;}
.vd-label{display:block;font-size:13px;color:var(--d-dim);margin-bottom:8px;font-weight:700;}
.vd-input{width:100%;padding:11px 13px;border-radius:10px;border:1px solid var(--d-line-bright);background:#fff;color:var(--d-text);font-size:15px;font-family:inherit;outline:none;}
.vd-input:focus{border-color:var(--ac);}
.vd-gen-row{display:flex;gap:9px;margin-top:11px;}
.vd-btn{flex:1;padding:11px;border-radius:10px;border:1.5px solid var(--d-line);background:#fff;color:var(--ac);font-size:14px;font-weight:700;transition:border-color .16s;}
.vd-btn:hover:not(:disabled){border-color:var(--ac);}
.vd-btn:disabled{opacity:.6;cursor:not-allowed;}

.vd-orders{margin-top:16px;border-top:1px solid var(--d-line);padding-top:13px;}
.vd-orders-h{font-size:13px;font-weight:700;color:var(--d-faint);margin-bottom:9px;}
.vd-order{display:grid;grid-template-columns:1fr auto auto;gap:9px;align-items:center;padding:8px 10px;border-radius:9px;background:var(--vd-tint);border:1px solid var(--d-line);margin-bottom:6px;font-size:13px;}
.vd-order-i{color:var(--d-dim);}
.vd-order-s{font-variant-numeric:tabular-nums;color:var(--ac-ink);font-weight:700;}

.vd-cards{display:grid;grid-template-columns:repeat(2,1fr);gap:11px;}
.vd-content-card{border:1px solid var(--d-line);border-radius:12px;background:#fff;overflow:hidden;}
.vd-cc-thumb{height:74px;display:flex;align-items:center;justify-content:center;font-size:24px;color:var(--vd-mark);background:#123d24;}
.vd-cc-body{padding:10px 12px 6px;}
.vd-cc-kind{font-size:12px;font-weight:700;color:var(--ac);}
.vd-cc-title{font-size:13.5px;font-weight:700;margin-top:3px;}
.vd-cc-btn{margin:0 12px 12px;padding:7px;width:calc(100% - 24px);border-radius:8px;border:1.5px solid var(--d-line);background:#fff;color:var(--ac);font-size:12.5px;font-weight:700;}
.vd-cc-btn.is-pub{border-color:var(--ac);background:var(--vd-mark);color:var(--ac-ink);}

.vd-board{display:grid;grid-template-columns:repeat(4,1fr);gap:11px;}
.vd-col{border:1px solid var(--d-line);border-radius:14px;background:var(--vd-tint);padding:14px;min-height:200px;}
.vd-col-h{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:700;color:var(--ac-ink);margin-bottom:10px;}
.vd-col-h span{font-size:12px;color:var(--d-faint);}
.vd-col-b{display:flex;flex-direction:column;gap:8px;}
.vd-lead{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 11px;border-radius:9px;border:1px solid var(--d-line);background:#fff;font-size:13px;}
.vd-lead-b{font-size:12.5px;color:var(--d-dim);background:none;border:1px solid var(--d-line);border-radius:7px;padding:4px 7px;transition:border-color .16s;}
.vd-lead-b:hover{color:var(--ac-ink);border-color:var(--ac);}
.vd-won{color:var(--ac);font-weight:700;}

.vd-cta-row{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:34px;}
.vd-cta{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:10px 26px;border-radius:10px;border:1.5px solid var(--d-line);background:#fff;color:var(--ac);font-family:var(--d-display);font-weight:700;font-size:15.5px;line-height:1.3;text-align:center;text-decoration:none;transition:border-color .15s,background .15s;}
.vd-cta:hover{border-color:var(--ac);}
/* червени: призивът към сайта и „Обадете се“ при партньорска витрина */
.vd-cta-cherven,.vd-cta-cherven:hover,.vd-cta[href^="tel:"],.vd-cta[href^="tel:"]:hover{border-color:transparent;background:#e3122a;color:#fff;font-weight:800;}
.vd-cta-cherven:hover,.vd-cta[href^="tel:"]:hover{background:#b90d20;}
.vd-obeshtanie{margin:12px 0 0;text-align:center;font-size:14.5px;color:var(--d-faint);}
@media(max-width:560px){.vd-cta{width:100%;padding-inline:12px;font-size:15px;}}

.vd-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:40;padding:12px 22px;border-radius:12px;background:#123d24;color:#fff;font-size:14px;font-weight:700;}

@keyframes vdp{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(.8)}}
@media(prefers-reduced-motion:reduce){.vd-root *{animation:none!important;transition:none!important;}}

@media(max-width:880px){
  .vd-kpis{grid-template-columns:repeat(2,1fr);}
  .vd-cols{grid-template-columns:1fr;}
  .vd-studio-grid{grid-template-columns:1fr;}
  .vd-cards{grid-template-columns:1fr 1fr;}
  .vd-board{grid-template-columns:1fr 1fr;}
  .vd-kpi:last-child:nth-child(odd){grid-column:1 / -1;}
}
/* 22.12.2026: на телефон колоните излизаха с 23px вдясно от картата (бутонът „напред“ не се свива) */
.vd-col,.vd-lead > span{min-width:0;}
.vd-lead > span{overflow-wrap:anywhere;}
@media(max-width:560px){
  .vd-main{padding:22px 14px 56px;}
  .vd-board{grid-template-columns:minmax(0,1fr);}
  .vd-col{min-height:0;}
  .vd-card{padding:18px 16px;}
  .vd-lead-b,.vd-cc-btn,.vd-btn{min-height:44px;}
  .vd-lead-b{padding:4px 12px;}
}
`;
