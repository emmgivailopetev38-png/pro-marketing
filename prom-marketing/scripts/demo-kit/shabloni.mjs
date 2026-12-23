/* Шаблоните на novo.mjs. Веднага след генериране минават tsc и eslint. */

const ob = (c, ti, vie) => (c.obr === "ti" ? ti : vie);

export const pageEkip = (c) => `import { demoMeta, demoViewport } from "@/components/demo-kit/meta";
import { shrift } from "@/components/demo-kit/shriftove/${c.shrift}";
import { ${c.Ime}Demo } from "./${c.Ime}Demo";

/** ${c.pat}: лично демо за «име, фирма, бранш». Уау-то: «едно изречение». Всичко е примерно. */
export const metadata = demoMeta({
  url: "${c.url}",
  title: "Демо · «какво, до 50 знака»",
  description: "«Една полза, до 100 знака, без цена.»",
  index: false,
});
export const viewport = demoViewport("${c.vid}");

export default function Stranica() {
  return (
    <div className={shrift}>
      <${c.Ime}Demo />
    </div>
  );
}
`;

export const pagePartnyor = (c) => `import { notFound } from "next/navigation";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { demoMeta, demoViewport } from "@/components/demo-kit/meta";
import { shrift } from "@/components/demo-kit/shriftove/${c.shrift}";
import { demoMayak } from "@/lib/partnyor/demo-mayak";
import { partnerBySlug } from "@/lib/partnyor/repository";
import { isValidSlug, pyrvoIme, telE164, telZaPokaz, viberChat } from "@/lib/partnyor/rules";
import { ${c.Ime}Demo } from "./${c.Ime}Demo";

/**
 * ${c.pat}: лично демо за «фирма, бранш», лийд на партньора. Само за слъга „${c.slug}“.
 * Маякът: ?k=<код> на нейната витрина → броячът в портала ѝ, само за хора и само с валиден код.
 */
export const dynamic = "force-dynamic";

const SLUG = "${c.slug}";

export const metadata = demoMeta({
  url: "${c.url}",
  title: "Демо · «какво, до 50 знака»",
  description: "«Една полза, до 100 знака, без цена.»",
  index: false,
  bezReferrer: true,
});
export const viewport = demoViewport("${c.vid}");

export default async function Stranica({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ k?: string | string[] }> }) {
  const { slug } = await params;
  if (slug !== SLUG || !isValidSlug(slug)) notFound();
  const partner = await partnerBySlug(slug);
  const tel = partner ? telE164(partner.phone) : null;
  if (!partner || !tel) notFound();

  await demoMayak(partner, (await searchParams).k);

  const kontakt: DemoKontakt = {
    ime: pyrvoIme(partner.full_name),
    telefon: telZaPokaz(partner.phone),
    tel,
    viber: viberChat(partner.phone),
    slug: partner.slug,
  };

  return (
    <div className={shrift}>
      <${c.Ime}Demo kontakt={kontakt} />
    </div>
  );
}
`;

export function danniTs(c) {
  const p = c.chie === "partnyor";
  const glava = p ? "export const danni = (targovec: Targovec): DemoDanni => ({" : "export const DANNI: DemoDanni = {";
  const kray = p ? "});" : "};";
  const targovec = p ? "targovec," : "targovec: TEODOR,";
  const s = p ? "${targovec.ime}" : "Теодор";
  const k = p ? "`" : '"';
  return `import type { DemoDanni, Ekran, Sabitie${p ? ", Targovec" : ""} } from "@/components/demo-kit";${p ? "" : '\nimport { TEODOR } from "@/components/demo-kit/targovci";'}

/* Данните на демото. Всичко е примерно. SABITIA е единственият масив: екраните, отчетът и картинката се смятат от него. */

export const FIRMA = "«името в лентата на софтуера»";

/** Един ден: 6–8 събития с час, неправилни числа, негови думи. \`replika\` е разговорът в телефона. */
export type Den = Sabitie & { ot: string; replika: string; otgovor: string; brojka: number };

export const SABITIA: Den[] = [
  { chas: "07:34", ot: "«име 1»", replika: "«какво пита»", otgovor: \`Здравейте, AI асистентът на \${FIRMA}. «нещо полезно веднага»\`, tekst: "«какво стана в системата»", ikona: "✅", brojka: 3 },
  { chas: "09:12", ot: "«име 2»", replika: "«какво пита»", otgovor: "«отговорът»", tekst: "«какво стана»", ikona: "✅", brojka: 7 },
  { chas: "11:48", ot: "«име 3»", replika: "«неясна заявка»", otgovor: "«пита пак и предава»", tekst: "«не разбра и предаде на човек»", ikona: "👤", vid: "chovek", brojka: 0 },
  { chas: "16:05", ot: "«име 4»", replika: "«какво пита»", otgovor: "«отговорът»", tekst: "«какво стана»", ikona: "✅", brojka: 4 },
];

/** Всички числа на страницата идват оттук. */
export const smetni = (minali: readonly Den[]) => ({
  obshto: minali.length,
  sami: minali.filter((x) => x.vid !== "chovek").length,
  predadeni: minali.filter((x) => x.vid === "chovek").length,
  brojki: minali.reduce((a, x) => a + x.brojka, 0),
});

const EKRANI: Ekran[] = [
  { id: "uau", ime: "«Екран 1»", zaKogo: "«за кого е»", zaglavie: "«Уау-то с едно заглавие»", uvod: "«Увод до 30 думи.»" },
  { id: "spisak", ime: "«Екран 2»", zaKogo: "«офисът»", zaglavie: "«Заглавие»", uvod: "«Увод до 30 думи.»", chas: "16:30" },
  { id: "otchet", ime: "Отчетът", zaKogo: "${ob(c, "ти", "Вие")}, в 8:00", zaglavie: "«Денят, събран в един чат»", uvod: "«Увод до 30 думи.»", chas: "08:00" },
  { id: "nastroiki", ime: "Настройки", zaKogo: "${ob(c, "ти решаваш", "Вие решавате")}", zaglavie: "«Какво сменя сам»", uvod: "«Увод до 30 думи.»", chas: "08:10" },
];

${glava}
  klient: { ime: "«галеното име»", firma: "«фирма»", bransh: "«бранш»" },
  obrashtenie: "${c.obr}",
  ${targovec}
  nachalo: {
    h1: "«Крайният резултат в неговия ден»",
    podred: ${k}«Разбира се и от човек, който не е бил на срещата. С ${s} ${ob(c, "се чухте", "говорихте")} в …»${k},
    buton: "▶ «${ob(c, "Пусни", "Пуснете")} …»",
    sledvashta: ${k}«разговор с ${s} в …»${k},
  },
  chuhme: [
    { glavno: "«Най-голямата болка, с негови думи.»", oshte: "«Числото, което каза.»" },
    { glavno: "«Второто, което каза.»" },
    { glavno: "«Третото, което каза.»" },
  ],
  rama: { ime: FIRMA, den: "«Вторник, 12.01»", zaglavie: "«Един ден във фирмата»", uvod: "Клиентите, имената и числата са примерни. В системата влизат ${ob(c, "твоите", "Вашите")}." },
  ekrani: EKRANI,
  vodach: {
    telefon: [
      { id: "den", ekran: "uau", ime: "«Денят»", podskazka: "«15–18 думи: какво да натисне и какво ще види.»" },
      { id: "lenta", ekran: "uau", ime: "«Какво стана»", podskazka: "«Подсказка.»", cel: "uau-lenta" },
      { id: "spisak", ekran: "spisak", ime: "«Списъкът»", podskazka: "«Подсказка.»" },
      { id: "predadeno", ekran: "spisak", ime: "«Какво стигна до човек»", podskazka: "«Подсказка.»", cel: "spisak-predadeno" },
      { id: "nastroiki", ekran: "nastroiki", ime: "«${ob(c, "Ти решаваш", "Вие решавате")}»", podskazka: "«Подсказка.»" },
      { id: "otchet", ekran: "otchet", ime: "В 8:00: готово", podskazka: "«Подсказка.»" },
    ],
  },
  nakratko: [
    { koi: "${ob(c, "Ти", "Вие")}", kakvo: "«какво получава»" },
    { koi: "Офисът", kakvo: "«какво получава»" },
    { koi: "Клиентите", kakvo: "«какво получават»" },
  ],
  dnesS: {
    redove: [
      { dnes: "«Стъпка от деня му днес.»", sas: "«Същата стъпка със системата.»" },
      { dnes: "«Стъпка 2.»", sas: "«Стъпка 2 със системата.»" },
      { dnes: "«Стъпка 3.»", sas: "«Стъпка 3 със системата.»" },
    ],
  },
  /* По желание. Числата са от срещата, по-ниското от казаните. Няма числа → изтрий целия блок. */
  kalkulator: {
    poleta: [
      { id: "broi", ime: "«Обаждания на ден»", stoinost: 20, min: 1, max: 300 },
      { id: "minuti", ime: "«Минути на обаждане»", stoinost: 3, min: 1, max: 30 },
      { id: "dni", ime: "Работни дни в седмицата", stoinost: 5, min: 1, max: 7 },
    ],
    predi: "«Толкова време се връща»",
    period: "на седмица",
    kak: "«Как е сметнато, с едно изречение.»",
  },
  kakSeUchi: [
    { z: "«Откъде знае стоката и хората»", t: "«Отговор.»" },
    { z: "«С коя негова система се връзва»", t: "«Отговор.»" },
    { z: "«Какво сменя сам»", t: "«Отговор.»" },
    { z: "Как следим, че работи", t: "«Седмичният отчет с разговорите.»" },
  ],
  posle: ["«Какво може да се добави.»", "«Второ.»"],
  vaprosi: [
    { v: "Ще работи ли при ${ob(c, "мен", "нас")}?", o: "«Честен отговор с негово число.»" },
    { v: "Какво става, ако не разбере или сгреши?", o: "«Отговор с примера от демото.»" },
    { v: "Ако клиентът иска човек?", o: "«Отговор.»" },
    { v: "Ако клиентът попита за цена?", o: "«Отговор.»" },
    { v: "Трябва ли да сменяме номера или програмата?", o: "«Отговор.»" },
    { v: "Кой го поддържа?", o: "«Отговор.»" },
  ],
  krai: { zaglavie: "«Върхът пак, с едно изречение»", sledvashta: ${k}«разговор с ${s} в …»${k} },
  preprati: { tekst: "«Виж как минава един ден, когато …:»", url: "${c.url}" },
  primerno: "Клиентите, имената и числата на тази страница са примерни. В системата влизат ${ob(c, "твоите", "Вашите")}.",
${kray}
`;
}

export function demoTsx(c) {
  const p = c.chie === "partnyor";
  return `"use client";

import { ${p ? "useMemo, " : ""}useState } from "react";
${p ? 'import type { DemoKontakt } from "@/app/demo/demo-kontakt";\n' : ""}import { DemoStranica, HvanataGreshka, Nastroika, OtchetChat, OtchetMini, PredadenoNaChovek, TablicaKarti, ${p ? "otKontakt, " : ""}useDen } from "@/components/demo-kit";
import { ${p ? "danni" : "DANNI"}, FIRMA, SABITIA, smetni } from "./danni";
import { Uau } from "./Uau";

/* Сглобката: състоянието на демото и съдържанието на екраните. Редът на страницата е в комплекта. */

const VSICHKO = smetni(SABITIA);

export function ${c.Ime}Demo(${p ? "{ kontakt }: { kontakt: DemoKontakt }" : ""}) {
  const den = useDen(SABITIA);
  const [pozdrav, setPozdrav] = useState("");
${p ? "  const DANNI = useMemo(() => danni(otKontakt(kontakt)), [kontakt]);\n" : ""}
  return (
    <DemoStranica
      danni={DANNI}
      tema="${c.vid}"
      den={den}
      priOtnachalo={() => setPozdrav("")}
      kartina={<OtchetMini ime={FIRMA} chas="08:00" chisla={[{ n: VSICHKO.obshto, t: "«обаждания»" }, { n: VSICHKO.sami, t: "«готови без човек»" }, { n: VSICHKO.predadeni, t: "«предадени на човек»" }]} />}
      ekrani={{
        uau: <Uau den={den} pozdrav={pozdrav} />,
        spisak: (
          <>
            <TablicaKarti
              ime="«Списъкът за деня»"
              koloni={[
                { id: "ot", ime: "Клиент", kletka: (r) => r.ot, glavna: true },
                { id: "chas", ime: "Час", kletka: (r) => r.chas },
                { id: "brojka", ime: "«Брой»", kletka: (r) => r.brojka, dyasno: true },
              ]}
              redove={SABITIA}
              kljuch={(r) => r.chas}
              prazno="«Утре: още няма нищо, започва в 07:30.»"
            />
            <div id="spisak-predadeno">
              <PredadenoNaChovek na="${ob(c, "на теб", "на Вас")}" koi="«кой»" zashto="«Защо.»" kontekst="«Какво вече се знае.»" />
              <HvanataGreshka greshka="«Какво не разбра.»" hvanata="«Как се хвана.»" otgovor="«отговорът»" veche="«Какво прави оттук нататък.»" />
            </div>
          </>
        ),
        otchet: <OtchetChat ime={FIRMA} pod="08:00 · «ден»" pozdrav="Добро утро! Вчера:" redove={[{ ikona: "📞", tekst: \`«Обаждания»: \${VSICHKO.obshto}.\` }, { ikona: "👤", tekst: \`«Предадени»: \${VSICHKO.predadeni}.\` }]} />,
        nastroiki: <Nastroika vid="pole" ime="Името в поздрава" stoinost={pozdrav} smeni={setPozdrav} primer={FIRMA} efekt={\`„Здравейте, AI асистентът на \${pozdrav || FIRMA}.“\`} />,
      }}
    />
  );
}
`;
}

export const uauTsx = (c) => `"use client";

import { Baloni, Broiki, DenKontroli, DveKoloni, Lenta, Telefon, type Balon, type Den as DenKit } from "@/components/demo-kit";
import { FIRMA, smetni, type Den } from "./danni";
import s from "./${c.ime}.module.css";

/* Уау-то: «едно изречение какво става пред очите му». Това е собственото на демото, тук отива времето. */

export function Uau({ den, pozdrav }: { den: DenKit & { minali: readonly Den[] }; pozdrav: string }) {
  const baloni: Balon[] = den.minali.flatMap((x) => [
    { ot: "chovek" as const, ime: x.ot, tekst: x.replika },
    { ot: "ai" as const, tekst: x.otgovor.replace(FIRMA, pozdrav || FIRMA), vid: x.vid, sled: 700 },
  ]);
  const b = smetni(den.minali);
  return (
    <>
      <DenKontroli den={den} />
      <Broiki chisla={[{ n: b.obshto, t: "«обаждания»" }, { n: b.sami, t: "«готови»" }, { n: b.predadeni, t: "«при човек»" }]} />
      <DveKoloni>
        <Telefon ime={pozdrav || FIRMA} pod="🤖 AI асистент · примерен разговор" chas={den.chas}>
          <Baloni baloni={baloni} pishe={den.faza === "varvi" && !den.broi} prazno="«Какво ще види, щом натисне ▶.»" />
        </Telefon>
        <div id="uau-lenta" className={s.lenta}>
          <Lenta redove={den.minali} prazno="«Още няма нищо. Започва в 07:30.»" />
        </div>
      </DveKoloni>
    </>
  );
}
`;

export const ogTsx = (c) => `import { ogKartina } from "@/components/demo-kit/og";

export const alt = "«Какво показва картинката»";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogKartina({
    tema: "${c.vid}",
    nad: "«Бранш» · демо",
    zaglavie: "«Резултатът, до 45 знака»",
    podred: "«Една полза»",
    karta: "«Системата» · примерно",
    redove: [{ t: "«ред 1»" }, { t: "«ред 2»" }, { t: "«ред 3»" }],
    gotovo: "Готово за деня ✓",
    podpis: "petevai.com · promarketing.pw",
  });
}
`;

export const modulCss = () => `/* Само собственото на уау-то. Цветовете са променливите на комплекта: --ak, --akT, --akM, --akS, --kart, --fon, --lin, --t, --t2, --ok, --vn, --r. */

.lenta {display:grid; gap:14px}
`;
