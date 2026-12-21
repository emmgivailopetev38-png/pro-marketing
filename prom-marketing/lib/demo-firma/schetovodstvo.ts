import type { Lice, Sastoyanie } from "./tipove";
import { datumSrok, ddsSrok, dniDo, mesecDokumenti, slovoDni } from "./vreme";

/* Лицето „Счетоводство“. Всички числа се смятат от масивите тук. */

export const VSICHKI_FIRMI = 38;

/** Клиентите на кантората, които още не са пратили документите за месеца (примерни). */
export const BEZ_DOKUMENTI = [
  { ime: "Строителна фирма", uau: true },
  { ime: "Автосервиз", uau: false },
  { ime: "Фризьорски салон", uau: false },
  { ime: "Кафе-сладкарница", uau: false },
  { ime: "Онлайн магазин за дрехи", uau: false },
  { ime: "Транспортна фирма", uau: false },
  { ime: "Зъболекарски кабинет", uau: false },
] as const;

/** Въпросите от клиентите от вчера. Неотговореният е предаден на счетоводителя. */
export const VAPROSI_KLIENTI = [
  { tema: "срокът за ДДС", otgovoren: true },
  { tema: "получена ли е фактура", otgovoren: true },
  { tema: "какво трябва за месеца", otgovoren: true },
  { tema: "справка за банката", otgovoren: false },
] as const;

export function chakame(s: Sastoyanie): string[] {
  return BEZ_DOKUMENTI.filter((f) => !(f.uau && s.uauGotovo)).map((f) => f.ime);
}

export function pratili(s: Sastoyanie): number {
  return VSICHKI_FIRMI - chakame(s).length;
}

const FAKTURA = {
  dostavchik: "Строителни материали ООД",
  nomer: "0000004127",
  osnova: "1 240,00",
  dds: "248,00",
};

export const SCHETOVODSTVO: Lice = {
  bransh: "schetovodstvo",
  tab: "Счетоводство",
  vasheIme: "Вашата кантора",
  kraenIme: "кантората",
  vid: "Счетоводна кантора",
  akcent: "#0b6e4f",
  kanalOtchet: "Отчетът идва в Telegram или по имейл, където Ви е удобно.",
  uvodOtchet: "В 8:00 на телефона Ви идва отчет: кой е пратил документи, на кого е напомнено и колко дни има до ДДС.",
  otchet: (s, dnes) => {
    const dni = dniDo(dnes, ddsSrok(dnes));
    const otg = VAPROSI_KLIENTI.filter((v) => v.otgovoren).length;
    return [
      { ikona: "📄", tekst: `Документи за месеца: ${pratili(s)} от ${VSICHKI_FIRMI} фирми` },
      { ikona: "🔔", tekst: `Напомнено на ${BEZ_DOKUMENTI.length}` },
      { ikona: "📅", tekst: `ДДС до ${datumSrok(dnes)}: ${slovoDni(dni)}` },
      { ikona: "📩", tekst: `Въпроси от клиенти: ${VAPROSI_KLIENTI.length} (отговорени ${otg})` },
    ];
  },
  uau: {
    zaglavie: "Клиентът снима фактура, а Вие получавате готов ред",
    zaKogo: "за счетоводителя, вечерта",
    uvod: "Вчера в 21:47 строителната фирма праща снимка във Viber. Натиснете и вижте какво става след нея.",
    kanal: "Viber · клиент",
    sabitiya: () => [
      { chas: "21:47", ot: "klient", tekst: "📷 faktura.jpg\nПоследната за месеца", pauza: 400 },
      { chas: "21:47", ot: "ai", tekst: "Здравейте, аз съм AI асистентът на кантората. Получих фактурата и я записах при документите Ви за месеца. Счетоводителят ще я провери.", pauza: 2000 },
    ],
    rezultatZaglavie: "Нов ред в документите",
    rezultat: (dnes) => [
      { ime: "Доставчик", stoinost: FAKTURA.dostavchik },
      { ime: "Номер", stoinost: FAKTURA.nomer, mono: true },
      { ime: "Дата", stoinost: mesecDokumenti(dnes).den28, mono: true },
      { ime: "Данъчна основа", stoinost: FAKTURA.osnova, mono: true },
      { ime: "ДДС", stoinost: FAKTURA.dds, mono: true },
    ],
    status: "за проверка",
    belezhka:
      "Снимката може да дойде по имейл, през линк или във Viber, ако правилата на Viber го позволяват при Вас. Редът влиза в таблица. Дали и как може да стига до Вашата счетоводна програма, проверяваме заедно на разговора.",
  },
  napomnyaniya: {
    zaglavie: "Кой не е пратил документи и какво му тръгва",
    zaKogo: "за клиентите на кантората",
    uvod: "Сменете деня и вижте съобщението, което тръгва само.",
    varianti: (_firma, s, dnes) => {
      const m = mesecDokumenti(dnes).ime;
      return [
        {
          id: "d3",
          etiket: "Ден 3",
          komu: `до ${chakame(s).length} фирми`,
          koga: "09:00",
          tekst: `Здравейте! Напомняме за документите за ${m}: фактурите за покупки и продажби и банковото извлечение. Можете просто да ги снимате и пратите тук.`,
        },
        {
          id: "d7",
          etiket: "Ден 7",
          komu: `до ${chakame(s).length} фирми и копие до Вас`,
          koga: "09:00",
          tekst: `Здравейте! Срокът за ДДС е ${datumSrok(dnes)} и още чакаме документите Ви за ${m}. Пратете ги до петък, за да ги проверим спокойно.`,
        },
      ];
    },
    spisakZaglavie: "Чакаме документи от",
    spisak: (s) => chakame(s),
    belezhka:
      "Съобщението тръгва по имейл или във Viber, според това как Ви пишат клиентите. Viber има свои правила за такива съобщения, затова на разговора избираме канала заедно.",
  },
  vaprosi: {
    zaKogo: "за клиентите на кантората, по всяко време",
    uvod: "Изберете въпрос или напишете свой.",
    chipove: [
      {
        vapros: "До кога е срокът?",
        klyuchovi: ["срок", "кога", "ддс"],
        otgovor: (_s, dnes) =>
          `ДДС декларацията за ${mesecDokumenti(dnes).ime} се подава до ${datumSrok(dnes)}. Документите ни трябват до 7-ми, за да има време за проверка.`,
      },
      {
        vapros: "Получихте ли фактурата?",
        klyuchovi: ["фактура", "получ"],
        otgovor: (s) =>
          s.uauGotovo
            ? `Да, фактура № ${FAKTURA.nomer} от ${FAKTURA.dostavchik} е записана. Счетоводителят ще я провери днес.`
            : "Още не виждам нова фактура от Вас. Снимайте я и я пратете тук, ще я запиша веднага.",
      },
      {
        vapros: "Трябва ми справка за банката",
        klyuchovi: ["справк", "банк", "удостовер"],
        otgovor: () => "Това ще го подготви счетоводителят. Предадох му молбата Ви и той ще Ви пише в работно време.",
        predava: true,
      },
    ],
    rezerven: "Предадох въпроса на счетоводителя. Ще Ви отговори в работно време.",
  },
  roli: {
    uvod: "Сменете ролята и вижте какво стои на екрана.",
    roli: [
      {
        id: "sobstvenik",
        ime: "Собственик",
        vizhda: ["всички клиенти и документите им", "кой не е пратил и на кого е напомнено", "въпросите и кой ги поема", "сроковете на всички фирми"],
        neVizhda: [],
      },
      {
        id: "schetovoditel",
        ime: "Счетоводител",
        vizhda: ["своите фирми и документите им", "редовете за проверка", "въпросите, предадени на него"],
        neVizhda: ["фирмите на колегите"],
      },
      {
        id: "klient",
        ime: "Клиент",
        vizhda: ["своите документи и какво още трябва", "своя срок за ДДС"],
        neVizhda: ["другите клиенти на кантората", "вътрешните бележки"],
      },
    ],
  },
  poluchavate: [
    "Документите от клиентите идват на едно място, подредени по фирма и месец.",
    "Снимка или PDF става ред с доставчик, номер, дата, основа и ДДС, а счетоводителят само го проверява.",
    "Напомнянията за документи тръгват сами на 3-тия и на 7-ия ден.",
    "Повтарящите се въпроси получават отговор веднага, а другите стигат до правилния човек.",
    "Отчетът в 8:00 показва кой още не е пратил документи и кой срок наближава.",
  ],
  doverie: "Данните на клиентите Ви са Ваши. Къде се пазят и през кои услуги минават, показваме на разговора.",
  prizovS: "Вашите клиенти",
};
