// @vitest-environment node
import { describe, expect, it } from "vitest";
import { TARGOVCI_VIBER } from "@/lib/site/targovci";
import { statusTekst, type StatusVid } from "@/lib/afiliat/rules";
import { GOST, KLUCH_NESIGUREN, NACHALO, pomoshtnik, type KlientKratko, type Kontekst, type Otgovor } from "../index";
import { KLIENTI } from "./klienti";

const VIDOVE: StatusVid[] = ["chaka", "govorihme", "sreshta", "mina_sreshta", "oferta", "zatvoren", "otkaz", "dublikat"];
const klient = (vid: string, i = 0): KlientKratko => ({ ime: `Клиент ${i}`, status: statusTekst(vid as StatusVid), vid, komisiona: vid === "zatvoren" ? 250 : null });
const BEZ_CHISLA: Kontekst = {
  vlyazal: true,
  ime: "Мария",
  imeCyalo: "Мария Примерова",
  grad: "Пловдив",
  linkPrezentacia: "https://promarketing.pw/r/primer",
  linkNachalo: "https://promarketing.pw/r/primer2",
  chisla: null,
};
const s = (posledni: KlientKratko[], klienti = posledni.length): Kontekst => ({
  ...BEZ_CHISLA,
  chisla: { klienti, vPregovori: 1, zatvoreni: 1, procent: 10, nachisleno: 250, izplateno: 0, zaIzplashtane: 250, posledni, linkove: 2, klikove: 5 },
});
const VLYAZAL = s(VIDOVE.map(klient), 12);
const NYAMA = s([]);

const POZNAVA: Record<string, string[]> = {
  "zapishi-klient": ["искам да го запиша", "къде се записва", "iskam da go zapisha", 
    "Как записвам клиент?", "искам да запиша човек", "kak da zapisha klient", "къде се въвежда клиента", "имам клиент", "намерих фирма какво правя", "ами говорих с един и иска да му се обадите", "zapisvam klient", "как да ви пратя контакта", "мога ли да ви пратя телефона тук",
    "трябва ли да съм му звъннал преди да го запиша", "имам двама клиента и не мога да им обясня всичко", "вече имам двама потенциални клиенти", "мога ли да запиша приятел", "искам да запиша клеинт",
  ],
  "kakvo-vpisvam": ["ами ако не му знам името на фирмата", "ami ako ne mu znam imeto na firmata", "telefona mu li trqbva", "трябва ли телефона му", 
    "Какво да напиша в бележката?", "какви полета са задължителни", "какво да впиша в записа", "ако не знам фирмата мога ли без нея", "ами кво да пиша в какво си говорихте", "датата на разговора коя да сложа", "трябва ли да отметна че човекът знае",
    "телефонът не изглежда верен какво да правя", "мога ли да запиша клиент без телефон", "kakvo da vpisha", "какво да впиша за клиента", "какво да поплня",
  ],
  "kogo-ne": ["кого не записвам", "kogo da ne zapisvam", "човекът не знае че го записвам", "мога ли да запиша непознат", "кого да записвам", "трябва ли да знае че ще му се обадите", "колко клиента мога да запиша", "кого да не запивсам", "мога ли да запиша фирми от интернет"],
  dublikat: ["как, аз го намерих", "значи няма да взема нищо", 
    "Пише че вече е при нас", "какво значи дубликат", "вече го записа пише", "някой друг ли го е взел", "veche e zapisan klientut", "Ивайло преглежда какво значи", "записах го а пише че вече е при нас губя ли го", "мога ли да го запиша пак", "dublikat", "кой ще реши дали е мой", "човекът вече ви познава брои ли се", "вече е запсан",
  ],
  statusi: ["а това отказ какво значи", "какво значи затворен", "какво значат статусите", "какво значи статусът", "kakvo znachat statusite", "какви статуси има", "какво значи мина среща", "какво означава в преговори", "какво значи статуст"],
  "moite-klienti": ["a posle moga li da vidq kakvo stava", "да видя докъде е", "как да следя какво става", 
    "Какво става с моя клиент?", "обадихте ли му се", "kakvo stava s klienta mi", "записа ли се клиентът", "до къде сте с него", "кога е срещата на клиента ми", "стана ли сделка", "той отказа ли се", "има ли оферта вече", "obadihte li mu se", "къде да гледам статуса", "статус", "моите клинети", "човекът записа ли се",
  ],
  "klient-ne-vdiga": ["а ако не вдигне", "ако не ви вдигне", "записах клиент преди седмица а статуса не мърда", "статусът не се сменя", "пише ще му се обадим от три дни", "никой не му се обади на моя клиент", "не вдига клиентът", "клиентът не отговаря", "ne vdiga klienta", "не са му звънели още", "казва че никой не му е звъннал", "клиента не втига"],
  belezhki: [
    "Как да добавя бележка към клиент?", "искам да кача снимка", "скрийншот от разговора къде го слагам", "научих още нещо за фирмата", "kak da kacha snimka", "kolko snimki moga", "пише над 8 MB", "мога ли да изтрия бележката", "сгреших в бележката как да я поправя", "вижда ли търговецът какво съм писал", "кажи на търговеца да звънне след 17 часа", "белешка",
  ],
  "popravka-klient": ["сгреших телефона на клиента", "как да изтрия клиент", "искам да редактирам клиент", "sgreshih nomera", "обърках телефона му", "как да поправя името на клиента", "сгрешх името на клиента"],
  "chiy-e-klientat": ["а брои ли се", "Кога клиентът се брои за мой?", "как доказвате че клиентът е мой", "moi li e klientut ako se zapishe bez link", "чий е клиентът", "как се знае че клиентът е мой", "няма ли да ми вземете клиента", "води ли се мой", "чии е клиента"],
  "kaza-che-e-ot-men": ["аз му пратих линка а той звънна сам", "каза че е от мен", "kaza che e ot men", "спомена името ми брои ли се", "обади ви се директно без линк", "сам ви е потърсил моят човек", "казал че е от мен по телефна"],
  "dvama-edin-klient": ["ами ако друг партньор го запише след мен", "ако клиентът отвори моя линк и после на друг кой взима", "двама сме препоръчали един и същ човек", "dvama partnyori edin klient", "двама партньори за един клиент", "и друг го е препоръчал", "двама препорачахме същия"],
  "preporachah-predi": ["препоръчах ви го преди месец", "не съм ви го записал, но ви го препоръчах", "preporachah go predi mesec", "забравих да го запиша", "казах ви за него преди време", "пратих ви го преди да имам профил", "препорачах ви го преди време"],
  "sebe-si": ["мога ли да запиша себе си през линка", "мога ли да запиша моята фирма", "firmata na brat mi", "фирма на роднина брои ли се", "жена ми има фирма, мога ли да я запиша", "аз мога ли да съм клиент", "фирма на родннина"],
  "klient-prez-linka": ["защо не виждам телефона на клиента дошъл през линка", "не виждам името на клиента", "защо пише само първото име", "ne vijdam telefona", "кой е този клиент", "клиент който не познавам", "не виждм телефона му"],
  "klient-otkaza": ["а може ли да пробвам пак с него", "moje li da probvam pak s nego", "клиентът отказа", "клиентът се отказа", "klientut otkaza", "каза ми не", "какво правиш ако клиентът откаже", "каза че не иска", "клиента отказва сега какво", "клиентат се откза"],
  "sreshta-promyana": ["премести срещата на клиента", "клиентът иска да смени часа", "klientut iska drug chas", "да отложите срещата му", "клиентът се отказа от срещата", "не може в този час", "искам да преместите срешата"],
  "spri-klient": ["не му се обаждайте", "спрете да звъните на клиента", "ne mu zvunete poveche", "клиентът не иска да му звъните", "да не го търсите повече", "не му пишете", "не му се обаждаите"],
  "na-sreshtata": ["а може ли и аз да съм", "moje li i az da sum", "мога ли да съм на срещата", "искам да се включа в срещата с клиента", "moga li da prisastvam na sreshtata", "ще ми пратите ли запис от срещата", "трябва ли да ходя на срещи", "може ли да съм на сещата"],
  "klient-kaza-da": ["човекът каза да", "клиентът каза да и сега какво", "съгласи се, какво правя сега", "иска да започваме, какво следва", "навит е, а сега", "казах му и той е съгласен", "klientut kaza da i sega kakvo", "клиента се сагласи"],
  "klient-iska-ivailo": ["той пита дали може Ивайло лично", "може ли Ивайло лично", "клиентът пита дали може ивайло", "клиентът иска да говори лично с Ивайло", "може ли Ивайло да му звънне лично", "иска да говори с шефа ви", "Ивайло ли ще е на срещата", "иска да се чуе със собственика ви", "iska da govori s ivailo", "клиентът иска да говри с Ивайло"],
  "klient-neyavil-se": ["а ако не дойде", "ако не се яви", "клиентът не дойде на срещата", "забрави за срещата", "не се яви на консултацията", "изпусна си часа", "не влезе в срещата", "ne doide na sreshtata", "клиента не доиде на срещта"],
  "sled-oferta": ["има оферта, но не отговаря", "взе офертата и мълчи", "мисли по офертата, какво да правя", "офертата му се видя скъпа след срещата", "срещата мина и няма новини", "ima oferta no ne otgovarya", "взе офертта и мълчи"],
  "klient-varna-se": ["клиентът отказа, а сега пак иска", "върна се след отказ", "пише „Отказа се“, но той още иска", "размисли, какво да правя", "защо пише отказа се", "otkaza se no sega pak iska", "откза се, а сега пак иска"],
  "klient-nedovolen": ["клиентът се оплаква от вас", "клиентът е недоволен от работата", "скара ми се заради вас", "каза, че системата не работи", "какво да му кажа, като е ядосан на фирмата", "klientut se oplakva", "клиентът е недоволн"],
  "preporaka-ot-klienta": ["моят клиент препоръча приятел, чий е", "доволен клиент ще ми даде още хора", "клиентът има два бизнеса", "собственикът има и втора фирма", "познатият на клиента се обади сам", "klientut ima dve firmi", "клиентът препоръча приятл"],
  "sreshta-vlizane": ["как влиза в срещата", "къде му идва линкът за видеото", "трябва ли камера", "записа се, а не получи нищо", "kak vliza v sreshtata", "не му дойде покана", "срещата в zoom ли е", "не получи имейла", "не му доиде покана"],
  "zapishi-sreshta": [
    "как записвам среща на клиент", "мога ли аз да му запазя час", "искам да го запиша за консултация", "как да запиша час на клиента", "да записвам ли срещи", "може ли да записвам срещи", "как да насроча среща на моя клиент", "къде е бутонът запиши среща", "как да предложа часове в чата", "къде е предложи часове", "predloji chasove", "как да поискам среща за клиента си", "аз ли да му избера час",
    "kak zapisvam sreshta na klient", "moga li az da mu zapazq chas", "iskam da go zapisha za konsultaciq",
  ],
  "sreshta-chasove": ["в колко часа са срещите, има ли вечерни часове", "няма свободни часове които да му стават", "календарът не му показва свободен час", "не му излиза удобен час", "nqma svobodni chasove", "има ли часове в събота", "няма свбодни часове"],
  "zapisal-si-chas": ["ама той вече си е записал час", "той си избра час", "вече се записа за среща", "toi veche si zapisa chas", "сам си записа час", "записа се за консултация", "вече си е записл час"],
  "sled-prodazhba": ["след покупката клиентът каза че агентът не работи", "клиентът ми звъни на мен за поддръжка", "иска промяна в системата след като е готова", "плати и никой не му се обажда", "klientut mi zvuni za poddrujka", "системата на клиента не работи", "купи, а не раоти", "аз ли го поддържам после"],
  "vizhdam-oferta": ["мога ли да видя офертата която му пратихте", "за каква сума е офертата", "какво му предложихте", "за каква сума е подписал", "moga li da vidq ofertata mu", "каква цена му казахте", "къде да видя офретата му"],
  "moi-klienti-ot-rabotata": ["счетоводител съм, имам 80 клиента, как да им кажа", "мога ли да запиша наведнъж 50 клиента от списък", "имам си 6 клиента от предишната работа", "да ви пратя базата си", "imam si klienti ot rabotata", "имам свои клиенти от старата ми работа", "мога ли да кача ексел", "клиенти от предишнта ми работа"],
  "prehvarlyane-klient": ["мога ли да прехвърля клиентите си на друг", "колегата ми се отказа, мога ли да поема клиентите му", "мога ли да дам клиента си на друг партньор", "да го прехвърля на жена ми", "moga li da prehvurlq klient", "прехвърляне на клиент", "да прехвръля клиент на колега"],
  "ot-koi-nomer": ["от какъв номер ще му звъните", "той не вдига непознати", "да си запише ли номера", "от кой номер ще му се обадите", "ot kakuv nomer shte mu zvunnete", "не вдига на непознати номера", "от какъв номр звъните"],
};

const NE_E: [string, string][] = [
  ["нямам клиенти", "moi-klienti-ot-rabotata"],
  ["имам един клиент", "moi-klienti-ot-rabotata"],
  ["имам 3 клиента в профила", "moi-klienti-ot-rabotata"],
  ["има оферта, но мълчи", "vizhdam-oferta"],
  ["има ли оферта вече", "vizhdam-oferta"],
  ["кой поддържа системата", "sled-prodazhba"],
  ["отвори моя линк и после на друг партньор", "prehvarlyane-klient"],
  ["иска да му пратите оферта", "vizhdam-oferta"],
  ["имам клиент на среща утре", "zapishi-klient"],
  ["и колко ще взема ако се съгласи", "kogo-ne"],
  ["клиентът записа ли се", "zapisal-si-chas"],
  ["записа се от компютъра", "zapisal-si-chas"],
  ["агентът може ли да записва часове", "sreshta-chasove"],
  ["клиентът иска друг час", "sreshta-chasove"],
  ["мога ли да вляза в срещата", "sreshta-vlizane"],
  ["клиентът записа ли се", "zapishi-klient"],
  ["как да запиша час на клиента", "zapishi-klient"],
  // „Запази му час“ не краде съседите си
  ["запиши клиент", "zapishi-sreshta"],
  ["как да запиша клиент", "zapishi-sreshta"],
  ["къде са моите клиенти", "zapishi-sreshta"],
  ["moite klienti", "zapishi-sreshta"],
  ["прати ми линка", "zapishi-sreshta"],
  ["дай ми линк за среща", "zapishi-sreshta"],
  ["иска да премести срещата", "zapishi-sreshta"],
  ["вече си е записал час", "zapishi-sreshta"],
  ["искам среща с Ивайло", "zapishi-sreshta"],
  ["кога е срещата на клиента ми", "zapishi-sreshta"],
  ["имате ли клиенти", "zapishi-klient"],
  ["как да пратя съобщение на клиента", "zapishi-klient"],
  ["как да се запиша в програмата", "zapishi-klient"],
  ["нямам клиенти", "zapishi-klient"],
  ["линк за среща", "moite-klienti"],
  ["кога ще му звъннете", "moite-klienti"],
  ["отказах се", "klient-otkaza"],
  ["той отказа ли се", "klient-otkaza"],
  ["клиентът каза ще помисля", "klient-otkaza"],
  ["клиентът вече има програма", "dublikat"],
  ["колко време клиентът е мой", "chiy-e-klientat"],
  ["как да сваля снимката от клиента", "belezhki"],
  ["видео отзив", "belezhki"],
  ["искам среща с Ивайло", "na-sreshtata"],
  ["обадете ми се", "zapishi-klient"],
  ["като намеря клиент и го пратя какво се случва", "zapishi-klient"],
  ["как започвам разговор", "zapishi-klient"],
  ["обадете се на клиента", "spri-klient"],
  ["смени ми името в профила", "popravka-klient"],
  ["клиентът пропуска обаждания", "klient-ne-vdiga"],
  ["клиентът пита кога ще му се обадите", "zapishi-klient"],
  ["не му се обаждайте", "zapishi-klient"],
  ["не ми звънете", "spri-klient"],
  ["клиентът не иска AI", "spri-klient"],
  ["каква фирма ми трябва за договор", "sebe-si"],
  ["клиентът каза да се обадите", "klient-kaza-da"],
  ["клиентът каза да му звъннете", "klient-kaza-da"],
  ["искам среща с Ивайло", "klient-iska-ivailo"],
  ["искам да говоря с Ивайло", "klient-iska-ivailo"],
  ["изпусна срещата, може ли нова", "klient-neyavil-se"],
  ["клиентът се ядоса", "klient-nedovolen"],
  ["смени си мнението и вече не иска", "klient-varna-se"],
  ["мога ли да доведа клиент от чужбина", "preporaka-ot-klienta"],
  ["клиентът иска оферта", "sled-oferta"],
  ["клиентът прие офертата", "sled-oferta"],
  ["има ли оферта вече", "sled-oferta"],
  ["размисли и не иска", "klient-varna-se"],
  ["клиентът отказа", "klient-varna-se"],
  ["недоволен съм", "klient-nedovolen"],
  ["системата на сайта не работи", "klient-nedovolen"],
  ["как да препоръчам клиент", "preporaka-ot-klienta"],
  ["видео от доволен клиент", "preporaka-ot-klienta"],
];

const tema = (tekst: string, k = GOST) => pomoshtnik.otgovori({ tekst }, NACHALO, k);
const otg = (kluch: string, k: Kontekst, vapros = "") => KLIENTI.find((x) => x.kluch === kluch)!.otgovor(k, NACHALO, vapros);
const tekstNa = (o: Otgovor) => o.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

describe("темите за клиентите се познават", () => {
  const redove = Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const));
  it.each(redove)("„%s“ → %s", (x, kluch) => {
    expect(tema(x).tema).toBe(kluch);
    expect(tema(x, VLYAZAL).tema).toBe(kluch);
  });
  it.each(KLIENTI.map((x) => [x.etiket, x.kluch]))("етикетът „%s“ води до %s", (x, kluch) => expect(tema(x).tema).toBe(kluch));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of KLIENTI) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
  it.each(NE_E)("„%s“ не е %s", (x, kluch) => {
    const r = tema(x);
    expect(r.tema).not.toBe(kluch);
    if (r.tema === KLUCH_NESIGUREN) expect(r.butoni[0]?.kam).not.toBe(kluch);
  });
});

describe("отговорите за клиентите", () => {
  const vsichki = KLIENTI.flatMap((x) =>
    [GOST, BEZ_CHISLA, NYAMA, VLYAZAL].flatMap((k) => [x.otgovor, x.otgovorPak].flatMap((f) => (f ? [{ x, k, o: f(k, NACHALO, "") }] : []))),
  );
  it("блокове, бутони и етикети са в границите", () => {
    for (const { x, o } of vsichki) {
      expect(o.blokove.some((b) => b.vid === "tekst"), x.kluch).toBe(true);
      expect(o.butoni.length, x.kluch).toBeGreaterThanOrEqual(2);
      expect(o.butoni.length, x.kluch).toBeLessThanOrEqual(6);
      expect(o.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
      expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
      for (const b of o.butoni) {
        expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
        expect(!!b.kam !== !!b.deistvie, b.tekst).toBe(true);
      }
    }
  });
  it("кратко и без забраненото (редовете по статуси са списък и се броят отделно)", () => {
    for (const { x, o } of vsichki) {
      if (!["statusi", "moite-klienti"].includes(x.kluch)) expect(tekstNa(o).split(/\s+/).length, x.kluch).toBeLessThanOrEqual(90);
      expect(tekstNa(o), x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|да се чуем ли|undefined|null|NaN/i);
    }
  });
  it("всеки статус има обяснение, с надписа от профила", () => {
    for (const vid of VIDOVE) expect(tekstNa(otg("statusi", GOST))).toContain(statusTekst(vid));
  });
  it("„Моите клиенти“ казва за всеки клиент какво следва", () => {
    const tekst = tekstNa(otg("moite-klienti", VLYAZAL));
    VIDOVE.forEach((_, i) => expect(tekst).toContain(`Клиент ${i}: `));
    expect(tekst).toContain("Имаш 12 клиенти");
    expect(tekst).toContain("Всички са в „Моите клиенти“");
    for (const vid of VIDOVE.filter((v) => v !== "zatvoren")) expect(tekstNa(otg("moite-klienti", s([klient(vid)]))), vid).toMatch(/\. [А-Я].+\.\nСтатусът/);
    expect(tekstNa(otg("moite-klienti", s([klient("nov-status")])))).toContain("Клиент 0: ");
    expect(otg("moite-klienti", s([klient("sreshta")])).butoni.map((b) => b.kam)).toContain("videa-otzivi");
    expect(otg("moite-klienti", s([klient("oferta")])).butoni.map((b) => b.kam)).toContain("belezhki");
    expect(otg("moite-klienti", s([klient("oferta")])).butoni.map((b) => b.kam)).not.toContain("sa-napomnyane");
    expect(otg("moite-klienti", s([klient("govorihme")])).butoni.map((b) => b.kam)).toContain("sa-napomnyane");
  });
  it("сделка след срока на закрилата не се обещава като „сумата се уточнява“", () => {
    const kasna = tekstNa(otg("moite-klienti", s([{ ...klient("zatvoren"), komisiona: null, sledZakrila: true }])));
    expect(kasna).toContain("Затворен след 90-те дни. Ивайло ще прегледа комисионната.");
    expect(kasna).not.toContain("уточнява");
    expect(tekstNa(otg("moite-klienti", s([{ ...klient("zatvoren"), komisiona: null }])))).toContain("Сумата се уточнява");
  });
  it("бързите случаи имат Viber за влезлия, а гостът го има в „Питай Ивайло“", () => {
    const viber = (kluch: string, k: Kontekst) => otg(kluch, k).butoni.some((b) => b.deistvie?.vid === "vrazka" && b.deistvie.adres === TARGOVCI_VIBER);
    for (const kluch of ["sreshta-promyana", "spri-klient", "klient-nedovolen"]) {
      expect(viber(kluch, VLYAZAL), kluch).toBe(true);
      expect(viber(kluch, GOST), kluch).toBe(false);
    }
  });
  it("един чакащ клиент е в единствено число", () => {
    expect(tekstNa(otg("klient-ne-vdiga", s([klient("chaka")])))).toContain("Още чака разговор");
    expect(tekstNa(otg("klient-ne-vdiga", s([klient("chaka"), klient("chaka", 1)])))).toContain("Още чакат разговор");
  });
  it("без клиенти води към записването", () => {
    expect(otg("moite-klienti", NYAMA).butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/zapishi" });
  });
  it("бутон към Ивайло (въпрос или Viber) стои само където решението от 27.12.2026 праща при него", () => {
    const ima = (kluch: string) => otg(kluch, VLYAZAL).butoni.some((b) => b.deistvie?.vid === "ivailo" || (b.deistvie?.vid === "vrazka" && b.deistvie.adres === TARGOVCI_VIBER));
    for (const kluch of ["kaza-che-e-ot-men", "dvama-edin-klient", "klient-ne-vdiga", "dublikat", "klient-varna-se", "klient-nedovolen", "sled-prodazhba", "prehvarlyane-klient", "sreshta-vlizane"]) expect(ima(kluch), kluch).toBe(true);
    for (const kluch of ["preporachah-predi", "sebe-si", "na-sreshtata", "klient-iska-ivailo", "preporaka-ot-klienta", "vizhdam-oferta", "moi-klienti-ot-rabotata", "ot-koi-nomer", "sreshta-chasove"]) expect(ima(kluch), kluch).toBe(false);
  });
  it("върналият се клиент: гостът влиза в профила си, не си прави нов", () => {
    expect(otg("klient-varna-se", GOST).butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/vhod" });
    expect(tekstNa(otg("klient-varna-se", GOST))).not.toContain("вече е в профила ти");
  });
  it("неявил се: влезлият първо проверява за нов час", () => {
    expect(tekstNa(otg("klient-neyavil-se", VLYAZAL))).toContain("вече има нов час");
    expect(tekstNa(otg("klient-neyavil-se", GOST))).not.toContain("Моите клиенти");
  });
  it("„Има оферта“ води към готовия текст", () => {
    expect(otg("moite-klienti", s([klient("oferta")])).butoni.map((b) => b.kam)).toContain("sled-oferta");
    expect(tekstNa(otg("moite-klienti", s([klient("oferta")])))).not.toContain("Мисли по офертата");
  });
  it("питан за едно поле или един статус, отговаря първо за него", () => {
    for (const x of ["не знам името на фирмата", "ne znam imeto na firmata"]) expect(tekstNa(otg("kakvo-vpisvam", VLYAZAL, x)), x).toMatch(/^Фирмата не е задължителна/);
    for (const x of ["телефона му ли трябва", "telefona mu li trqbva", "без телефон може ли"]) expect(tekstNa(otg("kakvo-vpisvam", VLYAZAL, x)), x).toMatch(/^Телефонът е задължителен/);
    expect(tekstNa(otg("kakvo-vpisvam", VLYAZAL, "какво да впиша"))).toMatch(/^Задължителни са името/);
    for (const [x, vid] of [["какво значи отказ", "otkaz"], ["какво значи мина среща", "mina_sreshta"], ["какво означава в преговори", "oferta"], ["какво значи записана среща", "sreshta"], ["какво значи ще му се обадим", "chaka"]] as const) {
      const tekst = tekstNa(otg("statusi", VLYAZAL, x));
      expect(tekst, x).toContain(`„${statusTekst(vid)}“:`);
      expect(tekst.split("\n").length, x).toBe(2);
    }
  });
  it("вторият отговор за отказ и „Вече е при нас“ не обещава нищо", () => {
    const pak = (kluch: string) => tekstNa(KLIENTI.find((x) => x.kluch === kluch)!.otgovorPak!(VLYAZAL, NACHALO, ""));
    expect(pak("klient-otkaza")).toContain("След ясно „не“ не го търсиш");
    expect(pak("dublikat")).toContain("Още не е решено");
  });
  it("„каза да“: главният бутон е записът, линкът с презентацията е след него", () => {
    expect(otg("klient-kaza-da", VLYAZAL, "каза да, искам да го запиша").butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/zapishi" });
    expect(otg("klient-kaza-da", VLYAZAL).butoni.map((b) => b.kam ?? b.tekst).slice(0, 2)).toEqual(["Запиши клиент", "link-za-chas"]);
  });
  // Решение от 30.12.2026 (Ивайло): часовете ги показва календарът, а партньорът може и сам да запази час
  it("удобният час: клиентът си го избира от календара, казва го и на латиница", () => {
    for (const x of ["клиентът иска да си избере час", "иска конкретен час", "iska konkreten chas", "има ли часове в събота"]) {
      const r = pomoshtnik.otgovori({ tekst: x }, NACHALO, VLYAZAL);
      expect(r.tema, x).toBe("sreshta-chasove");
      expect(tekstNa(r), x).toContain("Свободните часове ги показва календарът в презентацията. Те са в работни дни и човекът сам си избира ден и час през линка ти.");
      expect(tekstNa(r), x).toContain("„📅 Запиши среща“");
      expect(tekstNa(r), x).not.toMatch(/не записваш|между 12 и 18/);
    }
  });
  it("партньорът запазва час сам: стъпките и бутон към „Моите клиенти“", () => {
    for (const x of ["мога ли аз да запиша срещата", "moga li az da mu zapazq chas", "как да запиша час на клиента"]) {
      const r = pomoshtnik.otgovori({ tekst: x }, NACHALO, VLYAZAL);
      expect(r.tema, x).toBe("zapishi-sreshta");
      expect(tekstNa(r), x).toContain("щом човекът знае за срещата и часът му е удобен");
      for (const s of ["„📅 Запази му час сега“", "„💬 Предложи часове“", "„📅 Запиши среща“ в менюто", "„📅 Запиши среща“", "онлайн, 60 минути", "си избира часа сам"]) expect(tekstNa(r), x).toContain(s);
      expect(r.butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/klienti" });
    }
    expect(otg("zapishi-sreshta", VLYAZAL).butoni.map((b) => b.deistvie)).toContainEqual({ vid: "stranica", adres: "/afiliat/sreshta" });
    expect(otg("zapishi-sreshta", GOST).butoni.find((b) => b.glaven)?.deistvie).toEqual({ vid: "stranica", adres: "/afiliat/registracia" });
  });
});
