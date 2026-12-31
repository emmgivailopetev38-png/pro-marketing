/* =====================================================================
   Кориците на ръководствата и стълбовете.

   ЗАЩО: одитът от 24.12.2026 измери, че в ръководствата само 16 % от
   екраните на телефон носят нещо за гледане, а в хъба /rakovodstva 14 %.
   В същото време на сайта стоят 41 готови 3D кадъра (public/demo-3d/*.webp,
   1200×900, 34–75 KB), които се виждат само в /demo.

   Тук всяко ръководство получава корица: кадър, който показва бранша или
   темата му. Ново ръководство без ред тук взима корицата на стълба си,
   затова нищо не остава без картинка.

   Кадрите са рендер от нашите 3D макети (код, не генерирано изображение),
   затова описанието започва с „3D макет“.
   ===================================================================== */

import { KLASTER } from "@/lib/seo/klasteri";

/** Всички готови кадри: ключ → описание за екранните четци (от components/scena3d/demo/spisak.ts). */
export const KADRI = {
  barber: "3D макет: барбършоп с два бръснарски стола пред огледала, чакалня и екран със записан час",
  obuchenie: "3D макет: обучение по AI в барбършоп, маса с лаптопи и екран с програмата",
  fitnes: "3D макет: фитнес зала с пътеки, силова рамка и вход с карта",
  transport: "3D макет: склад с рампи, камиони, мотокар и карта на маршрута",
  patronazh: "3D макет: кухня с порции, микробус за доставка и вратата на получателя",
  schetovodstvo: "3D макет: счетоводна кантора, документите излизат от скенера и се подреждат в папки",
  ohrana: "3D макет: охраняема сграда с камери, бариера на входа и пулт с екрани",
  proizvodstvo: "3D макет: производствена линия с роботи, конвейер и контрол на качеството",
  reciklirane: "3D макет: площадка за рециклиране с контейнери, камион на кантара и бали",
  recepcia: "3D макет: хотелска рецепция със звънящ телефон, лоби и AI рецепция",
  obyavi: "3D макет: жилищен блок с маркирани апартаменти и обяви по телефона",
  apartament: "3D макет: обзаведен апартамент в разрез с хол, кухня, спалня и баня",
  protokol: "3D макет: проверка на пожароизвестяване с датчици, техник и подписан протокол на таблет",
  studio: "3D макет: студио за съдържание с камера, осветление и екран с публикации",
  video: "3D макет: снимане на палет със стока и готово видео на екрана",
  ofis: "3D макет: подреден офис след почистване и готова публикация на екрана",
  remont: "3D макет: стая преди и след ремонт, снимана с телефон за публикация",
  platforma: "3D макет: хотел на море и хотел в планината, свързани с карта за настаняване",
  gradina: "3D макет: градина с езеро, зелена стена и оферта на екрана",
  gosti: "3D макет: два апартамента до морето и отговор към госта по телефона",
  magazin: "3D макет: магазин за хранителни добавки с рафтове, каса и екран с каналите",
  shop: "3D макет: онлайн магазин, маса за опаковане, рафтове със стока и пратки за куриера",
  b2b: "3D макет: фирмен офис с маса за срещи и табло със сделки",
  dokumenti: "3D макет: архив с рафтове, скенер и документи, които се подреждат сами",
  zayavki: "3D макет: хладилен бус, склад с продукти и звънящ телефон със заявки",
  advokat: "3D макет: адвокатска кантора с библиотека, бюро и записана консултация",
  mesarnica: "3D макет: месарница с хладилна витрина и телефон с поръчка",
  stroezh: "3D макет: сграда в строеж с кран, скеле и график на обекта",
  kvartal: "3D макет: жилищна сграда, хотел и къща в един квартал",
  konsult: "3D макет: среща с консултант, папка с условия и готов профил на екрана",
  medicina: "3D макет: лекарски кабинет с кушетка, уреди и картон на екрана",
  salon: "3D макет: козметично студио с кушетка, продукти и записан час",
  mebeli: "3D макет: мебелно производство с циркуляр, плоскости и готов шкаф",
  led: "3D макет: шоурум за осветление с лампи, ленти и поръчка на екрана",
  elektro: "3D макет: подстанция, соларни панели и табло с потреблението",
  tabeli: "3D макет: работилница за рекламни табели със светещи букви",
  pechat: "3D макет: печатна машина, листове и готови кутии",
  vik: "3D макет: баня в разрез с видими тръби и заявка за майстор",
  parking: "3D макет: паркинг с бариера, разпознаване на номера и таксова кабина",
  kompyutri: "3D макет: магазин за компютри и периферия с поръчка на екрана",
  zastrahovka: "3D макет: къща и кола под голям чадър, полица и напомняне за датата",
} as const;

export type Kadar = keyof typeof KADRI;

export type Korica = { kadar: Kadar; src: string; alt: string; width: number; height: number };

/** Корицата по ръководство. */
const PO_SLUG: Record<string, Kadar> = {
  // Основи
  "ai-avtomatizacia-rakovodstvo": "proizvodstvo",
  "kak-da-avtomatiziram-biznesa-si": "pechat",
  "eu-ai-act-za-malak-biznes": "protokol",
  "kakvo-e-ai-agent": "barber",
  "optimizacia-za-ai-tarsachki": "tabeli",
  // Цени и избор
  "kolko-struva-ai-avtomatizacia": "konsult",
  "kolko-struva-chatbot": "kompyutri",
  "ai-agencia-balgaria-izbor": "b2b",
  "chatgpt-sam-ili-agencia": "obuchenie",
  "n8n-make-ili-agencia": "mebeli",
  "ai-agent-ili-chatbot": "magazin",
  "ai-za-schetovoditel-vs-softuer": "dokumenti",
  // Телефон, чат и сайт
  "propusnatite-obazhdania": "zayavki",
  "propusnati-zapitvania-ot-sayta": "vik",
  "ai-chatbot-facebook-instagram": "studio",
  // По бранш
  "ai-za-schetovodna-kantora": "schetovodstvo",
  "ai-za-hotel-i-restorant": "recepcia",
  "ai-za-klinika-i-kabinet": "medicina",
  "ai-za-imoten-broker": "obyavi",
  "ai-za-zastrahovatelen-broker": "zastrahovka",
  "ai-za-avtoservice": "parking",
  "ai-za-onlain-magazin": "shop",
  "ai-za-transportna-firma": "transport",
  "ai-za-salon-i-fitnes": "salon",
  "ai-za-stroitelna-firma": "stroezh",
  "ai-za-advokatska-kantora": "advokat",
};

/** Корицата по стълб: за самия стълб и за ръководство без собствен ред. */
const PO_STALB: Record<string, Kadar> = {
  "/ai-avtomatizacia": "proizvodstvo",
  "/ai-agenti": "b2b",
  "/ai-chatbot": "magazin",
  "/ai-crm": "konsult",
  "/glasov-ai-agent": "recepcia",
  "/ai-marketing": "studio",
  "/kibersigurnost": "ohrana",
};

const PO_PODRAZBIRANE: Kadar = "b2b";

export function korica(kadar: Kadar): Korica {
  return { kadar, src: `/demo-3d/${kadar}.webp`, alt: KADRI[kadar], width: 1200, height: 900 };
}

/** Корицата на едно ръководство (своя → на стълба му → по подразбиране). */
export function koricaZa(slug: string): Korica {
  const stalb = KLASTER[slug]?.stalb;
  return korica(PO_SLUG[slug] ?? (stalb ? PO_STALB[stalb] : undefined) ?? PO_PODRAZBIRANE);
}

/** Корицата на един стълб. */
export function koricaNaStalb(path: string): Korica {
  return korica(PO_STALB[path] ?? PO_PODRAZBIRANE);
}
