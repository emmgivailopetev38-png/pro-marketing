/* Малка база за тестовете на прозореца: истинските текстове се менят и имат свои тестове. */
import type { Baza } from "@/lib/chatbot/gotovi/tipove";

export const BAZA: Baza = {
  pozdrav: { otgovor: "Здравей!\nПитай ме.", butoni: [{ tekst: "Колко струва?", kam: "ceni" }] },
  nerazbran: { otgovor: "Не разбрах.", butoni: [{ tekst: "Остави телефон", deistvie: { vid: "forma" } }] },
  nerazbranPak: { otgovor: "Пак не разбрах.", butoni: [] },
  ostavenKontakt: { otgovor: "Провери номера.", butoni: [] },
  namereniya: [
    {
      kluch: "ceni", etiket: "Колко струва?", tezhest: 2, priznaci: ["цена", "колко струва*"],
      otgovor: "Според обхвата.",
      butoni: [
        { tekst: "Запиши консултация", deistvie: { vid: "zapisvane" }, glaven: true },
        { tekst: "Остави телефон", deistvie: { vid: "forma" } },
        { tekst: "Виж примери", deistvie: { vid: "vrazka", adres: "/portfolio" } },
        { tekst: "Имам салон", kam: "salon" },
      ],
    },
    { kluch: "salon", etiket: "Салон", tezhest: 1, priznaci: ["салон*"], otgovor: "За салони.", butoni: [], bransh: "salon", deistvie: { vid: "zapisvane" } },
    {
      kluch: "polza", etiket: "Полза", tezhest: 2, priznaci: ["полза"], otgovor: "Връща ти време.",
      butoni: [{ tekst: "Сметни сам", deistvie: { vid: "vrazka", adres: "/#roi" } }],
    },
    {
      kluch: "chovek", etiket: "Човек", tezhest: 3, priznaci: ["искам човек"], otgovor: "Ще ти звъннем.",
      butoni: [{ tekst: "Оставям номер", deistvie: { vid: "forma" }, glaven: true }],
    },
    { kluch: "da", etiket: "Да", tezhest: 0, saglasie: true, priznaci: ["=да"], otgovor: "Добре.", butoni: [] },
    { kluch: "otkaz", etiket: "Не", tezhest: 3, bezForma: true, priznaci: ["=не"], otgovor: "Няма проблем.", butoni: [] },
  ],
};
