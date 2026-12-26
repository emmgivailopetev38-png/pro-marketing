import { PRIZIV } from "@/lib/site/priziv";

/* Надписите и връзките във футъра (FooterV2). Английският вариант е само за /en:
   главните страници, без тези, които имат смисъл само на български. */

type Grupa = { ime: string; vrazki: readonly (readonly [href: string, label: string])[] };
type Nadpisi = {
  opisanie: string;
  znachki: readonly [string, string];
  pokana: string;
  buton: string;
  kontakt: string;
  adres: string;
  vreme: string;
  uslugi: Grupa;
  sait: Grupa;
  pravni: Grupa;
  biskvitki: string;
  prava: string;
  mrezhi: string;
};

export const FUTAR: Record<"bg" | "en", Nadpisi> = {
  bg: {
    opisanie:
      "AI автоматизации, които превръщат рутината в растеж. Изграждаме AI агенти, CRM системи и софтуер по поръчка за български бизнеси.",
    znachki: ["Всичко на български", "AI агенти 24/7"],
    pokana: "Готов ли си?",
    buton: PRIZIV.buton,
    kontakt: "Контакт",
    adres: "Пловдив, България",
    vreme: "Работно време: пон-пет от 9:00 до 19:00",
    uslugi: {
      ime: "Услуги",
      vrazki: [
        ["/ai-avtomatizacia", "AI автоматизация"],
        ["/ai-agenti", "AI агенти"],
        ["/ai-chatbot", "AI чатбот"],
        ["/ai-crm", "AI CRM система"],
        ["/glasov-ai-agent", "Гласов AI агент"],
        ["/ai-marketing", "AI маркетинг"],
        ["/kibersigurnost", "Киберсигурност"],
        ["/ai-avtomatizacia-plovdiv", "AI автоматизация Пловдив"],
        ["/rakovodstva", "Ръководства"],
        ["/video", "Видео"],
        ["/ivailo-petev", "Ивайло Петев"],
        ["/kurs", "Курс за AI продажби"],
        ["/en", "English"],
      ],
    },
    sait: {
      ime: "Сайт",
      vrazki: [
        ["/portfolio", "Портфолио"],
        ["/uspehi", "Успехи"],
        ["/otzivi", "Отзиви"],
        ["/jarvis", "Jarvis"],
        ["/demo", "Живо демо"],
        ["/plan", "План и фази"],
        ["/ai-reshenia", "AI решения"],
        ["/partneri", "Партньори"],
        ["/robot", "Робот-работник"],
        ["/narachnik", "AI наръчник (PDF)"],
        ["/obuchenie-az", "Обучение, платено от държавата"],
        ["/obuchenia-s-vaucher", "Обучения с ваучер"],
      ],
    },
    pravni: {
      ime: "Правни",
      vrazki: [["/privacy", "Поверителност"], ["/terms", "Условия"], ["/cookies", "Бисквитки"]],
    },
    biskvitki: "Настройки на бисквитките",
    prava: "Всички права запазени.",
    mrezhi: "Последвай ме",
  },
  en: {
    opisanie: "We build AI agents, CRM systems and custom software for small and mid-sized businesses.",
    znachki: ["Bulgarian and English", "AI agents 24/7"],
    pokana: "Ready to talk?",
    buton: "Book a free consultation",
    kontakt: "Contact",
    adres: "Plovdiv, Bulgaria",
    vreme: "Working hours: Mon-Fri, 9:00 to 19:00",
    uslugi: {
      ime: "Services",
      vrazki: [
        ["/ai-avtomatizacia", "AI automation"],
        ["/ai-agenti", "AI agents"],
        ["/ai-chatbot", "AI chatbot"],
        ["/ai-crm", "AI CRM"],
        ["/glasov-ai-agent", "Voice AI agent"],
        ["/ai-marketing", "AI marketing"],
      ],
    },
    sait: {
      ime: "Site",
      vrazki: [
        ["/portfolio", "Portfolio"],
        ["/uspehi", "Results"],
        ["/otzivi", "Testimonials"],
        ["/demo", "Live demo"],
        ["/ivailo-petev", "Ivailo Petev"],
        ["/", "Български"],
      ],
    },
    pravni: {
      ime: "Legal",
      vrazki: [["/privacy", "Privacy"], ["/terms", "Terms"], ["/cookies", "Cookies"]],
    },
    biskvitki: "Cookie settings",
    prava: "All rights reserved.",
    mrezhi: "Follow me",
  },
};
