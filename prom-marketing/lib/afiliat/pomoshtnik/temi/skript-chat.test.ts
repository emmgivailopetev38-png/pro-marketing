// @vitest-environment node
import { describe, expect, it } from "vitest";
import { GOST, NACHALO, pomoshtnik, type Kontekst } from "../index";
import { PATYAT_SKRIPT } from "./skript-chat";

/* Ивайло, 30.12.2026: „да ги питат въпроси и да си чатят с тях, за да могат да ги сетват“.
   Тук: въпросите за скрипта за чат стигат до него и не крадат съседните теми. */

const VLYAZAL: Kontekst = { ...GOST, vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", linkPrezentacia: "https://promarketing.pw/r/primer", linkSreshta: "https://promarketing.pw/r/chas" };
const pitai = (tekst: string, k = VLYAZAL) => pomoshtnik.otgovori({ tekst }, NACHALO, k);
const adresi = (r: ReturnType<typeof pitai>) => r.butoni.flatMap((b) => (b.deistvie?.vid === "stranica" ? [b.deistvie.adres] : []));

const SKRIPT = [
  "скрипт за чат", "дай ми скрипта за чата", "къде е скриптът за чат", "какво да питам в чата", "какво да го питам в чата", "въпроси към клиента в чата",
  "как да го запиша по чат", "как да го запиша по чата", "как да запиша среща по чат", "как да го сетна", "как да сетвам срещи", "скрипт за сетър", "какво да го питам докато си пишем", "как да си чатя с клиента",
  "skript za chat", "skripta za chata", "kakvo da pitam v chata", "kakvo da go pitam v chata", "kak da go zapisha po chat", "kak da go zapi6a po chata", "vaprosi kam klienta v chata", "vuprosi za chat", "skript za setar",
];
const SASEDI: [string, string][] = [
  ["какво да го питам", "kakvo-da-pitam"],
  ["какво да питам собственика", "kakvo-da-pitam"],
  ["какви въпроси да задам", "kakvo-da-pitam"],
  ["въпроси към клиента", "kakvo-da-pitam"],
  ["kakvo da go pitam", "kakvo-da-pitam"],
  ["мога ли аз да му запиша час", "zapishi-sreshta"],
  ["запиши среща", "zapishi-sreshta"],
  ["предложи часове", "zapishi-sreshta"],
  ["свободни часове в чата", "zapishi-sreshta"],
  ["zapishi sreshta", "zapishi-sreshta"],
  ["линк за среща", "link-za-chas"],
  ["дай ми линк да си запише", "link-za-chas"],
  ["link za sreshta", "link-za-chas"],
  ["имате ли скрипт", "skript-obazhdane"],
  ["дай ми скрипт", "skript-obazhdane"],
  ["скрипт за обаждане", "skript-obazhdane"],
  ["какво да кажа по телефона", "skript-obazhdane"],
  ["skript za obajdane", "skript-obazhdane"],
  ["как да започна разговора", "kak-zapochvam"],
  ["как започвам разговор", "kak-zapochvam"],
];

describe("„Скрипт за чат“ се познава", () => {
  it.each(SKRIPT)("„%s“ → скрипта, с бутон към страницата", (x) => {
    const r = pitai(x);
    expect(r.tema).toBe("skript-chat");
    expect(adresi(r)).toContain(PATYAT_SKRIPT);
  });
  it.each(SASEDI)("„%s“ остава %s", (x, kluch) => expect(pitai(x).tema).toBe(kluch));
  it("„какво да го питам“ също води към скрипта", () => expect(adresi(pitai("какво да го питам"))).toContain(PATYAT_SKRIPT));
  it("гостът не получава бутон към страница с вход", () => {
    for (const x of ["скрипт за чат", "какво да го питам"]) expect(adresi(pitai(x, GOST)), x).not.toContain(PATYAT_SKRIPT);
  });
});
