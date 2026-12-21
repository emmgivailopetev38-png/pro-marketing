/* Видео отзивите — едно място за данните (15.12.2026).

   Изнесени от app/otzivi/page.tsx, за да ги ползват и страниците на
   партньорите (/t/<slug>). ⛔ Само истински думи и числа (виж коментара
   в app/otzivi/page.tsx). Строителят: без име, град и фирма. */

export type Karta = {
  /** котвата и името на миниатюрата в public/otzivi/email/ */
  id: string;
  video: string;
  poster: string;
  /** продължителност, за етикета */
  len: string;
  who: string;
  role: string;
  /** дословно */
  quote: string;
  /** откъде е цитатът, ако не е в самото видео на картата */
  cite?: string;
  rezultat: string;
  napravihme?: string;
};

export const STROITEL: Karta = {
  id: "stroitel",
  video: "/otzivi/video/stroitel.mp4",
  poster: "/otzivi/video/stroitel.jpg",
  len: "1:15",
  who: "Клиент от строителството",
  role: "строи еднофамилни къщи · лицето е скрито по негово желание",
  quote: "За месец имам 50–60 запитвания. Допреди това получавах 3–4 на месец.",
  rezultat: "От 3–4 на 50–60 запитвания на месец, по неговите думи.",
  napravihme: "Видеа и реклами с AI за месец напред. За 6 седмици (22.09–03.11) одобри 107 видеа и реклами (по CRM).",
};

export const IVO: Karta = {
  id: "ivo",
  video: "/otzivi/video/ivo.mp4",
  poster: "/otzivi/video/ivo.jpg",
  len: "1:21",
  who: "Иво",
  role: "кредитен консултант, Плевен",
  quote: "В момента времето е сведено до под две минути.",
  rezultat: "Договор с клиент за под 2 минути, по неговите думи.",
  napravihme: "AI система (CRM) за заявките, документите и договорите. В нея работят 8 автоматизации: 539 изпълнения от 26.10 до 04.12 (по базата му).",
};

export const NELI_FIRMI: Karta = {
  id: "neli",
  video: "/otzivi/video/neli.mp4",
  poster: "/otzivi/video/neli.jpg",
  len: "1:25",
  who: "Нели",
  role: "основател на B2B платформа",
  quote: "Определено много по-бързо стават нещата.",
  rezultat: "Много по-бързо, по нейните думи. Колко часа спестява, не сме мерили.",
  napravihme: "AI асистент за търсенето на специалисти, имейлите и статиите. Беше готов за 3–4 работни дни.",
};

export const KATI: Karta = {
  id: "kati",
  video: "/otzivi/video/kati.mp4",
  poster: "/otzivi/video/kati.jpg",
  len: "1:45",
  who: "Кати",
  role: "терапевт и психолог, Пловдив · менторска програма",
  quote: "Направих някакви 300 хиляди гледания близо… на един клип във Фейсбук!",
  rezultat: "278 000 гледания на един клип във Facebook (по скрийншота ѝ от 19.11). Клипът е направен с AI, без платена реклама.",
  napravihme: "Менторска програма. Сама прави видеата и профилите си с AI, а ние я водим.",
};

export const NELI_HORA: Karta = {
  id: "neli",
  video: "/ivailo/viber/0412-v-otziv-neli.mp4",
  poster: "/otzivi/video/30s/neli.jpg",
  len: "0:23",
  who: "Нели",
  role: "основател на B2B платформа",
  quote: "Обясняваш го дори за лаици като мен.",
  cite: "от пълния запис на срещата, 25.11",
  rezultat: "AI асистентът ѝ беше готов за 3–4 работни дни. „Определено много по-бързо стават нещата“, казва тя във видеото.",
};

/** Всички видео отзиви с уникален ключ — за избора в портала на партньора. */
export const OTZIVI_VIDEA: Array<{ key: string; karta: Karta; grupa: "firmi" | "hora" }> = [
  { key: "stroitel", karta: STROITEL, grupa: "firmi" },
  { key: "ivo", karta: IVO, grupa: "firmi" },
  { key: "neli", karta: NELI_FIRMI, grupa: "firmi" },
  { key: "kati", karta: KATI, grupa: "hora" },
  { key: "neli-kratko", karta: { ...NELI_HORA, id: "neli-kratko" }, grupa: "hora" },
];

export const OTZIV_KEYS = OTZIVI_VIDEA.map((v) => v.key);

export function otzivPoKey(key: string) {
  return OTZIVI_VIDEA.find((v) => v.key === key) ?? null;
}
