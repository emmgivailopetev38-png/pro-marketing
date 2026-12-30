// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PARVO_SAOBSHTENIE, PRAVILA_YASNO } from "@/lib/afiliat/biznesi";
import { OBUCHENIE_VAPROS, PARVO_NAI_DALAG } from "@/lib/afiliat/tekstove";
import { izvadiChernova, KLUCH_PROVERKA } from "./chernova";
import { GOST, KLUCH_DANNI, NACHALO, pomoshtnik, type Kontekst, type Sastoyanie } from "./index";
import { proveriTekst } from "./kopirait";

/* Ивайло, 30.12.2026: „обучи чата на асистентите да помага в това отношение копирайтинг“.
   Двете съобщения са на партньорка и хората ѝ отговаряха „консултация за какво?“. */
const STARO =
  "Здравейте! Имате възможност чрез AI автоматизации и обучения да спестявате време, да улесните комуникацията с клиентите и да развиете присъствието си в социалните мрежи. Работя с партньорска програма на Pro Marketing и мога да Ви свържа с екипа им за напълно безплатна консултация. Бихте ли искали да разберете как това може да помогне конкретно на Вашия бизнес? 😊";
const ISKA_TELEFON =
  "Чудесно! 😊 За да може нашият екип да Ви предостави повече информация и да организира безплатна консултация, бихте ли ми оставили телефонен номер, на който е удобно да се свържем с Вас?";
const YASNO = PARVO_SAOBSHTENIE.stroitelstvo;

const VLYAZAL: Kontekst = { ...GOST, vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", linkPrezentacia: "https://promarketing.pw/r/primer", linkSreshta: "https://promarketing.pw/r/chas" };
const vidove = (x: string) => proveriTekst(x).popravi.map((y) => y.vid);
const kakvo = (x: string, vid: string) => proveriTekst(x).popravi.find((y) => y.vid === vid)?.kakvo ?? "";
const pitai = (tekst: string, s: Sastoyanie = NACHALO, k: Kontekst = VLYAZAL) => pomoshtnik.otgovori({ tekst }, s, k);
const tekstNa = (r: ReturnType<typeof pitai>) => r.blokove.map((b) => ("tekst" in b ? b.tekst : "redove" in b ? b.redove.join("\n") : "")).join("\n");

describe("proveriTekst", () => {
  it("готовите първи съобщения са 24 и нямат забележки", () => {
    expect(Object.keys(PARVO_SAOBSHTENIE)).toHaveLength(24);
    for (const [id, x] of Object.entries(PARVO_SAOBSHTENIE)) expect(proveriTekst(x).popravi, id).toEqual([]);
  });
  it("старото съобщение: дълго и с неясни думи, които са назовани", () => {
    expect(vidove(STARO)).toEqual(expect.arrayContaining(["maglivo"]));
    expect(kakvo(STARO, "maglivo")).toContain("„възможност“");
    expect(kakvo(STARO, "maglivo")).toContain("„присъствието“");
  });
  it("второто: не искай телефона", () => expect(kakvo(ISKA_TELEFON, "telefon")).toContain("Не искай телефона"));

  it.each([
    ["izrecheniya", `${YASNO} Едно. Две. Три. Четири.`],
    ["dalgo", `${YASNO} ${"много думи ".repeat(40)}`],
    ["koi-ste", "Здравейте! Правим AI автоматизации за фирми. Да Ви пратя ли кратка презентация?"],
    ["za-kakvo", "Здравейте! Партньор съм на Pro Marketing. Да Ви пратя ли кратка презентация?"],
    ["bez-vapros", "Здравейте! Партньор съм на Pro Marketing, българска фирма за AI автоматизации."],
    ["vapros-ne-e-nakraya", "Здравейте! Партньор съм на Pro Marketing. Искате ли AI във фирмата? Очаквам отговор."],
    ["mnogo-vaprosi", "Здравейте! Партньор съм на Pro Marketing. Ползвате ли AI? Да Ви пратя ли презентация?"],
    ["link", `${YASNO} https://promarketing.pw/r/primer`],
    ["link", `Вижте promarketing.pw. ${YASNO}`],
    ["maglivo", "Здравейте! Pro Marketing дигитализира бизнеса с AI. Да Ви пратя ли презентация?"],
    ["maglivo", "Здравейте! Pro Marketing има иновативни AI решения. Да Ви пратя ли презентация?"],
    ["obeshtanie", "Здравейте! С Pro Marketing и AI печалбата расте. Да Ви пратя ли презентация?"],
    ["obeshtanie", "Здравейте! С Pro Marketing и AI ще имате 30% повече клиенти. Да Ви пратя ли презентация?"],
    ["obeshtanie", "Здравейте! AI пакетът на Pro Marketing е 500 евро. Да Ви пратя ли презентация?"],
    ["telefon", "Здравейте! Пиша от Pro Marketing за AI. Ще ми дадете ли Вашия номер?"],
    ["telefon", "Здравейте! Пиша от Pro Marketing за AI. На кой телефон да Ви звъннем?"],
    ["golyamo-vie", "Здравейте! Пиша от Pro Marketing за AI във вашата фирма. Да ви пратя ли презентация?"],
    ["tire", "Здравейте! Pro Marketing — AI автоматизации. Да Ви пратя ли презентация?"],
    ["emodzhi", "Здравейте! 😊 Пиша от Pro Marketing за AI. 🚀 Да Ви пратя ли презентация?"],
  ])("хваща %s", (vid, x) => expect(vidove(x)).toContain(vid));

  it("казва колко е дълго и докъде", () => {
    const x = `${YASNO} ${"дума ".repeat(80)}`.trim();
    expect(kakvo(x, "dalgo")).toContain(`${[...x].length} знака`);
    expect(kakvo(x, "dalgo")).toContain(`до ${PARVO_NAI_DALAG}`);
  });
  it("телефонът на фирмата, номер на къща и едно емоджи след въпроса не са грешка", () => {
    const x = "Здравейте! Телефонът сигурно звъни, докато сте на обект. Партньор съм на Pro Marketing. Техният AI вдига телефона и записва часа. Да Ви пратя ли кратка презентация? 😊";
    expect(vidove(x)).toEqual([]);
  });
  it("забележките са на „ти“, без тирета", () => {
    for (const x of [STARO, ISKA_TELEFON, `${YASNO} — ви 100 лв 😊😊 https://a.bg`]) for (const y of proveriTekst(x).popravi) expect(y.kakvo).not.toMatch(/[—–]|undefined/);
  });
});

describe("черновата стига до проверката", () => {
  const e = (r: ReturnType<typeof pitai>) => {
    expect(r.tema).toBe(KLUCH_PROVERKA);
    expect(tekstNa(r)).toContain("Поправи");
  };
  it.each([
    `провери ми съобщението: ${STARO}`,
    `Провери ми това:\n${STARO}`,
    `добро ли е това ${STARO}`,
    `Този текст разбираем ли е? ${STARO}`,
    `виж това съобщение „${STARO}“`,
    `ясен ли е текстът: ${ISKA_TELEFON}`,
    `proveri mi saobshtenieto: ${STARO}`,
    `dobre li e taka: ${STARO}`,
    `${STARO} Разбираем ли е този текст?`,
  ])("с молба в същото съобщение: %s", (x) => e(pitai(x)));
  it("гостът получава същата проверка", () => e(pitai(`провери ми съобщението: ${STARO}`, NACHALO, GOST)));

  it("след „постави го тук“ следващото съобщение е черновата, и поправеното след нея", () => {
    const parvo = pitai("провери ми съобщението");
    expect(parvo.tema).toBe(KLUCH_PROVERKA);
    expect(tekstNa(parvo)).toContain("Постави го тук");
    const vtoro = pitai(ISKA_TELEFON, parvo.sastoyanie);
    e(vtoro);
    const treto = pitai(YASNO, vtoro.sastoyanie);
    expect(treto.tema).toBe(KLUCH_PROVERKA);
    expect(tekstNa(treto)).toContain("Нямам забележки");
    expect(treto.blokove.some((b) => b.vid === "gotov")).toBe(false);
  });
  it("след нея въпросът си остава въпрос", () => {
    const { sastoyanie } = pitai("провери ми съобщението");
    for (const [x, kl] of [["какво да го питам", "kakvo-da-pitam"], ["запиши среща", "zapishi-sreshta"], ["каза, че е скъпо", "kp-skapo"]]) expect(pitai(x, sastoyanie).tema, x).toBe(kl);
    expect(pitai("Здравейте, искам да попитам кога ще получа парите си за клиента от миналия месец", sastoyanie).tema).not.toBe(KLUCH_PROVERKA);
  });
  it("дълго поставено съобщение без молба", () => {
    e(pitai(STARO));
    expect(pitai(YASNO).tema).toBe(KLUCH_PROVERKA);
  });
  it.each([
    "Здравейте, искам да попитам как работи програмата и дали мога да участвам, защото живея в малък град и нямам опит с AI?",
    "Здравейте! Имам познат с хотел в Русе, който се интересува от AI за телефона. Как да го запиша при вас и кога ще му звъннете?",
    "Здрасти, пратих на една фирма съобщение за AI, а те ми отговориха да не ги търся повече. Какво да правя сега?",
    "виж какво ми писа клиентът: Здравейте, имам платени версии на AI и не ми трябва друго",
    "провери ми линка",
  ])("въпрос към помощника не е чернова: %s", (x) => {
    expect(izvadiChernova(x, null)).toBeNull();
    expect(pitai(x).tema).not.toBe(KLUCH_PROVERKA);
  });
  it("телефон или имейл в черновата спира преди проверката", () => {
    expect(pitai(`провери ми съобщението: ${YASNO} 0888 123 456`).tema).toBe(KLUCH_DANNI);
    expect(pitai(`провери ми съобщението: ${YASNO} ivan@primer.bg`).tema).toBe(KLUCH_DANNI);
  });
  it("отрязаното от полето съобщение не се кори за края", () => {
    const r = pitai(`провери ми съобщението: Здравейте! Pro Marketing прави AI автоматизации. ${"Това е дълъг текст. ".repeat(40)}`);
    expect(tekstNa(r)).toContain("Скъси го");
    expect(tekstNa(r)).not.toContain("Завърши с един въпрос");
  });
});

describe("„Как да пиша ясно“", () => {
  const otg = (s: Partial<Sastoyanie> = {}) => pomoshtnik.temaPoKluch("kak-pisha-yasno")!.otgovor(VLYAZAL, { ...NACHALO, ...s }, "");
  const gotovi = (x: ReturnType<typeof otg>) => x.blokove.flatMap((b) => (b.vid === "gotov" ? [b.tekst] : []));
  it("дава правилата и пример за бранша от разговора", () => {
    expect(otg().blokove).toContainEqual({ vid: "spisak", redove: PRAVILA_YASNO });
    expect(gotovi(otg())).toEqual([PARVO_SAOBSHTENIE.schetovodstvo]);
    expect(gotovi(otg({ bransh: "hoteli" }))).toEqual([PARVO_SAOBSHTENIE.hoteli]);
    expect(gotovi(otg({ bransh: "nyama-takav" }))).toEqual([PARVO_SAOBSHTENIE.schetovodstvo]);
  });
  it("за човек без фирма примерът е за обучението", () => expect(gotovi(otg({ bezFirma: true }))).toEqual([OBUCHENIE_VAPROS[2].tekst]));
  it("има път към нея от съветите за писане", () => {
    for (const kl of ["kak-zapochvam", "vapros-ili-link", "sa-vapros", "sa-napomnyane", KLUCH_PROVERKA])
      expect(pomoshtnik.temaPoKluch(kl)!.otgovor(VLYAZAL, NACHALO, "").butoni.map((b) => b.kam), kl).toContain("kak-pisha-yasno");
  });
  it("темата за бранш носи същото първо съобщение", () => {
    for (const [id, x] of Object.entries(PARVO_SAOBSHTENIE)) expect(gotovi(pomoshtnik.temaPoKluch(`bransh-${id}`)!.otgovor(VLYAZAL, NACHALO, "")), id).toContain(x);
    expect(gotovi(pitai("Прати ми сега за строителство"))).toContain(PARVO_SAOBSHTENIE.stroitelstvo);
  });
});
