/* Всички данни на демото на едно място. Снимките, постовете, съобщенията,
   рекламите и числата са ПРИМЕРНИ (написани от нас по думите от срещата).
   Всяко число в „Седмицата“, „Съобщения“, „Реклама“ и „Отчет“ се смята от
   един масив: SEDMICA. */

export type Biznes = "agencia" | "remonti";

export const BIZNESI: { id: Biznes; ime: string; ikona: string }[] = [
  { id: "agencia", ime: "Рекламна агенция", ikona: "🖨" },
  { id: "remonti", ime: "Ремонти", ikona: "🔨" },
];

export const imeNa = (b: Biznes) => BIZNESI.find((x) => x.id === b)?.ime ?? "";

/* ---------- Снимките в папката (нарисувани, примерни) ---------- */

export type Scena =
  | "banya"
  | "kuhnya"
  | "pod"
  | "stena"
  | "apartament"
  | "plochki"
  | "bukvi"
  | "vizitki"
  | "kalendar"
  | "tefteri"
  | "kartichki"
  | "logo";

export type Snimka = {
  id: string;
  scena: Scena;
  ime: string;
  /** Защо асистентът не я взе (ако не я е взел). */
  otkaz?: string;
  vid?: "tamna" | "razmazana";
};

export const PAPKI: Record<Biznes, { ime: string; buton: string; snimki: Snimka[] }> = {
  remonti: {
    ime: "📁 Снимки от обектите · тази седмица",
    buton: "▶ Пусни снимките от обекта",
    snimki: [
      { id: "r1", scena: "banya", ime: "баня" },
      { id: "r2", scena: "pod", ime: "ламинат в хола" },
      { id: "r3", scena: "stena", ime: "стена, вечерта", vid: "tamna", otkaz: "тъмна" },
      { id: "r4", scena: "kuhnya", ime: "кухня" },
      { id: "r5", scena: "banya", ime: "баня, втора", otkaz: "като №1" },
      { id: "r6", scena: "stena", ime: "шпакловка и боя" },
      { id: "r7", scena: "plochki", ime: "плочки отблизо", vid: "razmazana", otkaz: "размазана" },
      { id: "r8", scena: "apartament", ime: "апартамент, готов" },
    ],
  },
  agencia: {
    ime: "📁 Готови дизайни и снимки от студиото",
    buton: "▶ Пусни папката от студиото",
    snimki: [
      { id: "a1", scena: "bukvi", ime: "светещи букви" },
      { id: "a2", scena: "kartichki", ime: "картички на щендер" },
      { id: "a3", scena: "logo", ime: "лого, проба", vid: "razmazana", otkaz: "размазана" },
      { id: "a4", scena: "kalendar", ime: "календар 2027" },
      { id: "a5", scena: "bukvi", ime: "букви, отдалеч", vid: "tamna", otkaz: "тъмна" },
      { id: "a6", scena: "vizitki", ime: "визитки с лак" },
      { id: "a7", scena: "kalendar", ime: "календар, втори", otkaz: "като №4" },
      { id: "a8", scena: "tefteri", ime: "тефтери с лого" },
    ],
  },
};

export const snimka = (id: string): Snimka =>
  [...PAPKI.remonti.snimki, ...PAPKI.agencia.snimki].find((s) => s.id === id) ?? PAPKI.remonti.snimki[0];

/* ---------- Седмицата: ЕДИНСТВЕНИЯТ масив с данни ---------- */

export type Vid = "post" | "storie";

export type Post = {
  tip: Vid;
  id: string;
  biznes: Biznes;
  den: string;
  chas: string;
  snimka: string;
  /** Надписът върху снимката, в твоя дизайн (2–4 думи). */
  nadpis: string;
  kuka: string;
  tekst: string;
  /** Как изглежда след „Поправи → По-кратко“. */
  kratko: string;
  usluga?: string;
};

export type Saobshtenie = {
  tip: "saobshtenie";
  id: string;
  biznes: Biznes;
  ot: string;
  kanal: "Facebook" | "Instagram";
  chas: string;
  vhod: string;
  otgovor?: string;
  /** Защо е предадено на теб (ако асистентът не е отговорил сам). */
  predadeno?: string;
  /** Ако е запитване: какво пита и от кой пост е дошъл човекът. */
  zapitvane?: string;
  izvor?: string;
};

export type Reklama = {
  tip: "reklama";
  id: string;
  biznes: Biznes;
  ime: string;
  snimka: string;
  nadpis: string;
  auditoria: string;
  budjetDen: number;
  dni: number;
  pohartcheno: number;
  pokazvania: number;
  klikove: number;
  /** Запитвания от формата на рекламата. */
  zapitvania: number;
  redove: string[];
  spryano: { kakvo: string; zashto: string; vmesto: string };
};

export type Zapis = Post | Saobshtenie | Reklama;

export const SEDMICA: Zapis[] = [
  /* Ремонти: 3 поста и 2 сторита */
  {
    tip: "post", id: "r-p1", biznes: "remonti", den: "ср 16.12", chas: "10:30", snimka: "r1",
    nadpis: "Банята е готова",
    kuka: "Баня 4 м², плочки до тавана и душ без бордюр.",
    tekst: "Правим бани от–до: къртене, ВиК, хидроизолация, плочки. Пиши ни квадратурата и ти пращаме оферта.",
    kratko: "Пиши ни квадратурата на твоята баня и ти пращаме оферта.",
    usluga: "Ремонт на баня",
  },
  {
    tip: "storie", id: "r-s1", biznes: "remonti", den: "чт 17.12", chas: "19:00", snimka: "r2",
    nadpis: "Ламинат, 22 м²",
    kuka: "Новият ламинат в хола.",
    tekst: "Пиши ни за твоя под.",
    kratko: "Пиши ни за твоя под.",
  },
  {
    tip: "post", id: "r-p2", biznes: "remonti", den: "пт 18.12", chas: "12:00", snimka: "r4",
    nadpis: "Кухнята е монтирана",
    kuka: "Кухнята е монтирана. Остава само първото кафе.",
    tekst: "Правим я заедно с ремонта: ел. точки, ВиК и плочки между шкафовете. Пиши ни за оглед.",
    kratko: "Ремонт на кухня с ел. точките и ВиК. Пиши ни за оглед.",
    usluga: "Ремонт на кухня",
  },
  {
    tip: "storie", id: "r-s2", biznes: "remonti", den: "сб 19.12", chas: "10:00", snimka: "r6",
    nadpis: "3 стаи, бяло",
    kuka: "Шпакловка и боя в 3 стаи.",
    tekst: "Пиши ни, ако и твоите стени чакат.",
    kratko: "Пиши ни за твоите стени.",
  },
  {
    tip: "post", id: "r-p3", biznes: "remonti", den: "нд 20.12", chas: "18:00", snimka: "r8",
    nadpis: "68 м², от–до",
    kuka: "Апартамент 68 м², от къртенето до ключа.",
    tekst: "Ел. инсталация, ВиК, подове, стени и врати. Една бригада от началото до края. Пиши ни, ако и твоят чака ремонт.",
    kratko: "Цялостен ремонт на апартамент. Пиши ни за оглед.",
    usluga: "Цялостен ремонт на апартамент",
  },
  /* Агенцията: 3 поста и 2 сторита, само готови дизайни и истински снимки */
  {
    tip: "post", id: "a-p1", biznes: "agencia", den: "ср 16.12", chas: "10:30", snimka: "a1",
    nadpis: "Светещи букви",
    kuka: "Светещи букви за входа, снимани вечерта на живо.",
    tekst: "Обемни букви с LED за магазини и офиси, от дизайна до монтажа. Пиши ни височината и мястото.",
    kratko: "Обемни букви с LED. Пиши ни височината и мястото.",
  },
  {
    tip: "storie", id: "a-s1", biznes: "agencia", den: "чт 17.12", chas: "19:00", snimka: "a2",
    nadpis: "Новите картички",
    kuka: "Новите коледни картички са на щендерите.",
    tekst: "Пиши ни, ако искаш щендер и в твоя обект.",
    kratko: "Новите картички са на щендерите.",
  },
  {
    tip: "post", id: "a-p2", biznes: "agencia", den: "пт 18.12", chas: "12:00", snimka: "a4",
    nadpis: "Календари 2027",
    kuka: "Календарите за 2027 са готови.",
    tekst: "Стенни и настолни, с вашето лого и вашите снимки. Пиши ни бройката и ти пращаме проба.",
    kratko: "Календари 2027 с вашето лого. Пиши ни бройката.",
  },
  {
    tip: "storie", id: "a-s2", biznes: "agencia", den: "сб 19.12", chas: "10:00", snimka: "a6",
    nadpis: "Релефен лак",
    kuka: "Визитки с релефен лак, отблизо.",
    tekst: "Пиши ни за твоите.",
    kratko: "Пиши ни за твоите.",
  },
  {
    tip: "post", id: "a-p3", biznes: "agencia", den: "нд 20.12", chas: "18:00", snimka: "a8",
    nadpis: "Тефтери с лого",
    kuka: "Тефтери с вашето лого, за подарък на екипа.",
    tekst: "Твърди корици, гравирано лого, цвят по избор. Пиши ни и ти пращаме мостра.",
    kratko: "Тефтери с вашето лого. Пиши ни за мостра.",
  },
  /* Съобщенията през седмицата */
  {
    tip: "saobshtenie", id: "r-m1", biznes: "remonti", ot: "Мария Д.", kanal: "Facebook", chas: "ср 11:42",
    vhod: "Здравейте, правите ли ремонт на баня? Около 5 кв.",
    otgovor: "Здравейте! Пише Ви AI асистентът на страницата. Да, правим бани от–до. В кой квартал е банята и на какъв телефон да Ви се обадим за оглед?",
    zapitvane: "Баня ~5 м², иска оглед", izvor: "r-p1",
  },
  {
    tip: "saobshtenie", id: "r-m2", biznes: "remonti", ot: "Стоян П.", kanal: "Facebook", chas: "нд 20:15",
    vhod: "Колко време отнема цял апартамент, 65 кв.?",
    otgovor: "Здравейте! Пише Ви AI асистентът на страницата. Зависи от състоянието, затова първо правим оглед. Оставете телефон и удобен час, колегата ще Ви се обади.",
    zapitvane: "Апартамент 65 м², цялостен ремонт", izvor: "r-p3",
  },
  {
    tip: "saobshtenie", id: "r-m3", biznes: "remonti", ot: "Ива К.", kanal: "Instagram", chas: "пт 13:05",
    vhod: "Може ли още снимки от бани, които сте правили?",
    otgovor: "Здравейте! Пише Ви AI асистентът на страницата. Пращам Ви 3 от последните ни бани. Искате ли оглед и при Вас?",
  },
  {
    tip: "saobshtenie", id: "r-m4", biznes: "remonti", ot: "Георги Т.", kanal: "Facebook", chas: "чт 09:20",
    vhod: "Абе за плочките, дето говорихме с колегата ви миналия път, може ли да са други?",
    predadeno: "Пише за разговор с твой колега, който не знам. Отговорът е твой.",
  },
  {
    tip: "saobshtenie", id: "r-m5", biznes: "remonti", ot: "Нина В.", kanal: "Facebook", chas: "сб 10:47",
    vhod: "👍",
  },
  {
    tip: "saobshtenie", id: "a-m1", biznes: "agencia", ot: "Петя Н.", kanal: "Facebook", chas: "сб 10:12",
    vhod: "Здравейте, трябват ми 500 визитки, двустранни.",
    otgovor: "Здравейте! Пише Ви AI асистентът на страницата. Имате ли готов дизайн, или да го направим ние? Пратете логото и данните за визитката.",
    zapitvane: "500 визитки, двустранни", izvor: "a-s2",
  },
  {
    tip: "saobshtenie", id: "a-m2", biznes: "agencia", ot: "Илиян С.", kanal: "Instagram", chas: "ср 18:30",
    vhod: "Правите ли светещи букви за магазин?",
    otgovor: "Здравейте! Пише Ви AI асистентът на страницата. Да, правим обемни букви, и светещи. Каква височина търсите и къде ще се монтират?",
    zapitvane: "Светещи букви за магазин", izvor: "a-p1",
  },
  {
    tip: "saobshtenie", id: "a-m3", biznes: "agencia", ot: "Деси М.", kanal: "Facebook", chas: "пт 15:02",
    vhod: "Може ли календари с наше лого? Около 80 броя.",
    otgovor: "Здравейте! Пише Ви AI асистентът на страницата. Да. Стенни или настолни ги искате? Пратете логото и ще Ви изпратим проба.",
    zapitvane: "80 календара с лого", izvor: "a-p2",
  },
  {
    tip: "saobshtenie", id: "a-m4", biznes: "agencia", ot: "Калин Р.", kanal: "Facebook", chas: "пт 17:44",
    vhod: "Отваряме ресторант след месец. Трябва ни всичко: лого, менюта, табела. Можете ли?",
    predadeno: "Голяма поръчка с много части и срок. По-добре да я поемеш ти.",
  },
  {
    tip: "saobshtenie", id: "a-m5", biznes: "agencia", ot: "Ани Г.", kanal: "Instagram", chas: "чт 20:10",
    vhod: "Къде мога да видя картичките ви на живо?",
    otgovor: "Здравейте! Пише Ви AI асистентът на страницата. Картичките са на щендери в магазините. В кой град сте? Ще Ви кажа най-близкия обект.",
  },
  /* Рекламите: чернова за седмицата и отчетът ѝ */
  {
    tip: "reklama", id: "r-ad", biznes: "remonti", ime: "Ремонт на баня · запитвания", snimka: "r1", nadpis: "Банята е готова",
    auditoria: "Районът, в който работят бригадите · 28–65 г. · интерес: ремонт и обзавеждане",
    budjetDen: 6, dni: 5, pohartcheno: 27.4, pokazvania: 4812, klikove: 96, zapitvania: 2,
    redove: ["Баня от–до: къртене, ВиК, хидроизолация, плочки.", "Пиши ни квадратурата и ти пращаме оферта."],
    spryano: {
      kakvo: "„Най-евтиният ремонт на баня в София“",
      zashto: "Твърдение, което не можем да докажем. Meta може да откаже рекламата заради него.",
      vmesto: "„Оферта по твоята квадратура“",
    },
  },
  {
    tip: "reklama", id: "a-ad", biznes: "agencia", ime: "Обемни букви · запитвания", snimka: "a1", nadpis: "Светещи букви",
    auditoria: "Собственици на магазини и офиси в района · интерес: малък бизнес",
    budjetDen: 5, dni: 5, pohartcheno: 23.9, pokazvania: 3905, klikove: 71, zapitvania: 2,
    redove: ["Обемни и светещи букви за магазини и офиси.", "Пиши ни височината и мястото."],
    spryano: {
      kakvo: "Фон, нарисуван с AI, зад буквите",
      zashto: "При агенцията пускам само истинските снимки от студиото. AI фонът си личи.",
      vmesto: "снимката на буквите, правена вечерта на живо",
    },
  },
];

export const postove = (b: Biznes) => SEDMICA.filter((z): z is Post => (z.tip === "post" || z.tip === "storie") && z.biznes === b);
export const saobshtenia = (b: Biznes) => SEDMICA.filter((z): z is Saobshtenie => z.tip === "saobshtenie" && z.biznes === b);
export const reklama = (b: Biznes) => SEDMICA.find((z): z is Reklama => z.tip === "reklama" && z.biznes === b) as Reklama;

/* ---------- Правилата и одобренията: от тях зависи кое излиза ---------- */

export type Pravilo = "samo" | "chaka";
export type Politika = { storie: Pravilo; post: Pravilo; otgovor: Pravilo };

/** Постът излиза, ако минава сам или Ерик го е одобрил. */
export const izliza = (p: Post, politika: Politika, odobreni: string[]) => politika[p.tip] === "samo" || odobreni.includes(p.id);

/** Отговорът е изпратен, ако отговорите минават сами или Ерик е натиснал „Изпрати“. */
export const izpraten = (msg: Saobshtenie, politika: Politika, izprateni: string[]) =>
  Boolean(msg.otgovor) && (politika.otgovor === "samo" || izprateni.includes(msg.id));

/** Числата на рекламата за избрания бюджет: всичко пропорционално на дневния бюджет,
    похарченото никога над бюджет × дни. Една функция за екрана на рекламата и за отчета. */
export function reklamaChisla(ad: Reklama, pomalko: boolean) {
  const budjet = pomalko ? ad.budjetDen - 2 : ad.budjetDen;
  const k = budjet / ad.budjetDen;
  const limit = budjet * ad.dni;
  return {
    budjet,
    limit,
    pohartcheno: Math.min(Math.round(ad.pohartcheno * k * 100) / 100, limit),
    pokazvania: Math.round(ad.pokazvania * k),
    klikove: Math.round(ad.klikove * k),
    zapitvania: Math.round(ad.zapitvania * k),
  };
}

export type Izbor = {
  dobaveni: Post[];
  odobreni: string[];
  izprateni: string[];
  politika: Politika;
  reklamaOk: boolean;
  pomalko: boolean;
};

/* ---------- Отчетът: смята се само от SEDMICA и от избора на Ерик ---------- */

export function otchet(b: Biznes, iz: Izbor) {
  const ps = [...postove(b), ...iz.dobaveni.filter((p) => p.biznes === b)];
  const izlezli = ps.filter((p) => izliza(p, iz.politika, iz.odobreni));
  const ms = saobshtenia(b);
  const ad = reklama(b);
  const ch = reklamaChisla(ad, iz.pomalko);
  const izvori = new Map<string, number>();
  for (const msg of ms) {
    if (!msg.zapitvane) continue;
    const p = msg.izvor ? izlezli.find((x) => x.id === msg.izvor) : undefined;
    const ime = p ? `${p.tip === "post" ? "Пост" : "Стори"} „${p.nadpis}“` : "Съобщение направо";
    izvori.set(ime, (izvori.get(ime) ?? 0) + 1);
  }
  if (iz.reklamaOk && ch.zapitvania > 0) izvori.set("Рекламата", ch.zapitvania);
  const redIzvori = [...izvori.entries()].map(([ime, n]) => ({ ime, n })).sort((x, y) => y.n - x.n);
  return {
    postove: izlezli.filter((p) => p.tip === "post").length,
    storita: izlezli.filter((p) => p.tip === "storie").length,
    chakat: ps.length - izlezli.length,
    sOtgovor: ms.filter((x) => izpraten(x, iz.politika, iz.izprateni)).length,
    chernovi: ms.filter((x) => x.otgovor && !izpraten(x, iz.politika, iz.izprateni)).length,
    predadeni: ms.filter((x) => x.predadeno).length,
    otSaobshtenia: ms.filter((x) => x.zapitvane).length,
    zapitvania: redIzvori.reduce((s, x) => s + x.n, 0),
    reklamaOk: iz.reklamaOk,
    pohartcheno: iz.reklamaOk ? ch.pohartcheno : 0,
    klikove: iz.reklamaOk ? ch.klikove : 0,
    otReklamata: iz.reklamaOk ? ch.zapitvania : 0,
    izvori: redIzvori,
  };
}

export const evro = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;
export const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export * from "./instrumenti";
