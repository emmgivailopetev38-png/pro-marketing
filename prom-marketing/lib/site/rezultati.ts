/* ---------------------------------------------------------------------------
   Резултатите за /portfolio — единственото място с числата (18.12.2026, Ивайло:
   „направи портфолиото още по-яко с резултати на гледания на видеоклипове,
   автоматизации, системи, отзиви… без да пропускаш нито един наш резултат и отзив“).

   Правилата (не се пипат без Ивайло):
   • Всяко число е проверено на живо, с източник и дата. Никога закръглено нагоре
     („30 000+ €“ при 30 368 €, „1,8 млн.“ при 1 803 578).
   • Думите на клиента и нашите измервания се показват ОТДЕЛНО:
     `ot`: nashi = наши данни (Meta, CRM, профилите) · klient = по думите на клиента · skriinshot.
   • Без имена на клиенти, телефони и лица (портфолиото е анонимно). Видео отзивите
     са тези от /otzivi (с тяхното съгласие), със същите надписи.
   • Отписаните и прекратените клиенти не влизат с числа. Казус без съгласие
     (земеделската техника, магазинът с ERP агента) не влиза с числа.

   Как са сметнати (18.12.2026):
   • Meta (Ads MCP, ниво акаунт): IVO 1AD за целия период (37 месеца) 27 733,17 $ ·
     7 968 468 показвания · 1 652 486 гледания 3+ сек · 351 451 ThruPlay · 1 255 запитвания.
     Клиентските акаунти, откакто ги водим: строителят 841,16 € · кредитният консултант
     552,20 € · земеделска техника 834,25 € · козметика 135,63 € · Иван Данев от 09.09
     525,46 € · туристическата агенция от 02.11 219,81 $ · + стари акаунти по сметката
     от 13.11 (Краси 254,74 $, IP88 28,72 $, EURO 3 0,21 $, Alineé ≥ 1 096,36 €,
     JK ≥ 20,37 €). USD → EUR по ЕЦБ 17.12.2026 (1,0711): 28 236,65 $ = 26 362 €
     + 4 005 € = 30 367 € (долна граница).
     Гледания 3+ сек: 1 652 486 + 37 850 + 36 354 + 7 + 2 414 + 51 331 + 23 136 = 1 803 578.
     Показвания: 7 968 468 + 354 039 + 115 000 + 607 381 + 7 095 + 188 983 + 88 207 = 9 329 173.
     ThruPlay: 351 451 + 13 753 + 15 844 + 1 273 + 6 437 + 2 387 = 391 145.
     Запитвания: 1 255 + 440 + 360 + 134 + 4 + 33 + 210 (Иво, по колоната „Резултати“
     от 13.11; API брои и пиксела) + 2 = 2 438. Обажданията (103) са към 13.11.
   • CRM (Supabase bskywdgxbfdnxqzpffxm): contacts.stage='won' = 29 ·
     bookings.status='completed' = 119 (първата 21.08.2026) · automation_events = 5 725
     (първото 20.08.2026; 1 330 напомняния, 197 автоматични обаждания, 79 оферти) ·
     contact_activities от Claude = 4 060 · client_reviews items = 219 видеа за одобрение.
   • Автоматизации: 20 включени AI задачи по график (list_scheduled_tasks) + 7 crons
     в vercel.json + 4 AI агента в Telegram (systemctl на VPS-а: hermes-gateway,
     -georgi, -ekologika, -vasil) = 31.
   • Гледанията в профилите: Post For Me `social-account-feeds?expand=metrics`, всички
     публикации до 18.12.2026. Facebook (Pro Marketing LTD) 439 публикации ·
     185 005 органични гледания (video_views_organic; 593 платени махнати) · Instagram
     (ivailopetev28) 381 · 164 980 (views) · TikTok (petevv) 383 · 130 451 (video_views;
     вторият TikTok в Post For Me е същият профил, същите 383 ID-та, броен веднъж) ·
     YouTube 199 · 42 555 (views) = 522 991 гледания на 1 402 публикации.
     Клиентските и чуждите страници в Post For Me не влизат.
--------------------------------------------------------------------------- */

export const REZ_KAM = "18 декември 2026";

export type Chislo = {
  /** Числото за броене (анимацията стига до него). */
  do: number;
  /** Как се показва накрая, ако не е просто числото („1,8 млн.“, „30 000+ €“). */
  pokaz?: string;
  tekst: string;
  iztochnik: string;
};

/* Органичните гледания (без платена реклама) — попълва се от Post For Me. */
type Mreja = "Facebook" | "Instagram" | "TikTok" | "YouTube";
export const ORGANICHNI: {
  obshto: number;
  posta: number;
  po: { mreja: Mreja; gledania: number; posta: number }[];
  top: { mreja: Mreja; gledania: number; tekst: string; url: string; data: string }[];
} = {
  obshto: 522_991,
  posta: 1_402,
  po: [
    { mreja: "Facebook", gledania: 185_005, posta: 439 },
    { mreja: "Instagram", gledania: 164_980, posta: 381 },
    { mreja: "TikTok", gledania: 130_451, posta: 383 },
    { mreja: "YouTube", gledania: 42_555, posta: 199 },
  ],
  top: [
    { mreja: "Facebook", gledania: 53_987, tekst: "Собственикът е на морето, а AI агентът вдига телефона и приема поръчките", url: "https://www.facebook.com/reel/27630518709900927/", data: "14.07.2026" },
    { mreja: "Facebook", gledania: 6_797, tekst: "Кучето лае, ветеринарят не помръдва: AI агентът вече е записал часа", url: "https://www.facebook.com/reel/1283942980483373/", data: "20.07.2026" },
    { mreja: "Facebook", gledania: 6_678, tekst: "Студени обаждания: AI агентът продава по-добре от мен (момент от среща, клиентът е скрит)", url: "https://www.facebook.com/reel/1702656064820580/", data: "16.11.2026" },
    { mreja: "Facebook", gledania: 5_648, tekst: "Три сайта за три държави: преди месец работа, сега един ден", url: "https://www.facebook.com/reel/2469477540251322/", data: "22.11.2026" },
    { mreja: "TikTok", gledania: 4_934, tekst: "Тест: ChatGPT и Claude хванаха грешка в ДДС-то на фактура", url: "https://www.tiktok.com/@petevv/video/7704378540778589473", data: "04.11.2026" },
    { mreja: "Instagram", gledania: 3_125, tekst: "30 секунди: AI агентът вдига, отговаря и записва среща", url: "https://www.instagram.com/reel/DcRQSMRFGSi/", data: "20.08.2026" },
    { mreja: "YouTube", gledania: 1_209, tekst: "Хуманоидният робот ме изпраща до колата", url: "https://www.youtube.com/watch?v=fkMhbjF9mrI", data: "15.10.2026" },
  ],
};

export const REKLAMI = {
  pokazvania: 9_329_173,
  gledania3s: 1_803_578,
  thruplay: 391_145,
  zapitvania: 2_438,
  obazhdania: 103,
  budjetEur: 30_367,
  akaunti: 12,
};

export const CRM = {
  klienti: 29,
  sreshti: 119,
  avtoSabitia: 5_725,
  napomnyania: 1_330,
  avtoObazhdania: 197,
  oferti: 79,
  zapisiOtAI: 4_060,
  videaZaOdobrenie: 219,
};

export const AVTOMATIZACII = { zadachi: 20, procesi: 7, agenti: 4 };
export const AVTO_OBSHTO = AVTOMATIZACII.zadachi + AVTOMATIZACII.procesi + AVTOMATIZACII.agenti;

/** Числото с интервал за хилядите: 1803578 → „1 803 578“. */
export function bgChislo(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
}

/** 1803578 → „1,8 млн.“ (закръглено НАДОЛУ). */
export function mln(n: number): string {
  const x = Math.floor(n / 100_000) / 10;
  return `${x.toLocaleString("bg-BG", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} млн.`;
}

/** Плочките с числата горе. */
export function glavniChisla(): Chislo[] {
  const o = ORGANICHNI.obshto;
  return [
    ...(o > 0
      ? [{ do: o, pokaz: o >= 1_000_000 ? mln(o) : undefined, tekst: "гледания на видеата в нашите профили, без платена реклама", iztochnik: "Facebook · Instagram · TikTok · YouTube · 1 402 публикации" }]
      : []),
    { do: REKLAMI.gledania3s, pokaz: mln(REKLAMI.gledania3s), tekst: "гледания на рекламните видеа, които пуснахме", iztochnik: "Meta · гледания над 3 секунди" },
    { do: REKLAMI.pokazvania, pokaz: mln(REKLAMI.pokazvania), tekst: "показвания на рекламите", iztochnik: "Meta · наши и клиентски акаунти" },
    { do: REKLAMI.zapitvania, tekst: "запитвания от рекламите", iztochnik: `Meta · + ${REKLAMI.obazhdania} обаждания` },
    { do: REKLAMI.budjetEur, pokaz: "30 000+ €", tekst: "рекламен бюджет, който сме управлявали", iztochnik: `${REKLAMI.akaunti} рекламни акаунта в Meta` },
    { do: CRM.klienti, tekst: "фирми и хора станаха наши клиенти", iztochnik: "CRM" },
    { do: CRM.sreshti, tekst: "проведени срещи от 21 август", iztochnik: "CRM · календарът" },
    { do: AVTO_OBSHTO, tekst: "автоматизации и AI агента работят всеки ден", iztochnik: `${AVTOMATIZACII.zadachi} задачи · ${AVTOMATIZACII.procesi} процеса в CRM · ${AVTOMATIZACII.agenti} агента` },
  ];
}

/* ── Казусите: проблем → какво построихме → резултат ───────────────────── */

/** nashi = наши данни (Meta, CRM, профилите) · klient = казано от клиента · skriinshot = скрийншот от клиента */
export type Iztochnik = "nashi" | "klient" | "skriinshot";
export type Rezultat = { chislo: string; tekst: string; ot: Iztochnik };

export type Kazus = {
  id: string;
  /** Кой е клиентът — само дейността. */
  koi: string;
  problem: string;
  napravihme: string;
  rezultati: Rezultat[];
  /** Котвата на видео отзива в /otzivi, ако има. */
  otziv?: string;
  chesten?: string;
};

export const KAZUSI: Kazus[] = [
  {
    id: "stroitel",
    koi: "Строител на еднофамилни къщи",
    problem: "3–4 запитвания на месец и около 20 хиляди гледания за няколко месеца, по неговите думи.",
    napravihme: "Видео машина: видеата се правят от информацията в сайта му, той ги одобрява с един клик от телефона и те излизат сами по график. Отгоре Meta реклами с видеата.",
    rezultati: [
      { chislo: "50–60", tekst: "запитвания на месец (беше 3–4)", ot: "klient" },
      { chislo: "≈ 700 000", tekst: "гледания на проекта за един месец", ot: "klient" },
      { chislo: "157", tekst: "видеа, пратени му за одобрение през нашата страница", ot: "nashi" },
      { chislo: "354 039", tekst: "показвания на рекламите, 37 850 гледания на видеата", ot: "nashi" },
    ],
    otziv: "stroitel",
    chesten: "Запитванията и гледанията на проекта са по неговите думи (всички канали). Нашите измервания са само от рекламите.",
  },
  {
    id: "krediten",
    koi: "Кредитен консултант",
    problem: "Тефтери, бележки, Ексел и документи на ръка. Искаше да се освободи от административната работа и да има време за клиентите.",
    napravihme: "Собствена CRM система с AI: заявките влизат сами, документите и GDPR се попълват от бланки, офертите от кредиторите и договорът се правят с един клик.",
    rezultati: [
      { chislo: "< 2 мин", tekst: "договор с клиент", ot: "klient" },
      { chislo: "6 от 6", tekst: "оценката му за работата с нас", ot: "klient" },
      { chislo: "539", tekst: "автоматични действия за 40 дни (26.10–04.12)", ot: "nashi" },
      { chislo: "8", tekst: "автоматизации работят в системата му", ot: "nashi" },
    ],
    otziv: "ivo",
    chesten: "Колко време отнемаше един договор преди, не сме мерили. „Под 2 минути“ е по неговите думи на видео.",
  },
  {
    id: "platforma",
    koi: "B2B платформа за специалисти",
    problem: "Търсенето на специалисти, имейлите и статиите за блога ги правеше сама.",
    napravihme: "AI асистент, който търси, пише заготовки на имейли и статии. Беше готов за 3–4 работни дни.",
    rezultati: [
      { chislo: "3–4 дни", tekst: "от разговора до работещия асистент", ot: "nashi" },
      { chislo: "„Много по-бързо“", tekst: "стават нещата, по нейните думи", ot: "klient" },
    ],
    otziv: "neli",
    chesten: "Колко часа спестява, не сме мерили.",
  },
  {
    id: "terapevt",
    koi: "Терапевт · менторската програма",
    problem: "Преди време беше плащала за последователи. Видеа с AI не беше правила.",
    napravihme: "Менторска програма: научи се да прави видеата и профилите си сама с AI, а ние я водим седмица по седмица.",
    rezultati: [
      { chislo: "278 000", tekst: "гледания на един клип във Facebook", ot: "skriinshot" },
      { chislo: "0 €", tekst: "платена реклама за този клип", ot: "klient" },
    ],
    otziv: "kati",
    chesten: "278 000 е от нейния скрийншот (19.11). Видеото е нейно, направено с AI.",
  },
  {
    id: "promarketing",
    koi: "Нашата собствена фирма",
    problem: "Един човек, който трябва да води срещите, а запитванията идват и в 23:00.",
    napravihme: "Реклами + CRM + AI агенти: запитването влиза в CRM-а, AI звъни или напомня, срещата влиза в календара, след срещата офертата се прави сама.",
    rezultati: [
      { chislo: "119", tekst: "проведени срещи от 21 август", ot: "nashi" },
      { chislo: "1 330", tekst: "автоматични напомняния за запитвания без отговор", ot: "nashi" },
      { chislo: "197", tekst: "автоматични обаждания от AI гласовия агент", ot: "nashi" },
      { chislo: "4,86 €", tekst: "на запитване в собствената ни реклама (13 дни, 38 запитвания)", ot: "nashi" },
    ],
  },
];

/* ── Денонощието на AI агентите — истинските задачи, без имена ──────────── */

export type Smyana = { chas: string; kakvo: string; tip: "zadacha" | "crm" | "agent" };

export const DENONOSHTIE: Smyana[] = [
  { chas: "00:15", kakvo: "Преглежда банките, счетоводството и пощата. Пропуснатото влиза в CRM-а, отговорите чакат като чернови.", tip: "zadacha" },
  { chas: "01:20", kakvo: "Прави видеа за онлайн магазин и ги нарежда в графика на TikTok, Instagram и Facebook.", tip: "zadacha" },
  { chas: "02:40", kakvo: "Проучва 50 нови фирми за търговец от екипа: собственик, телефон, защо биха купили.", tip: "zadacha" },
  { chas: "03:30", kakvo: "Монтира видеото за деня, прави корицата и го насрочва за 09:00 в четири мрежи.", tip: "zadacha" },
  { chas: "06:05", kakvo: "Проверява всички системи: сайтове, бази, грешки, свежестта на данните.", tip: "zadacha" },
  { chas: "06:50", kakvo: "Търси обществени поръчки и фирми с одобрени европроекти за софтуер.", tip: "zadacha" },
  { chas: "07:00", kakvo: "Обобщение на новите запитвания, а в 08:00 идва списъкът за обаждане за деня.", tip: "crm" },
  { chas: "07:30", kakvo: "Чете записа на всяка среща, записва я в CRM-а и прави офертата: страница, PDF и чернова на имейла.", tip: "zadacha" },
  { chas: "09:00", kakvo: "Праща на клиентите дневните отчети за рекламите и новите им запитвания.", tip: "zadacha" },
  { chas: "09:40", kakvo: "Надзор на рекламите: харч, запитвания, цена на среща. Спира губещото.", tip: "zadacha" },
  { chas: "на 30 мин", kakvo: "Търговец поръча лично демо за клиент? AI го строи и го слага в картона.", tip: "zadacha" },
  { chas: "на 30 мин", kakvo: "Напомняния за всяко запитване, което още не е получило отговор.", tip: "crm" },
  { chas: "на 2 мин", kakvo: "Опашката за автоматичните обаждания: кой е нов и на кого AI агентът да звънне.", tip: "crm" },
  { chas: "11:40", kakvo: "Отговаря на коментарите и съобщенията в мрежите. Негативното скрива, не трие.", tip: "zadacha" },
  { chas: "13:17", kakvo: "Търси клиенти във Facebook групите и отговаря топло.", tip: "zadacha" },
  { chas: "18:30", kakvo: "Пак записите от срещите + подготовка за утрешните разговори.", tip: "zadacha" },
  { chas: "22:40", kakvo: "Проверява излезлите видеа и пуска наново пропадналите.", tip: "zadacha" },
  { chas: "24/7", kakvo: "4 AI асистента в Telegram пишат в CRM-а по глас, правят оферти и отговарят на екипа.", tip: "agent" },
];

/* ── Системите, които работят (текст), с числата им ─────────────────────── */

export const SISTEMI_RABOTQT: { ime: string; kakvo: string; chislo?: string }[] = [
  { ime: "CRM с AI", kakvo: "Запитвания, срещи, оферти и дневник на всеки клиент. AI пише в него сам.", chislo: `${bgChislo(CRM.zapisiOtAI)} записа, направени от AI` },
  { ime: "Автоматични оферти", kakvo: "След срещата офертата става страница и PDF, без да пишеш.", chislo: `${CRM.oferti} оферти от системата` },
  { ime: "Страница за одобрение", kakvo: "Клиентът гледа видеата от телефона и ги одобрява с един клик.", chislo: `${CRM.videaZaOdobrenie} видеа минаха през нея` },
  { ime: "AI гласов агент", kakvo: "Звъни на новото запитване до минути и записва среща.", chislo: `${CRM.avtoObazhdania} автоматични обаждания` },
  { ime: "Лични демота", kakvo: "За всеки клиент страница с неговите думи и продукти, преди да е платил.", chislo: "10 сфери на живо в /demo" },
  { ime: "Академията", kakvo: "Обучения за AI на български, с уроци стъпка по стъпка.", chislo: "566 урока · 76 курса (към 10.11)" },
];
