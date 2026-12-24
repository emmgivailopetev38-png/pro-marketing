import { ChevronDown } from "lucide-react";
import Link from "next/link";

import { Pazi } from "@/components/admin/predpazitel/Pazi";
import { Iskra } from "@/components/admin/viz/Iskra";
import { Lenti } from "@/components/admin/viz/Lenti";
import { Liniya } from "@/components/admin/viz/Liniya";
import { Prasten } from "@/components/admin/viz/Prasten";
import { RekaLenta } from "@/components/admin/viz/RekaLenta";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { TabloModel } from "@/lib/admin/tablo/model";
import { slovomDni } from "@/lib/admin/tablo/obshto";
import type { PoDni, Prodazhbi as Danni } from "@/lib/admin/tablo/prodazhbi";
import type { Reklama as ReklamaDanni } from "@/lib/admin/tablo/reklama";
import { broi, chislo, dyal, evro, procent } from "@/lib/viz/format";
import { cvyat, cvyatNaStapka } from "@/lib/viz/reka";

import { Chislo, Nesmetnato, Sekcia, Vrazka } from "./Obshti";
import { RitamIEli } from "./Ritam";

function Etapi({ p }: { p: Danni }) {
  return (
    <section className="cc-panel p-5 tbl-shir-8">
      <VizRamka
        zaglavie={p.vPregovoriEur > 0 ? `${evro(p.vPregovoriEur)} чакат решение в оферти и преговори` : `${broi(p.aktivni, "активен човек", "активни души")} по етапи`}
        pod={`${chislo(p.aktivni)} активни, ${chislo(p.vsichki)} общо в базата. Сумата е стойността на сделките.`}
        deistvie={<Vrazka href="/admin/clients">Клиенти</Vrazka>}
        tablica={p.aktivni ? { kolony: ["Етап", "Хора", "Сума"], redove: p.etapi.map((e) => [e.ime, e.broi, evro(e.suma)]) } : undefined}
      >
        <RekaLenta
          etiket="Активните хора по етапи"
          prazno="Още няма хора в базата"
          etapi={p.aktivni ? p.etapi.map((e) => ({ kluch: e.kluch, ime: e.ime, broi: e.broi, suma: e.suma || null, pod: "без сума", href: `/admin/clients?stage=${e.kluch}` })) : []}
        />
      </VizRamka>
      <div className="tbl-red tbl-pet">
        <Chislo ime="Активни" stoinost={chislo(p.aktivni)} pod={`нови за 7 дни: ${chislo(p.novi7)}`} promyana={{ vid: "razlika", stoinost: p.aktivniDelta }} href="/admin/clients" />
        <Chislo ime="Станали клиенти" stoinost={procent(p.konversiaPct, 0)} pod={`${chislo(p.specheleni)} от ${chislo(p.kontaktuvani)}, ${evro(p.specheleniEur)}`} href="/admin/konversii" />
        <Chislo ime="Чакат по оферта" stoinost={chislo(p.oferti)} pod="още без решение" href="/admin/follow-up" />
        <Chislo ime="В презентация" stoinost={chislo(p.prezentacii)} pod="чакаме мнението им" href="/admin/follow-up" />
        <Chislo ime="Срещи този месец" stoinost={chislo(p.sreshtiMesec)} pod={`${broi(p.predstoyashti, "предстояща", "предстоящи")}`} promyana={{ vid: "razlika", stoinost: p.sreshtiDelta }} href="/admin/bookings" />
      </div>
    </section>
  );
}

function NaiBlizo({ p }: { p: Danni }) {
  const naiGolyama = Math.max(1, ...p.naiBlizo.map((c) => c.suma));
  const obshto = p.naiBlizo.reduce((s, c) => s + c.suma, 0);
  return (
    <section className="cc-panel p-5 tbl-shir-4">
      <VizRamka
        zaglavie={obshto > 0 ? `Най-близо до сделка: ${evro(obshto)}` : "Най-близо до сделка"}
        pod={p.naiBlizo.length ? "От презентация до преговори" : undefined}
        deistvie={<Vrazka href="/admin/offers">Оферти</Vrazka>}
        prazno={p.naiBlizo.length ? null : "Още никой не е стигнал до презентация"}
      >
        <ol className="tbl-blizo">
          {p.naiBlizo.map((c) => (
            <li key={c.id}>
              <Link href={c.href} prefetch={false}>
                <Prasten stapka={c.stapka} ot={6} cvyat={cvyatNaStapka(c.stapka, 7)} razmer={18} />
                <span>
                  <b>{c.firma ?? c.ime}</b>
                  <small>{[c.firma ? c.ime : null, c.etap].filter(Boolean).join(", ")}</small>
                </span>
                <em className="viz-cifra">{c.suma > 0 ? evro(c.suma) : "без сума"}</em>
                <i style={{ width: `${(c.suma / naiGolyama) * 100}%` }} aria-hidden />
              </Link>
            </li>
          ))}
        </ol>
      </VizRamka>
    </section>
  );
}

function PoDniGrafika({ d }: { d: PoDni }) {
  const suha = d.sushaDni >= 1 && d.dnes === 0 ? d.sushaDni + 1 : 0;
  return (
    <section className="cc-panel p-5 tbl-shir-7">
      <VizRamka
        zaglavie={d.obshto === 0 ? "Нови лийдове по дни" : suha ? `${slovomDni(suha)} без нов лийд, обичайно идват по ${chislo(d.srednoNaDen, 1)} на ден` : `По ${chislo(d.srednoNaDen, 1)} нови лийда на ден`}
        pod={d.obshto ? `${broi(d.obshto, "лийд", "лийда")} за 30 дни, по това откъде идват${d.lichni ? `. Без ${broi(d.lichni, "личен или ръчно вписан контакт", "лични и ръчно вписани контакта")}` : ""}` : undefined}
        deistvie={<Vrazka href="/admin/new-leads">Новите</Vrazka>}
        prazno={d.obshto ? null : "Още няма лийдове за последните 30 дни"}
        legenda={d.serii.map((s) => ({ ime: `${s.ime} ${chislo(s.broi)}`, cvyat: cvyat(s.cvyat) }))}
        tablica={d.obshto ? { kolony: ["Ден", ...d.serii.map((s) => s.ime), "Общо"], redove: d.dni.map((x, i) => [x.ime, ...d.serii.map((s) => s.po[i]), x.obshto]) } : undefined}
      >
        <Stalbove
          izvod={`${broi(d.obshto, "лийд", "лийда")} за 30 дни, средно ${chislo(d.srednoNaDen, 1)} на ден`}
          vid="natrupani" visochina={136} chisla={false}
          serii={d.serii.map((s) => ({ ime: s.ime, cvyat: cvyat(s.cvyat) }))}
          stalbove={d.dni.map((x, i) => ({ ime: x.ime, stoinosti: d.serii.map((s) => s.po[i]) }))}
          sredno={{ stoinost: d.srednoNaDen, nadpis: `средно ${chislo(d.srednoNaDen, 1)}` }}
        />
      </VizRamka>
    </section>
  );
}

function ReklamaGrafiki({ r }: { r: ReklamaDanni }) {
  const pari = (n: number | null) => (n === null ? "няма" : r.valuta === "EUR" ? evro(n) : `${chislo(n, 2)}\u00a0${r.valuta}`);
  const etiketi = r.sedmici.map((s) => s.kratko);
  const redove = [
    { ime: "Разход", chislo: pari(r.razhod), cvyat: "var(--viz-razhod-linia)", st: r.sedmici.map((s) => s.razhod), format: pari },
    { ime: "Лийдове", chislo: chislo(r.liidove), cvyat: "var(--iz-meta)", st: r.sedmici.map((s) => s.liidove), format: (n: number) => chislo(n) },
    { ime: "Цена на лийд", chislo: pari(r.tsena), cvyat: "var(--viz-razhod-linia)", st: r.sedmici.map((s) => s.tsena), format: pari },
  ];
  return (
    <section className="cc-panel p-5 tbl-shir-5">
      <VizRamka
        zaglavie={r.liidove ? `Един лийд от реклама струва ${pari(r.tsena)}` : r.ima ? `${pari(r.razhod)} реклама още без лийд` : "Реклама в Meta"}
        pod={r.ima ? `Meta, ${r.period} по седмици${r.drugi.length ? `. Отделно: ${r.drugi.map((d) => `${chislo(d.razhod, 2)}\u00a0${d.valuta}`).join(", ")}` : ""}` : undefined}
        deistvie={<Vrazka href="/admin/meta-ads">Реклами</Vrazka>}
        prazno={r.ima ? null : `Няма отчет от Meta ${r.period === "от 1 януари" ? r.period : `за ${r.period}`}`}
        tablica={r.ima ? { kolony: ["Седмица", "Разход", "Лийдове", "Цена на лийд"], redove: r.sedmici.map((s) => [s.ime, pari(s.razhod), s.liidove ?? "няма", pari(s.tsena)]) } : undefined}
      >
        <div className="tbl-reklama">
          {redove.map((x) => (
            <div key={x.ime}>
              <p>
                <b className="viz-cifra">{x.chislo}</b>
                <span>{x.ime}</span>
              </p>
              <Liniya izvod={`${x.ime}: ${x.chislo}, ${r.period}`} etiketi={etiketi} serii={[{ ime: x.ime, cvyat: x.cvyat, stoinosti: x.st }]} plosht format={x.format} visochina={88} prazno="няма измерване" />
            </div>
          ))}
        </div>
      </VizRamka>
    </section>
  );
}

function OshteChisla({ p }: { p: Danni }) {
  const [vsichki] = p.funia;
  return (
    <details className="cc-panel tbl-sgunato">
      <summary><ChevronDown size={18} aria-hidden /> Още числа <small>{broi(p.imeili7, "имейл", "имейла")} за 7 дни, {broi(p.noviKontakti30, "нов", "нови")} за 30 дни без загубените</small></summary>
      <div className="tbl-sgunato-telo">
        <div className="tbl-red">
          <Chislo ime="Нови контакти за 30 дни" stoinost={chislo(p.noviKontakti30)} pod="без загубените" href="/admin/new-leads"><Iskra izvod="Нови контакти по дни" stoinosti={p.noviHod} otNula /></Chislo>
          <Chislo ime="Активност за 30 дни" stoinost={chislo(p.aktivnost30)} pod="имейли, разговори, бележки, срещи"><Iskra izvod="Активност по дни" stoinosti={p.aktivnostHod} otNula /></Chislo>
          <Chislo ime="Имейли за 7 дни" stoinost={chislo(p.imeili7)} pod="пратени към клиенти" promyana={{ vid: "razlika", stoinost: p.imeiliDelta }} href="/admin/email"><Iskra izvod="Имейли по дни, 14 дни" stoinosti={p.imeiliHod} otNula /></Chislo>
          <Chislo ime="В оферти и преговори" stoinost={evro(p.vPregovoriEur)} pod={`${procent(p.dyalPregovori, 0)} от това и спечеленото (${evro(p.specheleniEur)})`} href="/admin/follow-up" />
        </div>
        <div className="tbl-dve">
          <VizRamka zaglavie="Фунията по записани действия" pod="Същите 30 дни. „Говорихме“ брои и набиране без вдигане, а срещите са само отбелязаните в картона, затова се различават от реката.">
            <Lenti izvod="Фунията по записани действия за 30 дни" lenti={p.funia.map((f) => ({ ime: f.ime, stoinost: f.broi, vtora: procent(dyal(f.broi, vsichki.broi), 0) }))} prazno="Още няма нови контакти" />
          </VizRamka>
          <VizRamka zaglavie={p.izvoriVsichki.length ? `Най-много активни са от „${p.izvoriVsichki[0].ime}“: ${chislo(p.izvoriVsichki[0].broi)}` : "Откъде са активните"} pod="Всички активни, не само новите">
            <Lenti izvod="Активните по източник" pokazhi={6} lenti={p.izvoriVsichki.map((z) => ({ ime: z.ime, stoinost: z.broi, vtora: procent(dyal(z.broi, p.aktivni), 0), cvyat: cvyat(z.cvyat) }))} prazno="Още няма данни" />
          </VizRamka>
        </div>
      </div>
    </details>
  );
}

/** Заглавието на секцията е само текст; всяка графика под него е в свой предпазител. */
export function Prodazhbi({ m }: { m: Pick<TabloModel, "prodazhbi" | "poDni" | "reklama" | "ritam" | "eli"> }) {
  const { prodazhbi: p, poDni, reklama } = m;
  return (
    <Sekcia id="prodazhbi" ime="Продажбите" deistvie={<Vrazka href="/admin/follow-up">За обаждане</Vrazka>}>
      <div className="tbl-mrezha">
        {p ? (
          <>
            <Pazi chast="Етапите">{() => <Etapi p={p} />}</Pazi>
            <Pazi chast="Най-близо до сделка">{() => <NaiBlizo p={p} />}</Pazi>
          </>
        ) : (
          <Nesmetnato zaglavie="Етапите и най-близките сделки" />
        )}
        <Pazi chast="Лийдове по дни">{() => (poDni ? <PoDniGrafika d={poDni} /> : <Nesmetnato zaglavie="Лийдове по дни" />)}</Pazi>
        <Pazi chast="Реклама в Meta">{() => (reklama ? <ReklamaGrafiki r={reklama} /> : <Nesmetnato zaglavie="Реклама в Meta" />)}</Pazi>
        {p ? <Pazi chast="Още числа">{() => <OshteChisla p={p} />}</Pazi> : null}
        <Pazi chast="Кога се работи">{() => <RitamIEli r={m.ritam} eli={m.eli} />}</Pazi>
      </div>
    </Sekcia>
  );
}

