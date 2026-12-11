// Данните на входа за клиента на KK Homes: секциите, около 50-те въпроса и примерните отговори.
// Всичко е примерно. id-тата на банята, готвенето и гостите съвпадат с договора към 3D демото.

export type Opcia = { id: string; t: string; mostra?: string[] };
export type Vapros = {
  id: string;
  sek: string;
  t: string;
  mnogo?: boolean;
  opcii: Opcia[];
  primer: string[];
};
export type Sekcia = { id: string; ime: string; ikona: string };

export const SEKCII: Sekcia[] = [
  { id: "ap", ime: "За апартамента и хората", ikona: "🏠" },
  { id: "stil", ime: "Стилът", ikona: "🎨" },
  { id: "antre", ime: "Антре и килер", ikona: "🚪" },
  { id: "kuhnya", ime: "Кухня", ikona: "🍳" },
  { id: "dnevna", ime: "Дневна и трапеза", ikona: "🛋" },
  { id: "spalnya", ime: "Спалня", ikona: "🛏" },
  { id: "detska", ime: "Детска или стая за гости", ikona: "🧸" },
  { id: "banya", ime: "Баня", ikona: "🚿" },
  { id: "tehnika", ime: "Техника и осветление", ikona: "💡" },
  { id: "reshenia", ime: "Решенията", ikona: "✅" },
];

type O = [string, string, string[]?];
const op = (l: O[]): Opcia[] => l.map(([id, t, mostra]) => ({ id, t, mostra }));
const q = (id: string, sek: string, t: string, l: O[], primer: string[], mnogo = false): Vapros => ({
  id, sek, t, mnogo, opcii: op(l), primer,
});

export const VAPROSI: Vapros[] = [
  // За апартамента и хората
  q("tsel", "ap", "Апартаментът е за...", [["zhiveene", "За живеене"], ["naem", "За отдаване под наем"], ["prodazhba", "За продажба"]], ["zhiveene"]),
  q("hora", "ap", "Колко души ще живеят в него?", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5 или повече"]], ["3"]),
  q("deca", "ap", "Има ли деца и на каква възраст?", [["nyama", "Нямаме"], ["do3", "До 3 години"], ["4_10", "4 до 10 години"], ["nad10", "Над 10 години"]], ["4_10"], true),
  q("lyubimci", "ap", "Имате ли домашни любимци?", [["nyama", "Нямаме"], ["kuche", "Куче"], ["kotka", "Котка"], ["drugo", "Друго"]], ["kuche"], true),
  q("rabota", "ap", "Работите ли от вкъщи?", [["ne", "Не"], ["ponyakoga", "Понякога"], ["vseki_den", "Всеки ден"]], ["ponyakoga"]),
  q("vlizane", "ap", "Кога искате да се нанесете?", [["vednaga", "Веднага"], ["do_mesec", "До 1 месец"], ["1_3", "След 1 до 3 месеца"], ["ne_burzam", "Не бързам"]], ["1_3"]),
  // Стилът
  q("stil", "stil", "Кой стил Ви харесва най-много?", [
    ["A", "A · Топъл дъб", ["#d9bf94", "#f1ede4", "#cdc6ba"]],
    ["B", "B · Графит и орех", ["#4a3426", "#2e3033", "#141414"]],
    ["C", "C · Неокласика", ["#f4f1ea", "#c9b48d", "#e3ddd0"]],
  ], ["C"]),
  q("pod", "stil", "Какъв под искате?", [["svetal", "Светъл", ["#e0c9a0"]], ["sreden", "Среден", ["#a8754a"]], ["tamen", "Тъмен", ["#4a3426"]]], ["sreden"]),
  q("steni", "stil", "Какъв цвят искате по стените?", [["byalo", "Топло бяло"], ["greyzh", "Грейдж"], ["grafit", "Тъмен графит"], ["akcent", "Една акцентна стена"]], ["byalo", "akcent"], true),
  q("ne_haresva", "stil", "Какво НЕ харесвате?", [["lustro", "Лъскави повърхности"], ["tamni", "Тъмни стени"], ["tsvetove", "Много цветове"], ["zavesi", "Тежки завеси"], ["plastmasa", "Пластмаса"], ["prazni", "Празни стени"]], ["lustro", "zavesi"], true),
  q("lajsni", "stil", "Искате ли рамки от лайсни по стените?", [["vsichki", "Да, в дневната и спалнята"], ["dnevna", "Само в дневната"], ["ne", "Не"]], ["vsichki"]),
  q("led", "stil", "Искате ли скрито LED по тавана?", [["navsyakade", "Във всички стаи"], ["dnevna_spalnya", "В дневната и спалнята"], ["ne", "Не"]], ["dnevna_spalnya"]),
  // Антре и килер
  q("obuvki", "antre", "Колко чифта обувки държите в антрето?", [["do10", "До 10 чифта"], ["10_20", "10 до 20 чифта"], ["nad20", "Над 20 чифта"]], ["10_20"]),
  q("antre_neshta", "antre", "Какво трябва да има в антрето?", [["garderob", "Гардероб до тавана"], ["pejka", "Пейка"], ["ogledalo", "Огледало в цял ръст"], ["zakachalka", "Закачалка за всеки ден"]], ["garderob", "pejka", "ogledalo"], true),
  q("kiler", "antre", "Какъв килер искате?", [["obosoben", "Обособен килер"], ["rafove", "Само рафтове"], ["ne", "Не ми трябва"]], ["obosoben"]),
  q("kiler_cel", "antre", "Какво ще държите в килера?", [["uredi", "Домакински уреди"], ["sezonni", "Сезонни дрехи и багаж"], ["hrana", "Храна и напитки"], ["inventar", "Прахосмукачка и инвентар"]], ["sezonni", "inventar"], true),
  // Кухня
  q("gotvene", "kuhnya", "Готвите ли вкъщи?", [["pochti_ne", "Почти не"], ["ponyakoga", "Понякога"], ["vseki_den", "Всеки ден"]], ["ponyakoga"]),
  q("uredi", "kuhnya", "Кои уреди да са вградени?", [["furna", "Фурна"], ["kotlon", "Плот за готвене"], ["mikro", "Микровълнова"], ["kafe", "Кафемашина"], ["hladilnik", "Хладилник"], ["aspirator", "Скрит аспиратор"]], ["furna", "kotlon", "hladilnik"], true),
  q("sudomiyalna", "kuhnya", "Съдомиялна?", [["ne", "Не"], ["45", "45 см"], ["60", "60 см"]], ["60"]),
  q("furna_pos", "kuhnya", "Къде да е фурната?", [["pod_plota", "Под плота"], ["na_ochi", "На височина на очите"]], ["na_ochi"]),
  q("plot", "kuhnya", "Какъв плот предпочитате?", [["kvarc", "Кварц"], ["keramika", "Керамика"], ["laminat", "Ламинат"]], ["ne_znam"]),
  q("drazhki", "kuhnya", "Шкафовете с дръжки ли да са?", [["s", "С дръжки"], ["bez", "Без дръжки"]], ["bez"]),
  q("ostrov", "kuhnya", "Искате ли остров или полуостров?", [["ne", "Не"], ["poluostrov", "Полуостров"], ["ostrov", "Остров"]], ["ne"]),
  // Дневна и трапеза
  q("gosti", "dnevna", "Идват ли често гости?", [["ryadko", "Рядко"], ["petak", "Всеки петък"]], ["petak"]),
  q("masa", "dnevna", "Маса за колко души?", [["m4", "4 души"], ["m6", "6 души"], ["m8", "8 души"]], ["m8"]),
  q("divan", "dnevna", "Какъв диван?", [["ugalov", "Ъглов"], ["raven", "Прав, 3-местен"], ["modul", "Модулен"]], ["ugalov"]),
  q("tv", "dnevna", "Къде да е телевизорът?", [["lameli", "На стена с дървени ламели"], ["shkaf", "На шкаф"], ["proektor", "Проектор"]], ["lameli"]),
  q("gosti_spyat", "dnevna", "Спят ли гости у Вас?", [["divan", "Да, на дивана"], ["staya", "Да, в отделна стая"], ["ne", "Не"]], ["divan"]),
  // Спалня
  q("leglo", "spalnya", "Какво легло?", [["160", "160 см"], ["180", "180 см"], ["200", "200 см"]], ["180"]),
  q("tabla", "spalnya", "Каква табла?", [["kapit", "Капитонирана"], ["darvo", "Дървена"], ["bez", "Без табла"]], ["kapit"]),
  q("garderob_sp", "spalnya", "Какъв гардероб?", [["plazgashti", "С плъзгащи врати"], ["krila", "С крила"], ["drehnik", "Дрешник"]], ["plazgashti"]),
  q("nosht", "spalnya", "Нощни шкафчета?", [["vishyashti", "Висящи"], ["krak", "На крачета"], ["ne", "Не"]], ["vishyashti"]),
  // Детска или стая за гости
  q("staya_za", "detska", "Третата стая е за...", [["detska", "Детска"], ["gosti", "Гости"], ["kabinet", "Кабинет"], ["ne", "Не ми трябва"]], ["detska"]),
  q("leglo_d", "detska", "Какво легло ще има там?", [["edinichno", "Единично"], ["etazhno", "Двуетажно"], ["razteg", "Разтегателен диван"]], ["edinichno"]),
  q("byuro", "detska", "Бюро за учене?", [["da", "Да"], ["ne", "Не"]], ["da"]),
  q("igrachki", "detska", "Къде да са играчките?", [["shkaf", "В шкаф"], ["kutii", "В кутии на рафт"], ["ne", "Няма играчки"]], ["kutii"]),
  // Баня
  q("razmer", "banya", "Какъв е размерът на банята по плана?", [
    ["300x200", "3,00 × 2,00 м", ["#d9d6cf"]],
    ["240x180", "2,40 × 1,80 м", ["#d9d6cf"]],
    ["180x160", "1,80 × 1,60 м", ["#d9d6cf"]],
  ], ["180x160"]),
  q("dush_vana", "banya", "Душ или вана?", [["dush", "Душ"], ["vana", "Вана"], ["dvete", "И двете"]], ["vana"]),
  q("peralnya", "banya", "Къде да е пералнята?", [["banya", "В банята"], ["kuhnya", "В кухнята"], ["kiler", "В килера"]], ["banya"]),
  q("ogledalo", "banya", "Какво огледало?", [["led", "Овално с LED"], ["cherno", "С черна рамка"], ["bez_znach", "Все ми е едно"]], ["led"]),
  q("nishi", "banya", "Ниши в душа?", [["led", "Да, с LED"], ["bez", "Да, без осветление"], ["ne", "Не"]], ["led"]),
  q("plochki", "banya", "Какви плочки?", [["mramor", "Мрамор"], ["beton", "Бетон ефект"], ["darvo", "Мрамор с акцент „дърво“"]], ["darvo"]),
  q("toaletna", "banya", "Каква тоалетна?", [["okachena", "Окачена"], ["stoyashta", "Стояща"]], ["okachena"]),
  // Техника и осветление
  q("klimatici", "tehnika", "Къде да има климатик?", [["dnevna", "В дневната"], ["dnevna_spalnya", "В дневната и спалнята"], ["vsyaka", "Във всяка стая"], ["ne", "Не"]], ["dnevna_spalnya"]),
  q("umen_dom", "tehnika", "Умен дом?", [["ne", "Не"], ["osvetlenie", "Само осветлението"], ["vsichko", "Осветление, щори и климатик"]], ["ne_znam"]),
  q("kontakti", "tehnika", "Колко контакти Ви трябват?", [["standart", "Стандартно"], ["usb", "Допълнителни с USB"], ["mnogo", "Много, до леглото и бюрото"]], ["ne_znam"]),
  q("svetlini", "tehnika", "Какво осветление харесвате?", [["relsovi", "Релсови спотове"], ["poliley", "Полилей"], ["led", "Скрито LED"], ["lampioni", "Лампиони"]], ["relsovi", "led"], true),
  // Решенията
  q("byudzhet", "reshenia", "Бюджет за обзавеждането (примерно)", [["b1", "До 15 000 €"], ["b2", "15 000 до 25 000 €"], ["b3", "25 000 до 40 000 €"], ["b4", "Над 40 000 €"]], ["b2"]),
  q("reshava", "reshenia", "Кой решава?", [["sam", "Само аз"], ["partner", "С партньор"], ["semeystvo", "Със семейството"]], ["partner"]),
  q("prioritet", "reshenia", "Кое е най-важното?", [["uyut", "Уют"], ["praktichnost", "Практичност"], ["vpechatlenie", "Впечатление пред гости"], ["poddrazhka", "Лесно почистване"]], ["uyut", "praktichnost"], true),
];

export const NE_ZNAM = "ne_znam";
export const BROY = VAPROSI.length;
export type Otgovori = Record<string, string[]>;

export const PRIMERNI: Otgovori = Object.fromEntries(VAPROSI.map((v) => [v.id, v.primer]));
export const PRAZNI: Otgovori = {};

export function sVaprosi(sek: string): Vapros[] {
  return VAPROSI.filter((v) => v.sek === sek);
}
