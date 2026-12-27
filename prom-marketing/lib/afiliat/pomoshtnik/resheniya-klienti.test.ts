// @vitest-environment node
/* Решенията на Ивайло от 27.12.2026 („Да на всичко“) в темите за клиентите: въпросът отваря темата,
   а отговорът казва одобреното и не отлага към него, освен където самото решение праща при него. */
import { describe, expect, it } from "vitest";
import { KOMISIONA, TARGOVCI_TEL_DISPLAY, TARGOVCI_VIBER } from "@/lib/site/targovci";
import { pomoshtnik as p } from "./index";
import { GOST, NACHALO, type Kontekst, type Rezultat } from "./tipove";

const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Пловдив", linkPrezentacia: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };
const HORA: [string, Kontekst][] = [["гост", GOST], ["влязъл", VLYAZAL]];
const vsichko = (r: Rezultat): string => r.blokove.map((b) => ("redove" in b ? b.redove.map((x) => (typeof x === "string" ? x : `${x.etiket} ${x.stoinost}`)).join("\n") : "tekst" in b ? b.tekst : "")).join("\n");
const pita = (tekst: string, k: Kontekst): Rezultat => p.otgovori({ tekst }, NACHALO, k);

/** Номер, въпрос, тема, какво казва, праща ли при Ивайло. */
const RESHENIYA: [number, string, string, string[], boolean][] = [
  [4, "Клиентът ми има втора фирма, взимам ли и от нея?", "preporaka-ot-klienta", ["нова система, сайт или приложение", `${KOMISIONA * 100} % от сумата без ДДС`], false],
  [7, "Човекът ви звънна сам и каза, че е от мен. Мой ли е?", "kaza-che-e-ot-men", ["най-добре преди да ни потърси", "пиши на Ивайло във Viber", "Той проверява и решава"], true],
  [11, "Записах клиента преди три дни, а никой не му се е обадил", "klient-ne-vdiga", ["до следващия работен ден", "след 2 работни дни", "Ще му се обадим“"], true],
  [12, "Отказа се, а сега пак иска, минаха 90 дни", "klient-varna-se", ["среща или оферта от нас, сделката остава твоя", "срокът е изтекъл", "пиши на Ивайло да го поднови"], true],
  [14, "Мога ли да съм на срещата с клиента? Ще ми пратите ли записа?", "na-sreshtata", ["ако и клиентът няма нищо против", "Запис не пращаме"], false],
  [14, "ще ми пратите ли записа", "na-sreshtata", ["разговорът е на клиента"], false],
  [21, "Мога ли да запиша своята фирма или фирма на роднина?", "sebe-si", ["За своята фирма комисионна няма", "се брои като всяка друга"], false],
  [22, "Двама сме препоръчали един и същ човек. Кой взима?", "dvama-edin-klient", ["Комисионната е за един", "на първия", "гледа датите в системата"], true],
  [34, "Клиентът не вдига или каза, че никой не му е звънял. Какво правя?", "klient-ne-vdiga", ["Провери статуса и телефона му", "името на клиента и деня"], true],
  [39, "Не съм ви го записал, но ви го препоръчах преди месец. Става ли сега?", "preporachah-predi", ["Запиши го сега", "е твой", "„Вече е при нас“"], false],
  [62, "Мога ли да видя офертата, договора и сумата на моя клиент?", "vizhdam-oferta", ["те са между нас и клиента", "сумата без ДДС"], false],
  [62, "искам да видя офертата която му пратихте", "vizhdam-oferta", ["Офертата и договора не ги пращаме"], false],
  [64, "От кой номер ще звъннете на клиента ми?", "ot-koi-nomer", ["от български номер", "представяме като Pro Marketing", `звънне на ${TARGOVCI_TEL_DISPLAY}`], false],
  [65, "В кои часове са консултациите? Има ли вечерни или в събота?", "sreshta-chasove", ["от понеделник до петък, между 12 и 18 ч.", "Екипът ще му каже дали става"], false],
  [65, "клиентът може само вечер", "sreshta-chasove", ["между 12 и 18 ч."], false],
  [67, "Може ли консултацията да е лично с Ивайло?", "klient-iska-ivailo", ["води консултант от екипа", "може да се включи на следващата", "защо човекът държи на него"], false],
  [68, "Задължителна ли е камерата на консултацията?", "sreshta-vlizane", ["Камерата не е задължителна", "само с глас"], false],
  [74, "ако клиентът се откаже губя ли комисионната", "klient-otkaza", ["от това, което клиентът реално е платил", "ако парите не му се връщат"], false],
  [80, "Мога ли да пиша на клиентите от предишната си работа?", "moi-klienti-ot-rabotata", ["които те познават лично", "старият ти договор", "не взимай и не ни го пращай"], false],
  [81, "Може ли клиент да мине от един партньор на друг?", "prehvarlyane-klient", ["ако и двамата го напишете на Ивайло", "цялата за новия партньор", "ваша уговорка"], true],
  [88, "мога ли да кача ексел", "moi-klienti-ot-rabotata", ["записват се един по един"], false],
  // същите решения, питани с други думи (независимите проверки, 27.12.2026)
  [59, "кои фирми да не записвам", "kogo-ne", ["са непосилни, или без повтаряща се работа", "Чудиш ли се, прати му линка и той сам ще реши."], false],
  [67, "moje li konsultaciata da e s ivailo", "klient-iska-ivailo", ["води консултант от екипа", "може да се включи на следващата"], false],
  [67, "може ли консултацията да е с Ивайло", "klient-iska-ivailo", ["води консултант от екипа", "може да се включи на следващата"], false],
  [68, "трябва ли да си пуска камерата", "sreshta-vlizane", ["Камерата не е задължителна"], false],
];

describe("решенията на Ивайло в темите за клиентите", () => {
  const redove = RESHENIYA.flatMap(([n, x, tema, frazi, ivailo]) => HORA.map(([koi, k]) => ({ n, x, tema, frazi, ivailo, koi, k })));
  it.each(redove)("$n · $koi · „$x“ → $tema", ({ x, tema, frazi, ivailo, k }) => {
    const r = pita(x, k);
    expect(r.tema).toBe(tema);
    const tekst = vsichko(r);
    for (const f of frazi) expect(tekst).toContain(f);
    expect(tekst).not.toMatch(/решава (?:лично )?Ивайло|решава той|условията не пише|питай Ивайло/i);
    expect(r.butoni.some((b) => b.deistvie?.vid === "ivailo" || (b.deistvie?.vid === "vrazka" && b.deistvie.adres === TARGOVCI_VIBER))).toBe(ivailo);
  });
  it("питан за камерата, започва с нея", () => {
    expect(vsichko(pita("Задължителна ли е камерата на консултацията?", VLYAZAL))).toMatch(/^Камерата не е задължителна/);
  });
  it("отказ без въпрос за пари не говори за процент", () => {
    expect(vsichko(pita("клиентът отказа", VLYAZAL))).not.toContain("процент");
  });
  it("отказ: бутон към отговора за платеното", () => {
    expect(pita("клиентът отказа", VLYAZAL).butoni.map((b) => b.kam)).toContain("dogovor-klient-otkaz");
  });
});
