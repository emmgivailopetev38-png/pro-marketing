/* Генералното демо /demo/firma: типовете на данните.
   Трите лица (счетоводство, магазин, адвокат) се различават само по данни.
   Компонентите в app/demo/firma са едни и същи за трите. */

export type Bransh = "schetovodstvo" | "magazin" | "advokat";

export type Firma = {
  slug: string;
  ime: string;
  bransh: Bransh;
  grad: string;
  /** Вътрешна бележка за търговеца (какво сме видели при подготовката). Не се показва на страницата. */
  nablyudenie: string;
  contactId: string | null;
};

/** Какво е направил човекът в демото. Числата в отчета зависят от него. */
export type Sastoyanie = { uauGotovo: boolean };

export type RedOtchet = { ikona: string; tekst: string };

export type Sabitie = {
  chas: string;
  ot: "klient" | "ai";
  tekst: string;
  /** Колко мс „пише“ преди това съобщение (по подразбиране 900). */
  pauza?: number;
};

export type Pole = { ime: string; stoinost: string; mono?: boolean };

export type Napomnyane = {
  id: string;
  etiket: string;
  komu: string;
  koga: string;
  tekst: string;
};

export type Chip = {
  vapros: string;
  /** Думи, по които и свободно написан въпрос стига до същия отговор. */
  klyuchovi: string[];
  otgovor: (s: Sastoyanie, dnes: Date) => string;
  predava?: boolean;
};

export type Rolya = { id: string; ime: string; vizhda: string[]; neVizhda: string[] };

export type Lice = {
  bransh: Bransh;
  tab: string;
  /** Как се казва фирмата в общия вид, когато няма лична. */
  vasheIme: string;
  /** Как я нарича AI асистентът пред краен клиент в общия вид („кантората“, „магазина“). */
  kraenIme: string;
  /** Редът под заглавието: какъв е браншът. */
  vid: string;
  akcent: string;
  kanalOtchet: string;
  uvodOtchet: string;
  otchet: (s: Sastoyanie, dnes: Date) => RedOtchet[];
  uau: {
    zaglavie: string;
    zaKogo: string;
    uvod: string;
    kanal: string;
    sabitiya: (firma: string, grad: string) => Sabitie[];
    rezultatZaglavie: string;
    rezultat: (dnes: Date, grad: string) => Pole[];
    status: string;
    belezhka: string;
  };
  napomnyaniya: {
    zaglavie: string;
    zaKogo: string;
    uvod: string;
    varianti: (firma: string, s: Sastoyanie, dnes: Date) => Napomnyane[];
    spisakZaglavie?: string;
    spisak?: (s: Sastoyanie) => string[];
    belezhka: string;
  };
  vaprosi: {
    zaKogo: string;
    uvod: string;
    chipove: Chip[];
    rezerven: string;
  };
  roli: { uvod: string; roli: Rolya[] };
  poluchavate: string[];
  doverie?: string;
  prizovS: string;
};
