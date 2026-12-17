/**
 * Регистърът „демо → лийд“ (15.12.2026, Ивайло: „всяко демо, което се прави и изпраща,
 * автоматично да се записва навсякъде в CRM-а с линка и всичко“).
 *
 * Всяко лично демо (папка app/demo/<тема>/<име>/) влиза тук с един ред. Щом редът има
 * `contactId`, кронът (app/api/cron/lead-reminders) го записва сам в картона на човека
 * като „🎁 Демо: …“ — веднъж (ключ metadata.demo_path). Подстраниците (…/grit/obuchenie,
 * …/kk-homes/klient) са част от демото на родителя.
 *
 * `lichno` — лийдът е при Ивайло (не е на екипа): екипът не вижда реда, както не вижда
 * личните му хора в „Лийдове“ и срещите му в „Календар“.
 *
 * Чисто — без база; ползват го и маякът (lib/crm/demo-views.ts), и клиентски части.
 */

export interface DemoZapis {
  /** „/demo/interior/iliyan“ — без наклонена черта накрая и без ?k= */
  path: string;
  /** contacts.id на лийда; null — още няма картон (виж отчета/страницата „Демота“) */
  contactId: string | null;
  /** за кого е — както го знае екипът */
  ime: string;
  /** какво показва демото — кратко */
  tema: string;
  /** кой води лийда (търговецът), както се казва в екипа */
  targovec: string | null;
  /** кога е направено (YYYY-MM-DD) */
  data: string;
  /** лийдът е личен на Ивайло — само той вижда реда */
  lichno?: boolean;
}

export const DEMO_REGISTAR: readonly DemoZapis[] = [
  {
    path: "/demo/protokol/tisoft",
    contactId: "aa67bcf2-b5de-44e1-a1cf-c22a1fbc271a",
    ime: "Тихомир Титев · ТИСОФТ НЕТ",
    tema: "Протоколи за СОТ и видеонаблюдение",
    targovec: "Ивайло",
    data: "2026-12-07",
    lichno: true,
  },
  {
    path: "/demo/zayavki/natur-aliment",
    contactId: "4d4086dd-2d71-48ff-831b-8594bbfb9d69",
    ime: "Велизар · Натур Алимент",
    tema: "Агент за заявките по телефона",
    targovec: "Теодор",
    data: "2026-12-10",
  },
  {
    path: "/demo/obyavi/ivo-ivanov",
    contactId: "26848756-ce51-442c-92e3-f219611a9ba0",
    ime: "Иво Иванов",
    tema: "Обяви за имоти във Facebook групите",
    targovec: "Теодор",
    data: "2026-12-10",
  },
  {
    path: "/demo/video/aleksandar",
    contactId: "fd5f52c3-2780-44e6-b5ae-a57f89995bdb",
    ime: "Александър Димитров",
    tema: "TikTok видеа за палетите",
    targovec: "Теодор",
    data: "2026-12-10",
  },
  {
    path: "/demo/interior/iliyan",
    contactId: "14868349-2b85-4f87-8f16-da7e72c250f7",
    ime: "Илиян Бериша",
    tema: "3D агент за интериора",
    targovec: "Георги",
    data: "2026-12-11",
  },
  {
    path: "/demo/programa/svilen",
    contactId: "3d3ac0a9-8580-4915-97aa-c70165e0ea02",
    ime: "Свилен Добрев · Езера и градини",
    tema: "Програмата · какво получаваш",
    targovec: "Ивайло",
    data: "2026-12-11",
    lichno: true,
  },
  {
    path: "/demo/interior/kk-homes",
    contactId: null,
    ime: "KK Homes · Пловдив",
    tema: "3D агент + вход за клиента (50 въпроса)",
    targovec: "Ивайло",
    data: "2026-12-11",
    lichno: true,
  },
  {
    path: "/demo/barber/grit",
    contactId: null,
    ime: "GRIT Barber Studio · Пловдив",
    tema: "GRIT OS + обучение по AI",
    targovec: "Ивайло",
    data: "2026-12-11",
    lichno: true,
  },
  {
    path: "/demo/fitnes/kazanlak",
    contactId: "2608f4c9-3cb0-40ac-bd2b-8b184586738f",
    ime: "Фитнесът в Казанлък · Фитнес добавки бг",
    tema: "Вход без персонал: молба със снимка → одобрение от телефона → QR",
    targovec: "Теодор",
    data: "2026-12-15",
  },
  {
    path: "/demo/linkedin/leven",
    contactId: "90bd2d66-0b74-49ce-8c08-f69aa49a7dad",
    ime: "Левен Димитров · почистване",
    tema: "LinkedIn машината: публикации за офиси и кухни",
    targovec: "Георги",
    data: "2026-12-15",
  },
  {
    path: "/demo/gosti/diyana",
    contactId: "3c8d991d-f4c0-4434-a273-7e1876b6bfaa",
    ime: "Дияна Захариева · апартаменти под наем",
    tema: "AI асистент за гостите: отговор на езика им, при теб само важното",
    targovec: "Георги",
    data: "2026-12-15",
  },
  {
    path: "/demo/magazin/mincho",
    contactId: "2608f4c9-3cb0-40ac-bd2b-8b184586738f",
    ime: "Минчо · Фитнес добавки бг (магазинът)",
    tema: "Табло „Откъде дойдоха поръчките“ + SEO и видеа за одобрение",
    targovec: "Теодор",
    data: "2026-12-15",
  },
  {
    path: "/demo/marketing/erik",
    contactId: "3527988b-a424-46b6-925a-7a45f969d8a7",
    ime: "Ерик Велев · рекламна агенция и ремонти",
    tema: "Маркетинг асистент за два бизнеса: седмицата от папка със снимки + отчет в понеделник",
    targovec: "Теодор",
    data: "2026-12-15",
  },
  {
    path: "/demo/platforma/dimitar",
    contactId: "ae41f24a-61d0-4e63-a99d-97d0cddfff4a",
    ime: "Димитър Колев · платформа за настаняване",
    tema: "Два AI агента: седмицата на 6 езика с едно натискане + рекламите на всеки 3 дни",
    targovec: "Георги",
    data: "2026-12-15",
  },
  {
    path: "/demo/hotel/park-plovdiv",
    contactId: "a0d17cf2-a721-48ea-b5e4-91577e50a067",
    ime: "Ваня Георгиева · Парк Хотел Пловдив",
    tema: "AI рецепция с жив разговор + менюто и залите",
    targovec: "Ивайло",
    data: "2026-12-15",
    lichno: true,
  },
  {
    path: "/demo/sait/markov-1991",
    contactId: null,
    ime: "Жоро Марков · Марков 1991",
    tema: "Анализ и концепция за нов сайт",
    targovec: "Ивайло",
    data: "2026-12-16",
    lichno: true,
  },
  {
    path: "/demo/imoti",
    contactId: "a8d6ccd9-ae7b-4eaf-86d8-0fea02b30e5b",
    ime: "Емо Симеонов · Престиж (анонимна витрина)",
    tema: "Хотел, апартаменти, купувач и обяви без имена",
    targovec: "Ивайло",
    data: "2026-12-16",
    lichno: true,
  },
  {
    path: "/demo/patronazh/milen",
    contactId: "56350eca-7ca9-41c2-8232-854f6ddfbf69",
    ime: "Милен Рачев · домашен патронаж",
    tema: "Едно обаждане сменя маршрута на шофьора и бройките за кухнята",
    targovec: "Теодор",
    data: "2026-12-17",
  },
];

/** „/demo/a/b/?k=1“ → „/demo/a/b“. */
export function normalizePath(path: string): string {
  const bez = path.split(/[?#]/)[0].trim().toLowerCase();
  return bez.replace(/\/+$/, "") || "/";
}

/** Демото, към което принадлежи страницата: точният ред или най-дългият родител. */
export function demoZaPath(path: string, registar: readonly DemoZapis[] = DEMO_REGISTAR): DemoZapis | null {
  const p = normalizePath(path);
  let best: DemoZapis | null = null;
  for (const z of registar) {
    if (p === z.path || p.startsWith(`${z.path}/`)) {
      if (!best || z.path.length > best.path.length) best = z;
    }
  }
  return best;
}

/** Личният линк: сайтът + пътят + ?k=<първите 8 знака от картона> (маякът го брои като отваряне). */
export function demoUrl(z: Pick<DemoZapis, "path" | "contactId">, site = "https://promarketing.pw"): string {
  const base = `${site.replace(/\/+$/, "")}${z.path}`;
  return z.contactId ? `${base}?k=${z.contactId.slice(0, 8).toLowerCase()}` : base;
}

/** Вижда ли редът: Ивайло — всичко; екипът — без личните му. */
export function demoVidimZa(z: Pick<DemoZapis, "lichno">, viewer: "owner" | "member"): boolean {
  return viewer === "owner" || !z.lichno;
}

/** Пътищата на личните демота на Ивайло — екипът не ги вижда и не ги отбелязва (картон, история, „Пратих демото“). */
export function lichniPatishta(registar: readonly Pick<DemoZapis, "path" | "lichno">[] = DEMO_REGISTAR): Set<string> {
  return new Set(registar.filter((z) => z.lichno).map((z) => z.path));
}

/** Редовете с картон, които още нямат запис „🎁 Демо“ в него (по metadata.demo_path). */
export function demotaZaZapis(registar: readonly DemoZapis[], vecheZapisani: ReadonlySet<string>): DemoZapis[] {
  return registar.filter((z) => !!z.contactId && !vecheZapisani.has(z.path));
}

/** Записът в картона за едно демо — заглавие, текст и metadata (ключът е demo_path). */
export function demoAktivnost(z: DemoZapis, site = "https://promarketing.pw") {
  const url = demoUrl(z, site);
  return {
    activity_type: "demo_created",
    title: `🎁 Демо: ${z.tema} · ${url}`,
    body: `Личното демо за ${z.ime}${z.targovec ? ` · води ${z.targovec}` : ""}. Линк: ${url}`,
    metadata: { demo_path: z.path, url, tema: z.tema, targovec: z.targovec, data: z.data },
  };
}
