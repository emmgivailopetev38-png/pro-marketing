/* Малък фалшив помощник за тестовете на прозореца: истинските теми се проверяват отделно. */
import { napraviPomoshtnik } from "@/lib/afiliat/pomoshtnik/dvigatel";
import { BEZ_LINK, type Buton, type Tema } from "@/lib/afiliat/pomoshtnik/tipove";

const IVAILO: Buton = { tekst: "Питай Ивайло", deistvie: { vid: "ivailo" } };
const tema = (kluch: string, etiket: string, priznaci: string[], otgovor: Tema["otgovor"]): Tema => ({ kluch, etiket, grupa: "start", tezhest: 2, priznaci, otgovor });

export const pomoshtnik = napraviPomoshtnik([
  tema("kak-raboti", "Как работи програмата", ["как работи"], () => ({
    blokove: [{ vid: "tekst", tekst: "Записваш клиент и ние му звъним." }],
    butoni: [
      { tekst: "Покажи съобщение", kam: "saobshtenia", glaven: true },
      { tekst: "Към цените", deistvie: { vid: "stranica", adres: "/afiliat/ceni" } },
      IVAILO,
    ],
  })),
  tema("saobshtenia", "Готови съобщения", ["готово съобщение", "готови съобщения"], (k) => ({
    blokove: [{ vid: "gotov", ime: "След разговор", tekst: `Здравей!\n${k.linkPrezentacia ?? BEZ_LINK}`, kanal: "chat", gotovZaPrashtane: !!k.linkPrezentacia }],
    butoni: [],
  })),
  tema("vzemi", "Линк към демо", ["линк демо"], () => ({ blokove: [{ vid: "vzemi-link", etiket: "Демо за сервиз", cel: "/demo/avtoservizi" }], butoni: [] })),
  tema("statusi", "Какво значат статусите", ["какво значат статусите"], () => ({ blokove: [{ vid: "chisla", redove: [{ etiket: "Клиенти", stoinost: "3" }] }], butoni: [] })),
  tema("chovek", "Искам да говоря с Ивайло", ["говоря с ивайло"], () => ({ blokove: [{ vid: "tekst", tekst: "Натисни „Питай Ивайло“." }], butoni: [IVAILO] })),
]);
