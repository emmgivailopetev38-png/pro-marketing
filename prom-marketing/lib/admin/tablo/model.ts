import { smetniDnes, narediPurvo, posledenLiid, type PurvoRed } from "./dnes";
import { smetniDostavka } from "./dostavka";
import { smetniEkip, smetniEli } from "./ekip";
import { doshalSam } from "./izvori";
import { DAY_MS, pazen } from "./obshto";
import { lipsvatRazhodi, smetniPari, smetniPovtaryashto, smetniZadalzheniya } from "./pari";
import { smetniPoDni, smetniProdazhbi } from "./prodazhbi";
import { smetniReka, kohorta } from "./reka";
import { smetniReklama } from "./reklama";
import { smetniRitam } from "./ritam";
import type { VhodTablo } from "./tipove";
import { narediZaglavie } from "./zaglavie";

/**
 * Суровите редове → всичко, което таблото показва. Чиста функция: нищо не чете и нищо не пише.
 * Всяка част е в свой предпазен блок: счупи ли се една, другите се показват, а нейната
 * секция казва „Не можах да сметна това“ (null) вместо да покаже фалшива нула.
 */
export function narediModel(v: VhodTablo) {
  const { sega, kontakti, aktivnosti, sreshti } = v;
  const p = <T>(chast: string, zavisiOt: string[], f: () => T) => pazen(chast, v.greshki, zavisiOt, f);

  const pari = p("парите", ["invoices", "payments", "expenses"], () => smetniPari(v));
  const prodazhbi = p("продажбите", ["contacts", "activities", "bookings"], () => smetniProdazhbi(v));
  const reka = p("реката", ["contacts", "activities", "bookings"], () => smetniReka({ sega, kontakti, aktivnosti, sreshti, pari }));
  const dnes = p("днес", ["contacts", "bookings"], () => smetniDnes({ sega, kontakti, sreshti }));
  const dostavka = p("доставката", ["offers", "projects"], () => smetniDostavka(v.oferti, v.proekti, sega));
  const zadalzheniya = p("задълженията", [], () => (v.pari ? smetniZadalzheniya(v.pari) : null));
  const rachna = v.greshki.includes("manual_review") ? null : v.rachnaProverka.length;

  const purvo = p("първо направи", [], (): PurvoRed[] =>
    narediPurvo({
      dnes, moiNovi: v.moiNovi, rachnaProverka: rachna,
      neplateni: pari ? { broi: pari.neplateniBroi, suma: pari.neplateni } : null,
      proekti: dostavka ? { zakasneli: dostavka.zakasneli, aktivni: dostavka.aktivni } : null,
      padezhi: zadalzheniya ? {
        broi: zadalzheniya.do7Broi - zadalzheniya.minaliBroi, suma: zadalzheniya.do7Suma - zadalzheniya.minaliSuma, parvi: zadalzheniya.do7Parvi,
        minali: { broi: zadalzheniya.minaliBroi, suma: zadalzheniya.minaliSuma },
      } : null,
      chakatOtgovor: prodazhbi ? { oferti: prodazhbi.oferti, prezentacii: prodazhbi.prezentacii } : null,
    }),
  );
  /** Кое не е влязло в „Първо направи“, защото не се е заредило: празният списък не бива да значи „всичко е наред“. */
  const purvoBez = [
    !dnes && "обажданията", v.moiNovi === null && "новите лийдове", !pari && "фактурите", !dostavka && "проектите", !zadalzheniya && "падежите", rachna === null && "ръчната проверка", !prodazhbi && "офертите",
  ].filter((x): x is string => !!x);
  // За изречението „N нови лийда за 7 дни“: същият прозорец като „Активни“, но без личните контакти.
  const predi7 = new Date(sega.getTime() - 7 * DAY_MS).toISOString();
  const novi7 = () => kontakti.filter((c) => c.stage !== "lost" && c.created_at >= predi7 && doshalSam(c.source)).length;
  const zaglavie =
    (reka &&
      p("заглавието", [], () =>
        narediZaglavie({ kontakti30: reka.broi[0], tesnina: reka.tesnina, posleden: posledenLiid(kontakti, sega), novi7: novi7(), dnes, pari }),
      )) || { vid: "greshka" as const, tekst: "Част от числата не се заредиха", pod: ["Презареди страницата. Останалото отдолу е вярно."] };

  return {
    sega: sega.toISOString(),
    zaglavie, reka, purvo, purvoBez, dnes, pari, prodazhbi, dostavka, zadalzheniya,
    /** да се каже ли, че не всички разходи по банката са вписани */
    lipsvatRazhodi: pari ? (p("бележката за разходите", [], () => lipsvatRazhodi(pari, zadalzheniya)) ?? true) : false,
    moiNovi: v.moiNovi,
    rachnaProverka: rachna,
    povtaryashto: p("месечният приход", ["gps", "recurring"], () => smetniPovtaryashto(v.gps, v.abonamenti)),
    poDni: p("лийдовете по дни", ["contacts"], () => smetniPoDni(kohorta(kontakti, sega), sega)),
    reklama: p("рекламата", ["meta_reports"], () => smetniReklama(v.meta, sega)),
    ekip: p("екипът", [], () => (v.ekip ? smetniEkip(v.ekip) : null)),
    eli: p("гласовият агент", ["activities"], () => smetniEli(aktivnosti, sega)),
    ritam: p("ритъмът", ["activities"], () => smetniRitam(aktivnosti, sega)),
  };
}
export type TabloModel = ReturnType<typeof narediModel>;
