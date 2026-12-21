/**
 * Обучителните материали — кой файл за кого. Файловете живеят в
 * public/materiali/ (PDF + HTML), за да се теглят от телефона без вход в
 * базата. Ролята решава кое излиза първо; всички виждат ценоразписа само ако
 * модулът „Цени“ им е разрешен.
 */
import type { TeamModule, TeamRole } from "./types";

export interface Material {
  id: string;
  title: string;
  about: string;
  file: string;
  /** за кои роли е основен */
  roles: TeamRole[];
  /** ако е зададен — вижда се само с този модул */
  module?: TeamModule;
  minutes: number;
  /** файлът е само PDF (няма .html версия „за екрана“) */
  samoPdf?: true;
}

export const MATERIALS: Material[] = [
  {
    id: "onboarding-pari-s-ai",
    title: "Онбординг „Пари с AI“: от затворената сделка до първия сайт",
    about: "Какво става след „да“: плащането и TBI, какво записваш в CRM картона, отключването в Академията (akademia.ivailopetev.com) и в petevai.com, приветствието с 3-те линка, първият ден на клиента, бонусите (кой и кога), ритъмът за 4-те месеца, „Търсачът“ (фирми без сайт → демо с един клик → готово съобщение) и какво отговаряш на въпросите за petevai.com (свой Claude, кредити, шаблони, 30 %).",
    file: "/materiali/onboarding-pari-s-ai.pdf",
    roles: ["sales", "setter", "delivery", "manager", "owner"],
    minutes: 12,
  },
  {
    id: "dimitar-setter",
    title: "Наръчник на сетъра: как уговаряш срещи",
    about: "Денят ти в опашката, пълният скрипт за разговора, какво казваш при всяко възражение, как записваш всеки изход в CRM-а.",
    file: "/materiali/dimitar-setter.pdf",
    roles: ["setter", "owner"],
    minutes: 40,
  },
  {
    // 07.12.2026, оперативката: Сезер поиска пак B2B скрипта. Файлът е оригиналът, 1:1 (само PDF).
    id: "skript-seter-firmi",
    title: "Скрипт за сетъра · фирми (AI автоматизации)",
    about:
      "Обаждане до фирма, оставила контакт за AI автоматизация: начало → откриване → ситуацията → целта → квалификация → среща с два конкретни часа → видеото преди срещата. Отзад: какво записваш за всеки лийд, напомнянията 24 ч и 2 ч, ако не се появи.",
    file: "/materiali/skript-seter-firmi.pdf",
    roles: ["setter", "sales", "manager", "owner"],
    minutes: 10,
    samoPdf: true,
  },
  {
    // 07.12.2026, Ивайло: и скриптът за клоузърите при фирмите. Файлът е оригиналът, 1:1 (само PDF).
    id: "skript-kloozar-firmi",
    title: "Скрипт за клоузъра · фирми (AI автоматизации)",
    about:
      "Срещата с фирма: причината → ситуацията → болката в часове и пари → целта → последствията → резюме и презентация с демо. Удебеленото са основните реплики.",
    file: "/materiali/skript-kloozar-firmi.pdf",
    roles: ["sales", "manager", "owner"],
    minutes: 15,
    samoPdf: true,
  },
  {
    id: "ivan-delivery",
    title: "Наръчник по изпълнение: маркетинг и CRM системи",
    about: "Таблото с проектите и задачите, чеклистите по вид услуга, комуникацията с Ивайло и с клиента през CRM-а, стандартите за качество.",
    file: "/materiali/ivan-delivery.pdf",
    roles: ["delivery", "marketing", "owner"],
    minutes: 45,
  },
  {
    id: "prodavach-prezentacia",
    title: "Презентация: продавач в Pro Marketing — от основите до плащането",
    about: "Пълният наръчник като слайдове: какво продаваме и трите пътя за клиента, скриптът с всеки въпрос (защо го задаваш, какъв отговор търсиш, истински или фалшив), лостовете на миналото и времето, прерамкирането, новата идентичност, всички възражения с точните думи, затварянето, follow up, ролевите игри и процесът в CRM-а.",
    file: "/materiali/prodavach-prezentacia.pdf",
    roles: ["sales", "owner"],
    minutes: 150,
  },
  {
    id: "prodavach",
    title: "Наръчник на продавача: от среща до подписан клиент",
    about: "Подготовката, скриптът на разговора по етапи, възраженията, затварянето, какво записваш след срещата и как се плащат комисионните.",
    file: "/materiali/prodavach.pdf",
    roles: ["sales", "owner"],
    minutes: 90,
  },
  {
    id: "mentorska-programa",
    title: "Менторска програма: сам си правиш CRM, AI автоматизации и продаваш такива услуги",
    about: "8-седмичната програма модул по модул + скриптът, с който тя се продава.",
    file: "/materiali/mentorska-programa.pdf",
    roles: ["sales", "owner", "delivery"],
    minutes: 60,
  },
  {
    id: "ceni",
    title: "Ценоразпис за продавачите",
    about: "Всички услуги и нива, какво включва всяко, правилата за цената и как се казва на глас.",
    file: "/materiali/ceni.pdf",
    roles: ["sales", "owner"],
    module: "ceni",
    minutes: 20,
  },
];

export function materialsFor(role: TeamRole, canSeeModule: (m: TeamModule) => boolean): { mine: Material[]; other: Material[] } {
  const allowed = MATERIALS.filter((m) => !m.module || canSeeModule(m.module));
  // Мениджърът води и сетъри, и клоузъри — за него всичко е „негово“.
  if (role === "manager") return { mine: allowed, other: [] };
  return {
    mine: allowed.filter((m) => m.roles.includes(role)),
    other: allowed.filter((m) => !m.roles.includes(role)),
  };
}
