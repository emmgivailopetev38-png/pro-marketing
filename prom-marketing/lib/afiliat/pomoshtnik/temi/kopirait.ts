/* „Как да пиша ясно“ и „Провери ми съобщението“ (Ивайло, 30.12.2026: „обучи чата на асистентите да помага
   в това отношение копирайтинг“). Хората отговаряха на партньорите „за какво става въпрос“ и „консултация
   за какво“. Правилата и примерите са в lib/afiliat/biznesi.ts, проверката е в ../kopirait.ts. */

import { PARVO_SAOBSHTENIE, PATYAT_BIZNESI, PRAVILA_YASNO } from "@/lib/afiliat/biznesi";
import { OBUCHENIE_VAPROS, PARVO_NAI_DALAG } from "@/lib/afiliat/tekstove";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import { gotov, kam, NAPRAVI_PROFIL, o, spored, stranica, tochki } from "../blokove";
import { izvadiChernova, KLUCH_PROVERKA } from "../chernova";
import { proveriTekst } from "../kopirait";
import { NAI_DALAG_VAPROS, type Blok, type Buton, type Kontekst, type Sastoyanie, type Tema } from "../tipove";

/** Без бранш в разговора примерът е за счетоводна кантора. */
const PRIMEREN_BRANSH = "schetovodstvo";

export const KAK_YASNO = kam("Как да пиша ясно", "kak-pisha-yasno");
export const PROVERI = kam("Провери ми съобщението", KLUCH_PROVERKA);
const ZA_KAKVO = kam("Пита за какво става въпрос", "kp-za-kakvo");
/** Първото съобщение пита за консултацията, затова след „да“ отива линкът за среща. */
const SLED_DA = kam("Каза „да“: линкът за среща", "link-za-chas");

/** Готовото първо съобщение за бранша. */
export function parvoZa(id: string, k: Kontekst): Blok {
  const ime = KLIENTI_BRANSHOVE.find((b) => b.id === id)?.ime ?? "";
  return gotov({ id: `parvo-${id}`, ime: `Първо съобщение · ${ime}`, tekst: PARVO_SAOBSHTENIE[id] }, k);
}

function primer(k: Kontekst, s: Sastoyanie): Blok {
  // на човек без фирма се пише за обучението, а не за автоматизации във фирмата
  if (s.bezFirma) return gotov(OBUCHENIE_VAPROS[2], k);
  return parvoZa(s.bransh && PARVO_SAOBSHTENIE[s.bransh] ? s.bransh : PRIMEREN_BRANSH, k);
}

const biznesi = (k: Kontekst): Buton => spored(k, stranica("🎯 Съобщение за всеки бранш", PATYAT_BIZNESI), { ...NAPRAVI_PROFIL, glaven: false });

/** „ясен ли е текстът“, „добро ли е съобщението“ */
const LI_E = ["ясен", "ясно", "разбираем", "разбираемо", "добър", "добро", "хубав", "хубаво"];

export const KOPIRAIT_TEMI: Tema[] = [
  {
    kluch: KLUCH_PROVERKA,
    etiket: "Провери ми съобщението",
    grupa: "saobshtenia",
    tezhest: 3,
    priznaci: [
      ...["провери", "проверите", "проверете", "проверка на", "прегледай", "прегледайте", "погледни", "виж", "вижте", "оцени"].flatMap((x) => [`${x} съобщение*`, `${x} текст*`, `${x} чернова*`]),
      "провери ми съобщение*", "провери ми текст*", "провери ми го", "виж ми съобщение*", "виж ми текст*", "виж това съобщение*", "виж този текст", "виж какво написах", "виж как съм го написал*",
      ...LI_E.flatMap((x) => [`${x} ли е текст*`, `${x} ли е съобщение*`, `${x} ли е написан*`, `текст* ${x} ли е`, `съобщение* ${x} ли е`]),
      "разбираем ли е", "разбираемо ли е", "ясно ли е написано", "ясно ли съм го написал*", "добре ли е написан*", "добре ли съм го написал*", "добре ли е съобщение*", "добре ли е текст*",
      "става ли съобщение*", "става ли текст*", "става ли това съобщение*", "става ли този текст", "съобщение* става ли така", "текст* става ли така", "какво не е наред в съобщение*", "какво му е на съобщение*", "какво да поправя в съобщение*", "какво да поправя в текст*",
    ],
    bez: ["от клиент*", "на клиента", "ми писа", "ми отговори", "готов* текст*", "готов* съобщени*", "имейл*", "мейл*", "линк*"],
    otgovor: (k, s, vapros) => {
      const chernova = vapros ? izvadiChernova(vapros, s.posledno) : null;
      if (!chernova)
        return o(["Постави го тук, цялото, и го изпрати. Помощникът го гледа като първо съобщение до фирма: дължина, неясни думи, въпроса накрая и дали личи за какво пишеш.", "Името и телефона на човека махни."], [KAK_YASNO, biznesi(k)]);
      const { dobre, popravi } = proveriTekst(chernova, { ryazan: vapros.length >= NAI_DALAG_VAPROS });
      const obrazets = primer(k, s);
      return o(
        [
          dobre.length > 0 && "✅ Добре е",
          dobre.length > 0 && tochki(dobre),
          popravi.length > 0 ? "✍️ Поправи" : "Нямам забележки. Прати го.",
          popravi.length > 0 && tochki(popravi.map((x) => x.kakvo)),
          popravi.length > 0 && "Гледам го като първо съобщение. Поправи го и го постави пак тук. За сравнение:",
          popravi.length > 0 && obrazets,
        ],
        popravi.length > 0 ? [KAK_YASNO, ZA_KAKVO, biznesi(k)] : [SLED_DA, ZA_KAKVO, KAK_YASNO, biznesi(k)],
      );
    },
  },
  {
    kluch: "kak-pisha-yasno",
    etiket: "Как да пиша ясно",
    grupa: "saobshtenia",
    tezhest: 3,
    priznaci: [
      "как да напиша съобщени*", "как да пиша съобщени*", "как да напиша първо* съобщени*", "как да напиша хубаво съобщени*", "как да напиша добро съобщени*", "как се пише съобщени*", "как се пише първо* съобщени*", "как се пише добро съобщени*",
      "как да пиша по-ясно", "как да пиша ясно", "как да го напиша по-ясно", "как да го напиша ясно", "пиша по-ясно", "по-ясно съобщени*", "ясно съобщени*", "ясно първо съобщени*", "по-ясен текст", "как да е по-ясно",
      "не им е ясно", "не му е ясно", "не ѝ е ясно", "не е ясно на хора*", "не им става ясно", "не му става ясно", "на хората не им е ясно", "не става ясно за какво",
      "хората не разбират", "хората не ме разбират", "не ме разбират хора*", "=не ме разбират", "=не разбират", "не разбират съобщени*", "не разбират какво им пиша", "не разбират какво пиша", "не разбират какво искам", "не ми разбират съобщени*",
      "по-хубаво съобщени*", "по-добро съобщени*", "по-добри съобщени*", "по-хубави съобщени*", "по-добър текст", "да подобря съобщени*", "подобря текст*", "подобря съобщени*",
      "копирайтинг*", "копирайт*", "copywriting", "kopiraiting", "kopiraiting*", "kopirayting*", "правила за писане", "правила за съобщени*", "съвет* за писане", "съвет* за съобщени*",
      "какво да има в съобщени*", "какво трябва да има в съобщени*", "какво да пише в съобщени*", "какво да включа в съобщени*", "от какво се състои съобщени*", "колко дълго да е съобщени*", "колко дълго да бъде съобщени*",
      "не ми отговарят защото не разбират", "защо не ми отговарят на съобщени*",
    ],
    bez: ["не ми стана", "не ми става", "обучени*", "без фирма", "имейл*", "мейл*", "писмо*", "линк*", "програмата", "ai act"],
    otgovor: (k, s) =>
      o(
        [
          `До ${PARVO_NAI_DALAG} знака, в този ред:`,
          tochki(PRAVILA_YASNO),
          "Готов пример:",
          primer(k, s),
        ],
        [{ ...PROVERI, glaven: true }, biznesi(k), ZA_KAKVO, SLED_DA],
      ),
  },
];
