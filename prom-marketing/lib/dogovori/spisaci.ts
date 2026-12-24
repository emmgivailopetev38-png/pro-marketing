/** Колоните на таблиците, които се пълнят от данните. Броят им е договорен с podgotovka-rules (24.12.2026). */
import type { Kolona, SpisakKlyuch } from "./tipove";

export const KOLONI: Record<SpisakKlyuch, Kolona[]> = {
  obhvat: [
    { tekst: "№", dyal: 1 },
    { tekst: "Какво включва", dyal: 5 },
    { tekst: "Описание и количество", dyal: 9 },
  ],
  kriterii: [
    { tekst: "№", dyal: 1 },
    { tekst: "Проверка при приемането", dyal: 14 },
  ],
  vnoski: [
    { tekst: "№", dyal: 1 },
    { tekst: "Кога се плаща", dyal: 6 },
    { tekst: "Без ДДС", dyal: 3, dyasno: true },
    { tekst: "ДДС", dyal: 3, dyasno: true },
    { tekst: "Общо", dyal: 3, dyasno: true },
  ],
  vnoski_kraina: [
    { tekst: "№", dyal: 1 },
    { tekst: "Кога се плаща", dyal: 9 },
    { tekst: "Сума с ДДС", dyal: 4, dyasno: true },
  ],
  mesechni: [
    { tekst: "№", dyal: 1 },
    { tekst: "Месечна услуга", dyal: 9 },
    { tekst: "На месец без ДДС", dyal: 4, dyasno: true },
  ],
  programa: [
    { tekst: "№", dyal: 1 },
    { tekst: "Какво включва", dyal: 5 },
    { tekst: "Обем", dyal: 9 },
  ],
};
