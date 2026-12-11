/* Всички данни на GRIT OS на едно място. Екраните смятат от тук.
   Клиентите, числата и съобщенията са ПРИМЕРНИ. Имената на майсторите са
   публични и стоят само в графика, при свободните часове и при следващия клиент.
   Услугите и цените на услугите са от сайта на GRIT. */

export type SalonId = "dunav" | "citypark";
export type MajstorId = "chukalov" | "dimitrov" | "koev" | "yordanov" | "stilian" | "nasko" | "daniel";
export type UslugaId = "mazhko" | "detsko" | "brada" | "kombo" | "kamkosa" | "kambrada" | "kralsko";
export type DenId = "sry" | "chet";

export const SALONI: { id: SalonId; ime: string; adres: string }[] = [
  { id: "dunav", ime: "Dunav", adres: "бул. Дунав 68" },
  { id: "citypark", ime: "City Park 3", adres: "ул. „Инж. Стефан Христов Гешов“ 5" },
];

export const MAJSTORI: { id: MajstorId; ime: string; kratko: string; salon: SalonId; titla: string }[] = [
  { id: "chukalov", ime: "Георги Чукалов", kratko: "Георги Ч.", salon: "citypark", titla: "мастър бръснар" },
  { id: "dimitrov", ime: "Димитър Димитров", kratko: "Димитър", salon: "citypark", titla: "главен бръснар" },
  { id: "koev", ime: "Георги Коев", kratko: "Георги К.", salon: "citypark", titla: "senior" },
  { id: "yordanov", ime: "Петър Йорданов", kratko: "Петър", salon: "citypark", titla: "senior" },
  { id: "stilian", ime: "Стилиян Христов", kratko: "Стилиян", salon: "dunav", titla: "топ бръснар" },
  { id: "nasko", ime: "Наско Милев", kratko: "Наско", salon: "dunav", titla: "топ бръснар" },
  { id: "daniel", ime: "Даниел Георгиев", kratko: "Даниел", salon: "dunav", titla: "топ бръснар" },
];

export const USLUGI: { id: UslugaId; ime: string; cena: string; min: number }[] = [
  { id: "mazhko", ime: "Мъжко подстригване", cena: "от 12,50 €", min: 60 },
  { id: "detsko", ime: "Детско подстригване", cena: "от 10 €", min: 60 },
  { id: "brada", ime: "Оформяне на брада", cena: "от 10 €", min: 30 },
  { id: "kombo", ime: "Комбо коса и брада", cena: "от 17,50 €", min: 60 },
  { id: "kamkosa", ime: "Камуфлаж на коса", cena: "15 €", min: 30 },
  { id: "kambrada", ime: "Камуфлаж на брада", cena: "12,50 €", min: 30 },
  { id: "kralsko", ime: "Кралско бръснене", cena: "от 7,50 €", min: 30 },
];

export const RABOTNO = "пон–пет 10:00–20:00, събота 10:00–18:00, неделя почивен";
export const CHASOVE = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
export const DNI: { id: DenId; ime: string }[] = [
  { id: "sry", ime: "Сряда" },
  { id: "chet", ime: "Четвъртък" },
];

/* Графикът: по един низ на майстор и ден за часовете 10..19. x е зает, точка е свободен. */
export const ZAETOST: Record<DenId, Record<MajstorId, string>> = {
  sry: {
    chukalov: "xxxxxxxx..",
    dimitrov: "xxxx.xxxx.",
    koev: "xxxxxxxxx.",
    yordanov: "x.xxxxxxxx",
    stilian: "xxxxxx.xxx",
    nasko: "xxxxxxxx..",
    daniel: "xxxxx.xxxx",
  },
  chet: {
    chukalov: "xxxx.xx.xx",
    dimitrov: "xx.xxxxx.x",
    koev: "x.xxx.xxxx",
    yordanov: "xxx.xxxxx.",
    stilian: "xxxxx.xx.x",
    nasko: "xxx.xxxxxx",
    daniel: "xx.xxxx..x",
  },
};

export const IMENA_ZAETI = [
  "Иван", "Стоян", "Емил", "Живко", "Николай", "Явор", "Крум", "Светлин", "Тихомир", "Венци",
  "Огнян", "Борислав", "Александър", "Милен", "Пламен", "Румен", "Атанас", "Васил", "Страхил", "Кирил",
];
export const BUKVI = "АБВГДЕЖЗИКЛМНОПРСТ";
export const USLUGI_ZAETI: UslugaId[] = ["mazhko", "kombo", "mazhko", "brada", "mazhko", "detsko", "kombo", "mazhko"];

/* Клиентите с карти. sledvasht е зает час в графика, на който е записан. */
export type Klient = {
  id: string;
  ime: string;
  cikalSedm: number;
  predi: number;
  usluga: UslugaId;
  majstor: MajstorId;
  sledvasht?: { den: DenId; majstor: MajstorId; chas: number };
  istoria: string[];
  belezhka: string;
  produkt: string;
};
export const KLIENTI: Klient[] = [
  {
    id: "boris", ime: "Борис Д.", cikalSedm: 3, predi: 3, usluga: "mazhko", majstor: "daniel",
    sledvasht: { den: "sry", majstor: "daniel", chas: 12 },
    istoria: ["преди 3 седмици · Мъжко подстригване", "преди 6 седмици · Комбо коса и брада", "преди 9 седмици · Мъжко подстригване"],
    belezhka: "№2 отстрани, фейд, брада по контур", produkt: "матираща паста",
  },
  {
    id: "viktor", ime: "Виктор Н.", cikalSedm: 4, predi: 4, usluga: "kombo", majstor: "dimitrov",
    sledvasht: { den: "sry", majstor: "dimitrov", chas: 13 },
    istoria: ["преди 4 седмици · Комбо коса и брада", "преди 8 седмици · Комбо коса и брада", "преди 12 седмици · Оформяне на брада"],
    belezhka: "Ножица отгоре, №1 отстрани, брада 3 мм", produkt: "масло за брада",
  },
  {
    id: "kaloyan", ime: "Калоян Р.", cikalSedm: 3, predi: 2, usluga: "mazhko", majstor: "stilian",
    sledvasht: { den: "chet", majstor: "stilian", chas: 10 },
    istoria: ["преди 2 седмици · Мъжко подстригване", "преди 5 седмици · Мъжко подстригване", "преди 8 седмици · Камуфлаж на коса"],
    belezhka: "Класически кант, без машинка на врата", produkt: "помада със силна фиксация",
  },
  {
    id: "mitko", ime: "Митко П.", cikalSedm: 3, predi: 3, usluga: "mazhko", majstor: "nasko",
    istoria: ["преди 3 седмици · Мъжко подстригване", "преди 6 седмици · Мъжко подстригване", "преди 9 седмици · Комбо коса и брада"],
    belezhka: "Скин фейд, отгоре 4 см с ножица", produkt: "матираща паста",
  },
  {
    id: "ivo", ime: "Иво Т.", cikalSedm: 4, predi: 4, usluga: "kombo", majstor: "koev",
    istoria: ["преди 4 седмици · Комбо коса и брада", "преди 8 седмици · Комбо коса и брада", "преди 12 седмици · Мъжко подстригване"],
    belezhka: "№3 отстрани, брада 5 мм с кант", produkt: "масло за брада",
  },
];
/* „Спящи“ клиенти: не са идвали 45+ дни. */
export const SPYASHTI: Klient[] = [
  { id: "lyubo", ime: "Любо Г.", cikalSedm: 4, predi: 7, usluga: "mazhko", majstor: "nasko", istoria: [], belezhka: "", produkt: "" },
  { id: "danail", ime: "Данаил С.", cikalSedm: 4, predi: 9, usluga: "kombo", majstor: "koev", istoria: [], belezhka: "", produkt: "" },
  { id: "hristo", ime: "Христо А.", cikalSedm: 3, predi: 12, usluga: "brada", majstor: "chukalov", istoria: [], belezhka: "", produkt: "" },
];
export const REDOVNI_NAPOMNYANE = ["mitko", "ivo"];

/* Листът за изчакване и часът, който се освобождава. */
export const IZCHAKVANE = [
  { id: "martin", ime: "Мартин К.", iska: "утре следобед при Георги К." },
  { id: "yasen", ime: "Ясен Т.", iska: "утре след 14:00, при кой да е" },
  { id: "radoslav", ime: "Радослав П.", iska: "четвъртък вечер" },
];
export const OTKAZ = { den: "sry" as DenId, majstor: "koev" as MajstorId, chas: 15, klient: "Мартин К." };

/* Часовете за утре в екрана „Без неявили се“. */
export const NEYAVILI = [
  { den: "sry" as DenId, majstor: "chukalov" as MajstorId, chas: 12, start: "potvarden" },
  { den: "sry" as DenId, majstor: "dimitrov" as MajstorId, chas: 10, start: "potvarden" },
  { den: "sry" as DenId, majstor: "stilian" as MajstorId, chas: 13, start: "chaka" },
  { den: "sry" as DenId, majstor: "yordanov" as MajstorId, chas: 17, start: "chaka" },
] as const;

export const SAOBSHTENIA = [
  { id: "nasko", tekst: "Има ли час утре след 18 при Наско?" },
  { id: "kombo", tekst: "Колко е комбо коса и брада?" },
  { id: "citypark", tekst: "Къде сте в City Park?" },
  { id: "dete", tekst: "Искам да мина детето, на 7 г." },
] as const;
export type ChipId = (typeof SAOBSHTENIA)[number]["id"];

export const OTZIVI = [
  { id: "r1", zvezdi: 5, tekst: "Прецизно подстригване и страхотна музика. Ще дойда пак.", chernova: "Благодарим ти! Радваме се, че ти хареса и музиката. Чакаме те пак в GRIT." },
  { id: "r2", zvezdi: 4, tekst: "Всичко беше наред, само че чаках около 10 минути.", chernova: "Благодарим за честния отзив. Часът ти започна по-късно и това ни е за поправяне. Следващия път ще бъдем по-точни." },
  { id: "r3", zvezdi: 3, tekst: "Подстрижката е добра, но на касата стана бавно.", chernova: "Благодарим, че ни написа. Подстрижката е най-важното и се радваме, че е добра. За касата ще говорим още днес, мениджърът ще се свърже с теб." },
];

export const ZAPITVANIA = [
  { id: "a1", kakvo: "Колко дълго е курсът и има ли диплома?", otgovor: "Здравей! Аз съм AI асистентът на GRIT 🤖. GRIT Academy „Основи на бръснарството“ е курс от нула: 5 седмици по 4 часа на ден. В края има диплома, призната от МОН." },
  { id: "a2", kakvo: "Може ли да започна без опит?", otgovor: "Здравей! Аз съм AI асистентът на GRIT 🤖. Да, курсът е от нула. Групите са до 6 души и се практикува с реални клиенти." },
  { id: "a3", kakvo: "Кога е следващият випуск?", otgovor: "Здравей! Аз съм AI асистентът на GRIT 🤖. Следващият випуск е от 11 януари 2027. За записването ти пращам страницата на Академията." },
];

export const SADARZHANIE = [
  { den: "Пон", ikona: "🎬", ime: "Рийл: подстригване от начало до край", tekst: "Преди и след, само с машинката и музиката на GRIT. #GRIT #барбършоп #Пловдив" },
  { den: "Вт", ikona: "👤", ime: "Запознай се с майстора", tekst: "Кой стои зад стола: колко години реже и кое е любимото му подстригване." },
  { den: "Ср", ikona: "🎓", ime: "GRIT Academy", tekst: "Следващият випуск е от 11 януари 2027. 5 седмици по 4 часа на ден, групи до 6 души, диплома, призната от МОН." },
  { den: "Чт", ikona: "💈", ime: "Услугата на седмицата", tekst: "Кралско бръснене от 7,50 €, 30 минути. Ритуалът с гореща кърпа, пяна и нож." },
  { den: "Пт", ikona: "⭐", ime: "Отзив на седмицата", tekst: "Дума от клиент на GRIT, с негово разрешение. Благодарим ти!" },
  { den: "Сб", ikona: "🎶", ime: "Музиката в салона", tekst: "Плейлистът на деня: звукът, заради който клиентите поседяват още една песен." },
];

/* Сутрешният отчет за ВЧЕРА. Примерни числа, по салони. Без оборот и класация по майстор. */
export const OTCHET = {
  den: "вторник",
  saloni: {
    dunav: { chasove: 24, neyavili: 1, novi: 6, otzivi: 3, varnati: 2 },
    citypark: { chasove: 27, neyavili: 2, novi: 9, otzivi: 4, varnati: 3 },
  } as Record<SalonId, { chasove: number; neyavili: number; novi: number; otzivi: number; varnati: number }>,
  nosht: { otgovoreni: 14, aiChasove: 3, predadeni: 1, napomnyaniya: 5 },
};


export type ModulId =
  | "recepcionist" | "grafik" | "vrashtane" | "neyavili" | "karton"
  | "otzivi" | "klub" | "akademia" | "sadarzhanie" | "otchet";
export type EkranId = "nachalo" | ModulId;

/* Менюто: име, за кого е и кога в деня работи (часовникът). */
export const MODULI: { id: ModulId; ikona: string; ime: string; zaKogo: string; chas: string; ai: boolean }[] = [
  { id: "recepcionist", ikona: "🤖", ime: "AI рецепционист 24/7", zaKogo: "клиентите · Instagram, Viber, сайта", chas: "23:12", ai: true },
  { id: "grafik", ikona: "📅", ime: "Графикът", zaKogo: "рецепцията · мениджърът", chas: "23:48", ai: true },
  { id: "vrashtane", ikona: "🔁", ime: "Връщане на клиенти", zaKogo: "автоматично, всяка сутрин", chas: "07:00", ai: true },
  { id: "neyavili", ikona: "🛡", ime: "Без неявили се", zaKogo: "рецепцията", chas: "18:00", ai: false },
  { id: "karton", ikona: "💈", ime: "Картонът на клиента", zaKogo: "майсторът", chas: "09:50", ai: false },
  { id: "otzivi", ikona: "⭐", ime: "Отзиви", zaKogo: "мениджърът", chas: "07:30", ai: true },
  { id: "klub", ikona: "💳", ime: "GRIT Клуб", zaKogo: "редовните клиенти · ти решаваш цената", chas: "10:20", ai: true },
  { id: "akademia", ikona: "🎓", ime: "GRIT Academy", zaKogo: "ти", chas: "11:05", ai: true },
  { id: "sadarzhanie", ikona: "📣", ime: "Съдържанието", zaKogo: "ти", chas: "11:40", ai: true },
  { id: "otchet", ikona: "📊", ime: "Сутринта в 8:00", zaKogo: "ти", chas: "08:00", ai: true },
];

/* Водачът: права пътека от 6 стъпки. */
export const VODACH: { ekran: EkranId; ime: string; chas: string }[] = [
  { ekran: "nachalo", ime: "Началото", chas: "22:45" },
  { ekran: "recepcionist", ime: "AI рецепционистът", chas: "23:12" },
  { ekran: "grafik", ime: "Графикът и листът за изчакване", chas: "23:48" },
  { ekran: "vrashtane", ime: "Връщане на клиенти", chas: "07:00" },
  { ekran: "otzivi", ime: "Отзивите", chas: "07:30" },
  { ekran: "otchet", ime: "Сутрешният отчет", chas: "08:00" },
];
