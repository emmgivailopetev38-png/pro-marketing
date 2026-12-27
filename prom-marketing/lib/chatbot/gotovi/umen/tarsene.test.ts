import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/seo/site";
import { stariTablici } from "../stari-tablici";
import { STRANICI } from "./stranici";
import { napraviTarsachka } from "./tarsene";
import { DEMO_PUBLICHNI, ZABRANENI, proveriAdres, proveriEtiket } from "./zakoni";

const tarsi = napraviTarsachka(STRANICI);
const FAYL = path.join(process.cwd(), "lib/chatbot/gotovi/umen/stranici.ts");

/** В картата на сайта, но чатът не води към тях. */
const IZKLYUCHENI = [
  "/", // човекът вече е на сайта, а „началната страница“ не отговаря на нищо
  // демота извън DEMO_PUBLICHNI
  "/demo/reciklirane", "/demo/ohrana", "/demo/dokumenti", "/demo/b2b", "/demo/influencer", "/demo/obshtina", "/demo/protokol",
];

const ZAYAVKI: [string, string][] = [
  ["а сертификат давате ли", "/obuchenia-s-vaucher"],
  ["пратете ми нещо да прочета", "/narachnik"],
  ["защо не ManyChat", "/ai-chatbot"],
  ["климатици монтирам", "/rakovodstva/ai-za-stroitelna-firma"],
  ["курсистите звънят по цял ден за часове", "/rakovodstva/propusnatite-obazhdania"],
  ["доставка и размери питат", "/rakovodstva/ai-za-onlain-magazin"],
  ["покажете нещо готово", "/portfolio"],
  ["какво е ели и мога ли да я чуя", "/glasov-ai-agent"],
  ["портфолио", "/portfolio"],
  ["отзиви от клиенти", "/otzivi"],
  ["лош отзив в гугъл", "/video/otgovor-na-losh-otziv-s-ai"],
  ["ваучер", "/obuchenia-s-vaucher"],
  ["обучение за служители", "/obuchenie-az"],
  ["менторство", "/mentor"],
  ["онлайн курс", "/kurs"],
  ["статии за ai", "/rakovodstva"],
  ["видео уроци", "/video"],
  ["лични данни", "/privacy"],
  ["biskvitki", "/cookies"],
  ["общи условия", "/terms"],
  ["условия за курса", "/usloviya-kursove"],
  ["наръчник pdf", "/narachnik"],
  ["одит на процесите", "/automation-audit"],
  ["n8n", "/rakovodstva/n8n-make-ili-agencia"],
  ["ai act", "/rakovodstva/eu-ai-act-za-malak-biznes"],
  ["законът за ai", "/rakovodstva/eu-ai-act-za-malak-biznes"],
  ["ще ме замени ли ai", "/video/shte-zameni-li-ai-rabotata"],
  ["клониране на глас", "/video/klonirane-na-glas"],
  ["claude или gemini", "/video/chatgpt-claude-ili-gemini"],
  ["проверка на договор", "/video/proverka-na-dogovor-s-ai"],
  ["грешки във фактурите", "/video/ai-proverka-na-fakturi"],
  ["анализ на продажбите", "/video/analiz-na-prodazhbi-s-chatgpt"],
  ["застраховки", "/rakovodstva/ai-za-zastrahovatelen-broker"],
  ["zastrahovki", "/rakovodstva/ai-za-zastrahovatelen-broker"],
  ["зъболекарски кабинет", "/rakovodstva/ai-za-klinika-i-kabinet"],
  ["ресторант", "/rakovodstva/ai-za-hotel-i-restorant"],
  ["hotel", "/demo/hotel"],
  ["онлайн магазин", "/demo/shop"],
  ["пропуснати обаждания", "/rakovodstva/propusnatite-obazhdania"],
  ["запитванията от сайта се губят", "/rakovodstva/propusnati-zapitvania-ot-sayta"],
  ["чатбот за инстаграм", "/rakovodstva/ai-chatbot-facebook-instagram"],
  ["разликата между агент и чатбот", "/rakovodstva/ai-agent-ili-chatbot"],
  ["english", "/en"],
  ["партньорска програма за агенции", "/partneri"],
];

describe("индексът на страниците", () => {
  it("адресите са тези от картата на сайта без изключените", () => {
    const karta = sitemap().map((z) => z.url.slice(SITE_URL.length) || "/");
    for (const a of IZKLYUCHENI) expect(karta, a).toContain(a);
    expect(STRANICI.map((z) => z.adres).sort()).toEqual(karta.filter((a) => !IZKLYUCHENI.includes(a)).sort());
  });

  it("няма повторен адрес или надпис", () => {
    expect(new Set(STRANICI.map((z) => z.adres)).size).toBe(STRANICI.length);
    expect(new Set(STRANICI.map((z) => z.etiket)).size).toBe(STRANICI.length);
  });

  it.each(STRANICI.map((z) => [z.adres, z] as const))("%s: позволен адрес, надпис до 28 знака по законите и думи", (adres, z) => {
    expect(proveriAdres(adres)).toEqual([]);
    expect(ZABRANENI.some((x) => adres === x.replace(/\/$/, "") || adres.startsWith(x.endsWith("/") ? x : `${x}/`))).toBe(false);
    if (adres.startsWith("/demo")) expect(DEMO_PUBLICHNI).toContain(adres);
    expect(z.etiket.length).toBeLessThanOrEqual(28);
    expect(proveriEtiket(z.etiket)).toEqual([]);
    expect(z.dumi.filter((d) => !d.trim())).toEqual([]);
    expect(z.dumi.some((d) => !d.startsWith("~"))).toBe(true);
  });

  it("всяка статична страница я има в app/", () => {
    for (const { adres } of STRANICI) {
      if (/^\/(rakovodstva|video)\//.test(adres)) continue;
      expect([`app${adres}`, `app/(legal)${adres}`].some((p) => existsSync(path.join(process.cwd(), p, "page.tsx"))), adres).toBe(true);
    }
  });

  it("всяка страница се намира с някоя от своите думи", () => {
    const nenamereni = STRANICI.filter((z) => !z.dumi.some((d) => !d.startsWith("~") && tarsi(d.replace(/\*/g, ""))[0]?.adres === z.adres));
    expect(nenamereni.map((z) => z.adres)).toEqual([]);
  });

  it("е до 20 КБ и не внася ръководствата и филмите", () => {
    expect(statSync(FAYL).size).toBeLessThanOrEqual(20 * 1024);
    for (const f of ["stranici.ts", "tarsene.ts"]) expect(readFileSync(path.join(path.dirname(FAYL), f), "utf8")).not.toMatch(/from\s+"[^"]*(seo|app|zakoni)/);
  });
});

describe("търсенето", () => {
  it("заявките са поне 30", () => expect(ZAYAVKI.length).toBeGreaterThanOrEqual(30));
  it.each(ZAYAVKI)("„%s“ → %s", (tekst, adres) => expect(tarsi(tekst)[0]?.adres).toBe(adres));

  it("нищо извън темата не дава страница", () => {
    const { izvan } = stariTablici();
    expect(izvan.length).toBeGreaterThanOrEqual(50);
    const dali = [...izvan, "абвгд ежз", "", "   ", "👍", "хаха", "кажи виц", "обичаш ли бира", "а кой ще спечели мача", "какво е времето в русе"].filter((t) => tarsi(t).length > 0);
    expect(dali).toEqual([]);
  });

  it("дава до 3 различни страници, най-близката първа, всяка с поне 1 точка", () => {
    for (const t of ["ai за хотел, ресторант, салон, клиника и адвокат", "чатбот", "фактури", "видео", "сайт за онлайн магазин с чатбот и crm"]) {
      const r = tarsi(t);
      expect(r.length).toBeLessThanOrEqual(3);
      expect(r.every((x) => x.tochki >= 1)).toBe(true);
      expect(r.map((x) => x.tochki)).toEqual(r.map((x) => x.tochki).sort((a, b) => b - a));
      expect(new Set(r.map((x) => x.adres)).size).toBe(r.length);
    }
  });

  it("подкрепяща дума сама не стига, а празен индекс не дава нищо", () => {
    const mini = napraviTarsachka([{ adres: "/a", etiket: "А", dumi: ["~пример*", "казус*"] }]);
    expect(mini("пример")).toEqual([]);
    expect(mini("казуси")).toEqual([{ adres: "/a", etiket: "А", tochki: 1 }]);
    expect(mini("примерни казуси")[0].tochki).toBe(1.25);
    expect(napraviTarsachka([])("чатбот")).toEqual([]);
  });

  it("търси мигновено", () => {
    const ot = performance.now();
    for (let i = 0; i < 50; i++) tarsi("искам да видя как работи чатбот за онлайн магазин и колко струва");
    expect((performance.now() - ot) / 50).toBeLessThan(20);
  });
});
