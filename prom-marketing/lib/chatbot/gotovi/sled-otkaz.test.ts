/* „Спрете“, после възражение с номер: остава отказ. „Не ме интересува цената, звъннете 0888…“: остава лийд.
   Двете находки от втората крайна проверка на 27.12.2026. */
import { describe, expect, it } from "vitest";
import { reshiKazanoto } from "@/components/chatbot/chat-kazhi";
import { novRazgovor } from "@/components/chatbot/chat-pamet";
import { DOP_VAZRAZHENIYA } from "./baza-vazrazheniya";
import { chat, KLUCH_KONTAKT } from "./index";

const NOMER = "0888 123 456";
const sled = reshiKazanoto(novRazgovor(), "спрете да ми звъните").sledvasht;
const kazhi = (...t: string[]) => t.slice(1).reduce((k, x) => reshiKazanoto(k.sledvasht, x), reshiKazanoto(sled, t[0]));
const OTKAZ = { nomerSledOtkaz: true, spri: true, sledvasht: { otkazal: true, forma: null } };

/** Признакът, както би го написал човек: без знаците на базата. */
const VSICHKI = (DOP_VAZRAZHENIYA.vaprosi ?? []).flatMap((n) => n.priznaci.map((p) => [n.kluch, p.replace(/[=~!*]/g, "")] as const));

describe("възражение с номер след „спрете“", () => {
  it("всеки признак на възраженията остава отказ", () => {
    expect(VSICHKI.length).toBeGreaterThan(300);
    // „с какво сте по-добри“ и подобни сами по себе си печелят друга тема: там важи тя
    const nashi = VSICHKI.filter(([kluch, t]) => chat.otgovori({ tekst: t }).namerenie === kluch);
    expect(nashi.length).toBeGreaterThan(300);
    expect(nashi.filter(([, t]) => kazhi(`${t} ${NOMER}`).nomerSledOtkaz !== true).map(([, t]) => t)).toEqual([]);
  }, 60_000);

  it.each([
    "имам си човек", "имам си човек за това", "имаме си човек", "имам служител за това", "не вярвам на ai", "не вярвам че ще работи",
    "скъпо е", "много е скъпо", "skapo e", "клиентите не искат робот", "пробвах не стана", "работя на хартия", "chatgpt е безплатен",
  ])("„%s“, в едно и в две съобщения", (t) => {
    for (const k of [NOMER, "ivan@abv.bg"]) expect(kazhi(`${t} ${k}`), k).toMatchObject(OTKAZ);
    expect(kazhi(t).sledvasht.otkazal).toBe(true);
    expect(kazhi(t, NOMER)).toMatchObject(OTKAZ);
  });

  it.each(["не ща", "не ме интересува", "отказ"])("„%s“, а после номер: пак отказ", (t) => expect(kazhi(t, NOMER)).toMatchObject(OTKAZ));

  it.each(["скъпо е, но искам сайт", "скъпо е, звъннете", "имам въпрос, скъпо ми е", "има ли тестов период", "ще замени ли служителите ми", "колко струва"])(
    "иска или пита: „%s“ отваря формата",
    (t) => {
      expect(kazhi(`${t} ${NOMER}`).deistvie?.vid).toBe("forma");
      expect(kazhi(t, NOMER).deistvie?.vid).toBe("forma");
    },
  );
});

const POKANI = [
  "не ме интересува цената, звъннете", "цената не ме интересува, звъннете", "не ме интересуват подробностите, звъннете", "не ме интересува, че е скъпо, звъннете",
  "не ме интересува, просто звъннете", "отказвам се да чакам, звъннете", "отказвам се от писането, звъннете", "ne me interesuva cenata, zvunnete",
];
/** Без „звъннете“ или без запетая: след „спрете“ и живият сайт ги брои за отказ. */
const SAMO_PREDI = [
  "не ме интересува нищо друго, запишете ме", "не ме интересува кой, просто някой да звънне", "не ме интересува цената, чакам обаждане", "отказвам се да го правя сам, помогнете",
  "не ме интересува цената", "не ме интересува цената звъннете", "не ме интересува друго освен цена", "отказвам се да се мъча сам", "отказвам се от чакането",
];

describe("отказва нещо друго, но ни кани", () => {
  it.each([...POKANI, ...SAMO_PREDI])("„%s“ с номер отваря формата", (t) => {
    const r = chat.otgovori({ tekst: `${t} ${NOMER}` });
    expect(r).toMatchObject({ namerenie: KLUCH_KONTAKT, deistvie: { vid: "forma", telefon: "0888123456" } });
    expect(r.sKontakt).toBeUndefined();
  });
  it.each(POKANI)("и след „спрете“: „%s“", (t) => expect(kazhi(`${t} ${NOMER}`).deistvie?.vid).toBe("forma"));
  it.each(SAMO_PREDI)("след „спрете“ без ясна покана остава отказ: „%s“", (t) => expect(kazhi(`${t} ${NOMER}`)).toMatchObject(OTKAZ));
  it.each(["не ме интересува цената, звъннете", "не ме интересува нищо друго, запишете ме"])("поканата важи и за номера в следващото съобщение: „%s“", (t) =>
    expect(kazhi(t, NOMER).deistvie?.vid).toBe("forma"),
  );

  it.each([
    "не ме интересува", "не ща", "отказвам се", "не ме интересува офертата ви", "не ме интересува, не звънете", "не ме интересува не звънете", "не ме интересува, не чакам обаждане",
    "не ме интересува, няма да чакам обаждане", "не ме интересува, звънете на други", "отказвам се, запишете ме в черния списък", "отказвам се, запишете ме че не желая",
    "отказвам се, помогнете да спрат обажданията", "отказвам се, помогнете ми да се отпиша", "не ме интересува цената нито услугата", "отказвам се от обажданията",
  ])("„%s“ с номер си е отказ", (t) => {
    const r = chat.otgovori({ tekst: `${t} ${NOMER}` });
    expect(r.deistvie).toBeUndefined();
    expect(r).toMatchObject({ bezForma: true, sKontakt: expect.any(String) });
  });
});
