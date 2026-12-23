"use client";

import { Buton, HvanataGreshka, Nastroika, PredadenoNaChovek, TablicaKarti } from "@/components/demo-kit";
import { FIRMA, KOI, TEHNITSI, type Obazhdane, type Speshni } from "./danni";
import s from "./primer.module.css";

/* Екраните след уау-то: посещенията с „Готово“, предаденото на човек, хванатата грешка и настройките. */

export function Poseshtenia({ sabitia, speshni, gotovi, gotovo, priNauchi }: { priNauchi: () => void; sabitia: Obazhdane[]; speshni: Speshni; gotovi: string[]; gotovo: (id: string) => void }) {
  const redove = sabitia.filter((x) => x.vlize).sort((a, b) => (a.vlize?.chas ?? "").localeCompare(b.vlize?.chas ?? ""));
  return (
    <>
      <TablicaKarti
        ime="Посещенията за днес"
        redove={redove}
        kljuch={(r) => r.chas}
        svetna={(r) => gotovi.includes(r.chas)}
        prazno="Утре: още няма посещения, асистентът записва от първото обаждане."
        koloni={[
          { id: "rabota", ime: "Работа", glavna: true, kletka: (r) => `${r.vlize?.chas} · ${r.vlize?.rabota}` },
          { id: "klient", ime: "Клиент", kletka: (r) => `${r.ot}, ${r.kvartal}` },
          { id: "ekip", ime: "Екип", kletka: (r) => TEHNITSI[r.vlize?.ekip ?? 0] },
          {
            id: "status",
            ime: "Докъде е",
            dyasno: true,
            kletka: (r) => (
              <Buton vid={gotovi.includes(r.chas) ? "tih" : "vtori"} aria-pressed={gotovi.includes(r.chas)} aria-label={`${r.ot}: ${gotovi.includes(r.chas) ? "готово, върни" : "отбележи готово"}`} onClick={() => gotovo(r.chas)}>
                {gotovi.includes(r.chas) ? "Готово ✓ SMS пратен" : "Готово"}
              </Buton>
            ),
          },
        ]}
      />
      <div className={s.pod}>
        <div id="predadeno">
          <PredadenoNaChovek key={speshni} na={KOI[speshni].na} koi="Стефка, кв. Лозенец, 09:03." zashto="Мирише на изгоряло от контакта." kontekst="Бушонът вече е изключен, адресът е записан." />
        </div>
        <div id="greshka">
          <HvanataGreshka priNauchi={priNauchi} greshka="„Онази машина на тавана в магазина“, 12:14." hvanata="Не позна модела и предаде на човек, вместо да налучква." otgovor="Това е касетъчен климатик" veche="При „машина на тавана“ пита за касетъчен и записва оглед." />
        </div>
      </div>
    </>
  );
}

export function Nastroiki({ firma, setFirma, speshni, setSpeshni }: { firma: string; setFirma: (x: string) => void; speshni: Speshni; setSpeshni: (x: Speshni) => void }) {
  return (
    <>
      <Nastroika vid="pole" ime="Името на фирмата в поздрава" stoinost={firma} smeni={setFirma} primer={FIRMA} maks={32} efekt={`„Здравейте, AI асистентът на ${firma.trim() || FIRMA}. …“`} />
      <Nastroika
        vid="izbor"
        ime="При кого отиват спешните"
        opisanie="Мирис на изгоряло, теч върху ток, болен човек вкъщи."
        stoinost={speshni}
        smeni={(x) => setSpeshni(x as Speshni)}
        izbori={[
          { id: "ti", ime: "При мен" },
          { id: "dezhuren", ime: "При дежурния техник" },
        ]}
        efekt={`Обаждането на Стефка в 09:03 отива ${KOI[speshni].na}. Отчетът в 8:00 вече го казва така.`}
      />
    </>
  );
}
