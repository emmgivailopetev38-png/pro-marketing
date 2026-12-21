/* Демо за Димитър: данните за седмицата на агента за съдържанието.
   Всичко е примерно. Нищо от концепцията на платформата му (NDA): без име, без дати, без списъци.
   Всички текстове на всички езици са в ЕДИН масив (EZICI), за да се проверяват заедно. */

export type Faza = "b2b" | "b2c";
export type Ezik = "bg" | "ro" | "el" | "it" | "es" | "de";
export type Scena = "more" | "planina" | "grad" | "vila" | "kashta";
export type Tip = "post" | "video";

/** Заглавие (до ~8 думи) и един ред текст. */
export interface Tekst {
  z: string;
  r: string;
}

export interface EzikDanni {
  id: Ezik;
  kod: string;
  ime: string;
  /** Бутонът в поста и в клипа */
  cta: Record<Faza, string>;
  /** Надписът „AI видео“ вътре в клипа, на езика на клипа */
  aiVideo: string;
  /** Петте неща от седмицата, в реда на NESHTA */
  neshta: Record<Faza, [Tekst, Tekst, Tekst, Tekst, Tekst]>;
}

export const EZICI: readonly EzikDanni[] = [
  {
    id: "bg",
    kod: "БГ",
    ime: "български",
    cta: { b2b: "Регистрирай обекта си", b2c: "Резервирай" },
    aiVideo: "🤖 AI видео",
    neshta: {
      b2b: [
        { z: "Пътниците търсят къща за гости до морето", r: "Покажи им твоята. Регистрацията отнема няколко минути." },
        { z: "Така гостите намират хотела ти в планината", r: "За 15 секунди: как добавяш обекта си." },
        { z: "Добави апартамента си в Стария град на картата", r: "Гостите избират по град. Нека видят и твоя." },
        { z: "Сезонът за вили с камина започва сега", r: "Регистрирай я днес и бъди на картата, когато търсят." },
        { z: "Малките обекти също имат място тук", r: "И къща за гости с 3 стаи се добавя като големите хотели." },
      ],
      b2c: [
        { z: "Къща за гости на 5 минути от плажа", r: "Созопол, със закуска в двора." },
        { z: "Уикенд в Банско с изглед към Пирин", r: "Хотели до пистите, по дата и бюджет." },
        { z: "Нощувка в Стария град на Пловдив", r: "Апартаменти по калдъръма, до Античния театър." },
        { z: "Вила с камина за цялата компания", r: "Боровец, за до 8 души." },
        { z: "Събуди се с изглед към Царевец", r: "Къщи за гости във Велико Търново." },
      ],
    },
  },
  {
    id: "ro",
    kod: "RO",
    ime: "румънски",
    cta: { b2b: "Înregistrează-ți proprietatea", b2c: "Rezervă" },
    aiVideo: "🤖 Video AI",
    neshta: {
      b2b: [
        { z: "Călătorii caută pensiuni lângă mare", r: "Arată-le-o pe a ta. Înregistrarea durează câteva minute." },
        { z: "Așa îți găsesc oaspeții hotelul de la munte", r: "În 15 secunde: cum îți adaugi proprietatea." },
        { z: "Adaugă-ți pe hartă apartamentul din centrul vechi", r: "Oaspeții aleg după oraș. Lasă-i să-l vadă și pe al tău." },
        { z: "Sezonul vilelor cu șemineu începe acum", r: "Înregistreaz-o azi și fii pe hartă când caută oaspeții." },
        { z: "Și proprietățile mici au loc aici", r: "Și o pensiune cu 3 camere se adaugă la fel ca marile hoteluri." },
      ],
      b2c: [
        { z: "Pensiune la 5 minute de plajă", r: "Sozopol, cu micul dejun în curte." },
        { z: "Weekend în Bansko cu vedere spre Pirin", r: "Hoteluri lângă pârtie, după dată și buget." },
        { z: "Cazare în centrul vechi din Plovdiv", r: "Apartamente pe străzi pietruite, lângă Teatrul Antic." },
        { z: "Vilă cu șemineu pentru tot grupul", r: "Borovets, pentru până la 8 persoane." },
        { z: "Trezește-te cu vedere spre cetatea Țareveț", r: "Pensiuni în Veliko Tărnovo." },
      ],
    },
  },
  {
    id: "el",
    kod: "EL",
    ime: "гръцки",
    cta: { b2b: "Καταχώρισε το κατάλυμά σου", b2c: "Κάνε κράτηση" },
    aiVideo: "🤖 Βίντεο AI",
    neshta: {
      b2b: [
        { z: "Οι ταξιδιώτες ψάχνουν ξενώνα δίπλα στη θάλασσα", r: "Δείξε τους τον δικό σου. Η εγγραφή παίρνει λίγα λεπτά." },
        { z: "Έτσι βρίσκουν οι επισκέπτες το ξενοδοχείο σου στο βουνό", r: "Σε 15 δευτερόλεπτα: πώς προσθέτεις το κατάλυμά σου." },
        { z: "Πρόσθεσε στον χάρτη το διαμέρισμά σου στην παλιά πόλη", r: "Οι επισκέπτες διαλέγουν ανά πόλη. Ας δουν και το δικό σου." },
        { z: "Η σεζόν για βίλες με τζάκι ξεκινά τώρα", r: "Καταχώρισέ τη σήμερα, για να είσαι στον χάρτη όταν ψάχνουν." },
        { z: "Και τα μικρά καταλύματα έχουν θέση εδώ", r: "Και ένας ξενώνας με 3 δωμάτια προστίθεται όπως τα μεγάλα ξενοδοχεία." },
      ],
      b2c: [
        { z: "Ξενώνας 5 λεπτά από την παραλία", r: "Σωζόπολη, με πρωινό στην αυλή." },
        { z: "Σαββατοκύριακο στο Μπάνσκο με θέα στο Πιρίν", r: "Ξενοδοχεία κοντά στις πίστες, ανά ημερομηνία και προϋπολογισμό." },
        { z: "Διαμονή στην παλιά πόλη της Φιλιππούπολης", r: "Διαμερίσματα στα λιθόστρωτα, δίπλα στο Αρχαίο Θέατρο." },
        { z: "Βίλα με τζάκι για όλη την παρέα", r: "Μπόροβετς, για έως 8 άτομα." },
        { z: "Ξύπνα με θέα στο Τσάρεβετς", r: "Ξενώνες στο Βελίκο Τάρνοβο." },
      ],
    },
  },
  {
    id: "it",
    kod: "IT",
    ime: "италиански",
    cta: { b2b: "Registra la tua struttura", b2c: "Prenota" },
    aiVideo: "🤖 Video AI",
    neshta: {
      b2b: [
        { z: "I viaggiatori cercano una pensione al mare", r: "Mostragli la tua. La registrazione richiede pochi minuti." },
        { z: "Così gli ospiti trovano il tuo hotel in montagna", r: "In 15 secondi: come aggiungi la tua struttura." },
        { z: "Aggiungi sulla mappa il tuo appartamento nel centro storico", r: "Gli ospiti scelgono per città. Fai vedere anche il tuo." },
        { z: "La stagione delle ville con camino inizia ora", r: "Registrala oggi e fatti trovare sulla mappa." },
        { z: "Qui c'è posto anche per le piccole strutture", r: "Anche una pensione con 3 camere si aggiunge come i grandi hotel." },
      ],
      b2c: [
        { z: "Pensione a 5 minuti dalla spiaggia", r: "Sozopol, con colazione in cortile." },
        { z: "Weekend a Bansko con vista sul Pirin", r: "Hotel vicino alle piste, per data e budget." },
        { z: "Dormire nella città vecchia di Plovdiv", r: "Appartamenti tra le vie acciottolate, vicino al Teatro Antico." },
        { z: "Villa con camino per tutto il gruppo", r: "Borovets, fino a 8 persone." },
        { z: "Svegliati con vista su Tsarevets", r: "Pensioni a Veliko Tarnovo." },
      ],
    },
  },
  {
    id: "es",
    kod: "ES",
    ime: "испански",
    cta: { b2b: "Registra tu alojamiento", b2c: "Reserva" },
    aiVideo: "🤖 Vídeo IA",
    neshta: {
      b2b: [
        { z: "Los viajeros buscan casas de huéspedes junto al mar", r: "Muéstrales la tuya. El registro lleva pocos minutos." },
        { z: "Así encuentran los huéspedes tu hotel en la montaña", r: "En 15 segundos: cómo añades tu alojamiento." },
        { z: "Añade al mapa tu apartamento en el casco antiguo", r: "Los huéspedes eligen por ciudad. Que vean también el tuyo." },
        { z: "La temporada de villas con chimenea empieza ya", r: "Regístrala hoy y aparece en el mapa cuando busquen." },
        { z: "Los alojamientos pequeños también tienen sitio aquí", r: "También una casa de huéspedes con 3 habitaciones se añade como los grandes hoteles." },
      ],
      b2c: [
        { z: "Casa de huéspedes a 5 minutos de la playa", r: "Sozopol, con desayuno en el patio." },
        { z: "Fin de semana en Bansko con vistas al Pirin", r: "Hoteles junto a las pistas, por fecha y presupuesto." },
        { z: "Alojamiento en el casco antiguo de Plovdiv", r: "Apartamentos en calles empedradas, junto al Teatro Antiguo." },
        { z: "Villa con chimenea para todo el grupo", r: "Borovets, para hasta 8 personas." },
        { z: "Despierta con vistas a Tsarevets", r: "Casas de huéspedes en Veliko Tarnovo." },
      ],
    },
  },
  {
    id: "de",
    kod: "DE",
    ime: "немски",
    cta: { b2b: "Unterkunft registrieren", b2c: "Jetzt buchen" },
    aiVideo: "🤖 KI-Video",
    neshta: {
      b2b: [
        { z: "Reisende suchen eine Pension am Meer", r: "Zeig ihnen deine. Die Registrierung dauert nur wenige Minuten." },
        { z: "So finden Gäste dein Hotel in den Bergen", r: "In 15 Sekunden: So fügst du deine Unterkunft hinzu." },
        { z: "Bring deine Altstadtwohnung auf die Karte", r: "Gäste wählen nach Stadt. Zeig ihnen auch deine." },
        { z: "Die Saison für Villen mit Kamin beginnt jetzt", r: "Registriere sie heute und sei auf der Karte, wenn Gäste suchen." },
        { z: "Auch kleine Unterkünfte haben hier Platz", r: "Auch eine Pension mit 3 Zimmern lässt sich wie die großen Hotels eintragen." },
      ],
      b2c: [
        { z: "Pension 5 Minuten vom Strand", r: "Sosopol, mit Frühstück im Hof." },
        { z: "Wochenende in Bansko mit Blick aufs Pirin-Gebirge", r: "Hotels nahe der Piste, nach Datum und Budget." },
        { z: "Übernachten in der Altstadt von Plowdiw", r: "Wohnungen an Kopfsteinpflastergassen, nahe dem antiken Theater." },
        { z: "Villa mit Kamin für die ganze Gruppe", r: "Borowez, für bis zu 8 Personen." },
        { z: "Wach auf mit Blick auf Zarewez", r: "Pensionen in Weliko Tarnowo." },
      ],
    },
  },
];

export const ezik = (id: Ezik): EzikDanni => EZICI.find((e) => e.id === id) ?? EZICI[0];

/** Петте неща от седмицата: ден, вид, място. Текстовете са в EZICI. */
export interface Neshto {
  den: string;
  denDalag: string;
  tip: Tip;
  scena: Scena;
  myasto: string;
  obekt: string;
  /** Какво прави агентът, докато го създава (лентата под бутона) */
  pravi: string;
}

export const NESHTA: readonly Neshto[] = [
  { den: "Пн", denDalag: "Понеделник", tip: "post", scena: "more", myasto: "Созопол", obekt: "къща за гости", pravi: "пише поста за Созопол" },
  { den: "Вт", denDalag: "Вторник", tip: "video", scena: "planina", myasto: "Банско", obekt: "хотел", pravi: "прави 15-секундно видео за Банско" },
  { den: "Ср", denDalag: "Сряда", tip: "post", scena: "grad", myasto: "Пловдив", obekt: "апартамент в Стария град", pravi: "избира кадъра от Стария град" },
  { den: "Чт", denDalag: "Четвъртък", tip: "video", scena: "vila", myasto: "Боровец", obekt: "вила", pravi: "прави видеото за вилата в Боровец" },
  { den: "Пт", denDalag: "Петък", tip: "post", scena: "kashta", myasto: "Велико Търново", obekt: "къща за гости", pravi: "пише поста за Велико Търново" },
];

export const FAZI: readonly { id: Faza; ime: string; kratko: string; cel: string }[] = [
  { id: "b2b", ime: "Хотели (B2B)", kratko: "хотелите", cel: "регистриран обект" },
  { id: "b2c", ime: "Пътници (B2C)", kratko: "пътниците", cel: "резервация" },
];

export const faza = (id: Faza) => FAZI.find((f) => f.id === id) ?? FAZI[0];

/** Стъпките на водача. Уау-то е стъпка 2. */
export type Stapka = "start" | "sedmica" | "ezici" | "popravi" | "reklami" | "komentari" | "otchet";

export const VODACH: readonly { ekran: Stapka; ime: string; podskazka: string }[] = [
  { ekran: "start", ime: "Агентът е готов", podskazka: "Понеделник, 7:00. Натисни „▶ Пусни седмицата“ и гледай как агентът я прави." },
  { ekran: "sedmica", ime: "Седмицата", podskazka: "Агентът прави по едно нещо: кадър, заглавие, текст. Може и „Покажи края“." },
  { ekran: "ezici", ime: "6 езика", podskazka: "Натисни RO, EL или DE. Всичко минава на другия език, и бутонът в клипа." },
  { ekran: "popravi", ime: "Одобри или поправи", podskazka: "Натисни „Поправи“ и напиши „по-кратко“ или „покажи басейна“." },
  { ekran: "reklami", ime: "Рекламите", podskazka: "Агентът ги гледа на всеки 3 дни. Смени настройката за бюджета и виж лентата." },
  { ekran: "komentari", ime: "Коментарите", podskazka: "Простото го отговаря агентът. Парите и срещите идват при теб." },
  { ekran: "otchet", ime: "Отчетът", podskazka: "Понеделник, 8:00. Това съобщение получаваш на телефона." },
];

/** Ключ за едно нещо от седмицата във фаза */
export const kluch = (f: Faza, i: number) => `${f}-${i}`;

/** „Поправи с едно изречение“: разбира две неща. Друго → честно казва какво пробва. */
export type Poprava = { kratko?: boolean; basein?: boolean };

export function razberi(izrechenie: string): Poprava | null {
  const t = izrechenie.toLowerCase();
  const p: Poprava = {};
  if (t.includes("кратк") || t.includes("съкрат")) p.kratko = true;
  if (t.includes("басейн")) p.basein = true;
  return p.kratko || p.basein ? p : null;
}

export const evro = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;
