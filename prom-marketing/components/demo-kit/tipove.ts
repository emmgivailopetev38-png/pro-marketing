/* Един тип за цялото лично демо. Новото демо попълва DemoDanni в своя danni.ts, всичко друго рисува комплектът.
   Празна или липсваща секция не се рисува. Без „use client“: ползва се и от page.tsx, и от тестовете. */

export type Obrashtenie = "ti" | "vie";

export type Targovec = {
  /** „Теодор“: за бутоните. */
  ime: string;
  /** „Теодор Стоев“: за реда с телефона. */
  celoIme: string;
  /** Както се показва: „0878 555 890“. */
  telefon: string;
  /** За tel: (E.164): „+359878555890“. */
  tel: string;
  /** viber://chat?number=… или null. */
  viber: string | null;
};

export type Ekran = {
  id: string;
  /** Името в менюто, 1–2 думи. */
  ime: string;
  /** „за кого е“: „търговците, вечерта“, „офисът“. */
  zaKogo: string;
  /** Едно заглавие над екрана. */
  zaglavie: string;
  /** Увод до 30 думи. */
  uvod: string;
  /** Часът в лентата, докато екранът е отворен („08:00“). Екранът с деня взима часа от useDen. */
  chas?: string;
};

export type Stapka = {
  id: string;
  /** id на екрана от ekrani[]. */
  ekran: string;
  /** Името на стъпката, влиза в бутона „Напред: …“. */
  ime: string;
  /** Подсказката, 15–18 думи: какво да натисне и какво ще види. */
  podskazka: string;
  /** id на елемент вътре в екрана: на телефона се докарва пред очите и светва веднъж. */
  cel?: string;
};

export type Pole = { id: string; ime: string; stoinost: number; min: number; max: number; stapka?: number; edinica?: string };

export type KalkulatorDanni = {
  /** Най-много 3 полета, попълнени с по-ниското от казаните числа. */
  poleta: [Pole] | [Pole, Pole] | [Pole, Pole, Pole];
  /** Часовете от полетата. Без нея: произведението на полетата, прочетено като минути. */
  chasove?: (v: Record<string, number>) => number;
  /** „Толкова време се връща при теб“. */
  predi: string;
  /** „на седмица“. */
  period: string;
  /** Как е сметнато, с едно изречение. */
  kak: string;
};

export type DemoDanni = {
  klient: { ime: string; firma: string; bransh: string };
  obrashtenie: Obrashtenie;
  targovec: Targovec;
  nachalo: {
    /** Редът над заглавието. Без него: „За <име> · <фирма> · <бранш>“. */
    nad?: string;
    h1: string;
    podred: string;
    /** Бутонът към уау-то: „▶ Пусни сутринта“. */
    buton: string;
    sledvashta: string;
  };
  chuhme: { glavno: string; oshte?: string }[];
  /** Рамката: името в лентата, денят в часовника и заглавието над нея. */
  rama: { ime: string; den: string; zaglavie: string; uvod: string };
  /** 3–5 екрана. Първият е уау-то, настройките са последни. */
  ekrani: Ekran[];
  /** Права пътека: 6–7 стъпки на телефон, до 10–12 на компютър (без нея: същата като на телефон). */
  vodach: { telefon: Stapka[]; kompyutar?: Stapka[] };
  nakratko: { koi: string; kakvo: string }[];
  dnesS: { sasIme?: string; redove: { dnes: string; sas: string }[] };
  kalkulator?: KalkulatorDanni;
  kakSeUchi: { z: string; t: string }[];
  dokazatelstva?: { koi: string; rezultat: string; izvor: string }[];
  posle: string[];
  vaprosi: { v: string; o: string }[];
  krai: { zaglavie: string; sledvashta: string };
  /** Готовият текст за „Препрати на съдружника“; линкът се добавя сам. */
  preprati: { tekst: string; url: string; /** Друг надпис на бутона, когато „съдружника“ не пасва. */ nadpis?: string };
  /** „Клиентите, имената и числата са примерни. В системата влизат твоите.“ */
  primerno: string;
  /** Свои заглавия на секциите, ако вградените не пасват. */
  zaglaviya?: Partial<Record<"chuhme" | "nakratko" | "dnesS" | "kalkulator" | "kakSeUchi" | "dokazatelstva" | "posle" | "vaprosi", string>>;
};

/** Едно събитие от „един ден“. Демото добавя свои полета (реплики, бройки) към този тип. */
export type Sabitie = {
  /** „07:31“ */
  chas: string;
  tekst: string;
  ikona?: string;
  /** Какво е: обикновено, предадено на човек, хваната грешка. */
  vid?: "ok" | "chovek" | "greshka";
  /** Колко ms стои на екрана (по подразбиране 1600). Целият ден се побира в 30 s. */
  ms?: number;
};
