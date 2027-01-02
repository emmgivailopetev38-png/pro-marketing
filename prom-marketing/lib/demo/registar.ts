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
  // BNI Растеж, коледната среща 17.12.2026: личните страници с идеи (app/demo/bni/[slug]).
  {
    path: "/demo/bni/remax-paunov",
    contactId: "7c06815a-9042-4863-b0d5-1dc6eaaaa7ec",
    ime: "Станислав Паунов · RE/MAX",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/kreditland",
    contactId: "499cdfc3-f0ef-400c-9263-367bc0d09f3e",
    ime: "Стефка Кожухарова · Кредитланд",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/tirlin",
    contactId: "5c1f9554-8ed7-4ccc-adcf-4cccf96debbf",
    ime: "Иво Гарабедян · Тирлин АД",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/europimel",
    contactId: "fdcaf7fd-131b-4a46-9546-825fe5799b16",
    ime: "Деси Петева · Europimel",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/mebex",
    contactId: "a4bdd965-c82b-4719-b2c8-f546c6c53507",
    ime: "Стефан Върбанов · Мебекс",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/led-market",
    contactId: "b109129b-3c56-48ba-89eb-a91666f33202",
    ime: "Стилиян Киров · Лед Маркет",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/design-side",
    contactId: "8d5d5699-3405-4b2d-922b-4f46dad43427",
    ime: "Анна Анчева · Design Side",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/winners-group",
    contactId: "aeb5290a-25d6-416b-8e38-644f23163c67",
    ime: "Златина Щонова · Winners Group",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/bulnorm",
    contactId: "43edfdf9-eff2-42c4-bddf-87fc0c0efd5d",
    ime: "д-р Недко Събев · Булнорм-1",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/nrj-soft",
    contactId: "0703dbdf-6f47-40ce-82e7-73e74efb4941",
    ime: "Стефан Стефанов · NRJ Soft",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/elektrohold-albena",
    contactId: "9054f768-7d95-4a2f-ad3f-113b9102cd76",
    ime: "Албена Коралиева · Електрохолд",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/slot",
    contactId: "771bb443-2d8a-4da7-9767-233ad0eda803",
    ime: "Станислав Анастасов · Слот",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/garita",
    contactId: "772abec9-0b31-4698-acee-874f52322cc6",
    ime: "Пейо Петришки · Гарита",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/metamorfozi",
    contactId: "d1bacb2d-6cf7-476b-ad6a-4c46e5f7a67f",
    ime: "Мария Кирилова · Метаморфози",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/advokat-aleksandrova",
    contactId: "5ee35d06-0d13-420a-bfb9-138f92fedc64",
    ime: "Веселина Александрова · Адвокат Александрова",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/media-design",
    contactId: "47a282c1-da51-445d-89e5-bf749bb18fed",
    ime: "Антон Тодоров · Медия Дизайн",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/right-pack",
    contactId: "3b1c5180-f6d5-4d6d-b55c-538f969b7a8a",
    ime: "Мариан Милков · Райт Пак",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/oltrans",
    contactId: "2e29bafb-9ec8-44bc-b35e-fbe4594ae08d",
    ime: "Савина Бозова · Олтранс",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/nag-97",
    contactId: "78af0b32-93ab-4e12-94df-542633681026",
    ime: "Ангел Стоименов · НАГ-97",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/csc-nadzor",
    contactId: "b0ad2ee3-c9ba-40d0-b76b-f3ab8e3abbb8",
    ime: "Иван Атанасов · Си Ес енд Си",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/navi-2011",
    contactId: "ef264bfa-b8a0-42a9-b8cf-01f03d39a669",
    ime: "Петър Тодовичин · НАВИ-2011",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/poaranta",
    contactId: "e7f1eaaf-f8b5-4e62-a46b-1269d7bda940",
    ime: "Даниела Найденова · Poaranta Digital",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/bni/krassi-beauty",
    contactId: "b03dfdb6-1dc6-4c54-936a-9c127bb3ebbf",
    ime: "Красимира Димитрова · KrassiBeauty",
    tema: "Идеи за AI след коледната среща на BNI Растеж",
    targovec: "Ивайло",
    data: "2026-12-18",
    lichno: true,
  },
  {
    path: "/demo/magazin/prestizh",
    contactId: "a8d6ccd9-ae7b-4eaf-86d8-0fea02b30e5b",
    ime: "Емо Симеонов · Престиж",
    tema: "Сайт + приложение + система за целия магазин (камери, промоции)",
    targovec: "Ивайло",
    data: "2027-01-02",
    lichno: true,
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
