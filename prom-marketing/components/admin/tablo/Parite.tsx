import { AlertTriangle } from "lucide-react";
import Link from "next/link";

import { Kofi } from "@/components/admin/viz/Kofi";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { VremeLiniya } from "@/components/admin/viz/VremeLiniya";
import type { TabloModel } from "@/lib/admin/tablo/model";
import type { Pari, Zadalzheniya } from "@/lib/admin/tablo/pari";
import { broi, chislo, dataKratka, evro, mesec, procent } from "@/lib/viz/format";

import { Chislo, Nesmetnato, Sekcia, Vrazka } from "./Obshti";

/** Заключението за графиката: най-силният месец, а ако текущият е на минус, той е първи. */
function izvodMeseci(p: Pari): string {
  const t = p.meseci[p.meseci.length - 1];
  if (t.pechalba < 0) return `${t.ime[0].toLocaleUpperCase("bg")}${t.ime.slice(1)} е на минус с ${evro(-t.pechalba)}`;
  const nai = p.meseci.reduce((a, m) => (m.pechalba > a.pechalba ? m : a));
  return nai.pechalba > 0 ? `Най-силен е ${nai.ime}: ${evro(nai.pechalba)} плащания минус записани разходи` : "Няма месец с повече записани плащания от разходи";
}

function Godina({ p, belezhka }: { p: Pari; belezhka: boolean }) {
  return (
    <div className="tbl-pari-godina">
      <div className="tbl-pari-gore">
        <Link href="/admin/accounting" prefetch={false} className="tbl-golyamo">
          <b className="viz-cifra" data-ton={p.pechalba < 0 ? "trevoga" : "zlato"}>{evro(p.pechalba)}</b>
          <span>записани плащания минус записани разходи за {p.godina}</span>
        </Link>
        <Chislo ime="Получени" stoinost={evro(p.polucheni)} href="/admin/payments" />
        <Chislo ime="Разходи" stoinost={evro(p.razhodi)} href="/admin/expenses" />
        <Chislo ime="Марж" stoinost={procent(p.marzhPct, 0)} href="/admin/accounting" />
      </div>
      {belezhka ? <p className="tbl-drebno tbl-pari-belezhka">Не всички разходи по банката са вписани. <Link href="/admin/pari" prefetch={false}>Виж „Пари“</Link></p> : null}
      <VizRamka
        zaglavie={izvodMeseci(p)}
        legenda={[{ ime: "Получени", cvyat: "var(--viz-zlato)" }, { ime: "Разходи", cvyat: "var(--viz-razhod)" }, { ime: "Разлика", cvyat: "var(--viz-ink)", forma: "liniya" }]}
        prazno={p.imaDvizhenie ? null : `Още няма плащания и разходи през ${p.godina}`}
        tablica={p.imaDvizhenie ? { kolony: ["Месец", "Получени", "Разходи", "Разлика"], redove: p.meseci.map((m) => [m.ime, evro(m.polucheni), evro(m.razhodi), evro(m.pechalba)]) } : undefined}
      >
        <Stalbove
          izvod={`Получени ${evro(p.polucheni)}, разходи ${evro(p.razhodi)}, разлика ${evro(p.pechalba)}`}
          vid="ogledalni" format="evro" visochina={176} nezavarshen
          serii={[{ ime: "Получени", cvyat: "var(--viz-zlato)" }, { ime: "Разходи", cvyat: "var(--viz-razhod)", posoka: "dolu" }]}
          stalbove={p.meseci.map((m) => ({ ime: `${m.ime} ${p.godina}`, kratko: m.kratko, stoinosti: [m.polucheni, m.razhodi] }))}
          liniya={{ ime: "Разлика", stoinosti: p.meseci.map((m) => m.pechalba) }}
        />
      </VizRamka>
    </div>
  );
}

function Chakat({ p }: { p: Pari }) {
  const kasno = p.kofi.slice(1).reduce((s, k) => s + k.stoinost, 0);
  return (
    <VizRamka
      zaglavie={p.neplateni > 0 ? `Чакаш ${evro(p.neplateni)} по фактури` : "Няма неплатени фактури"}
      pod={p.neplateni > 0 ? (kasno > 0 ? `${evro(kasno)} вече са след падежа` : "Нищо не е след падежа") : undefined}
      deistvie={<Vrazka href="/admin/invoices">Фактури</Vrazka>}
      prazno={p.neplateni > 0 ? null : "Всичко е платено"}
    >
      <Kofi
        izvod={`${evro(p.neplateni)} неплатени, ${evro(kasno)} след падежа`}
        kofi={p.kofi.map((k) => ({ ime: k.ime, stoinost: k.stoinost, href: "/admin/invoices", pod: k.broi ? [broi(k.broi, "фактура", "фактури"), k.bezPadezh ? `${k.bezPadezh} без падеж` : null].filter(Boolean).join(", ") : undefined }))}
      />
    </VizRamka>
  );
}

function Padezhi({ z, sega }: { z: Zadalzheniya; sega: string }) {
  const posleden = z.padezhi.at(-1);
  const predstoyat = z.do7Broi - z.minaliBroi;
  const minali = z.minaliBroi ? `${evro(z.minaliSuma)} с минал падеж, провери дали са платени` : null;
  return (
    <VizRamka
      zaglavie={!posleden ? "Няма плащания до месец" : posleden.losho ? `${evro(z.padezhiSuma)} с минал падеж` : `${evro(z.padezhiSuma)} за плащане до ${dataKratka(posleden.data)}`}
      pod={posleden ? [minali, `До 7 дни: ${predstoyat ? `${evro(z.do7Suma - z.minaliSuma)}, ${broi(predstoyat, "падеж", "падежа")}` : "нищо"}`].filter(Boolean).join(". ") : undefined}
      deistvie={<Vrazka href="/admin/pari">Пари</Vrazka>}
      prazno={posleden ? null : "Следващите 31 дни са чисти"}
      tablica={posleden ? { kolony: ["Кога", "За какво", "Сума"], redove: z.padezhi.map((u) => [dataKratka(u.data), u.ime, evro(u.suma)]) } : undefined}
    >
      <VremeLiniya vid="tochki" izvod={`${evro(z.padezhiSuma)} за плащане, ${broi(z.padezhi.length, "падеж", "падежа")}`} dnes={sega} format="evro" tochki={z.padezhi.map((u) => ({ ...u, href: "/admin/pari" }))} />
    </VizRamka>
  );
}

/** Сгънатият ред на телефона: месецът, чакащото и дали има за какво да се отвори. */
function naTelefon({ pari: p, zadalzheniya: z }: Pick<TabloModel, "pari" | "zadalzheniya">) {
  if (!p) return { izvod: "Плащанията и разходите не се заредиха" };
  return {
    izvod: `${evro(p.tozi.polucheni)} записани плащания за ${p.tozi.mesec}`,
    vnimanie: [p.neplateni > 0 ? `Чакаш ${evro(p.neplateni)} по фактури` : "Няма неплатени фактури", z?.cherveni.length ? z.cherveni.join(". ") : null].filter(Boolean).join(". "),
  };
}

export function Parite({ m }: { m: Pick<TabloModel, "pari" | "zadalzheniya" | "lipsvatRazhodi" | "reklama" | "sega"> }) {
  const { pari: p, zadalzheniya: z } = m;
  return (
    <Sekcia id="pari" ime="Парите" naTelefon={naTelefon(m)} deistvie={<Vrazka href="/admin/accounting">Счетоводно табло</Vrazka>}>
      {p ? (
        <div className="cc-panel p-5">
          <div className="tbl-pari">
            <div>
              <Godina p={p} belezhka={m.lipsvatRazhodi} />
              {z?.cherveni.length ? (
                <p className="tbl-trevoga">
                  <AlertTriangle size={18} aria-hidden />
                  <span>{z.cherveni.join(". ")}. <Link href="/admin/pari">Виж</Link></span>
                </p>
              ) : null}
            </div>
            <div className="tbl-pari-dyasno">
              <Chakat p={p} />
              {z ? <Padezhi z={z} sega={m.sega} /> : <p className="tbl-prazno">Кредитите и падежите не се заредиха. <Link href="/admin/pari">Отвори „Пари“</Link></p>}
            </div>
          </div>
          <div className="tbl-red tbl-pari-red">
            <Chislo ime={`Фактурирани през ${p.godina}`} stoinost={evro(p.prihod)} pod="без проформите" href="/admin/accounting" />
            <Chislo ime="От GPS" stoinost={evro(p.gpsPrihod)} pod={`${broi(p.gpsFakturi, "фактура", "фактури")}, ${broi(p.gpsChakat, "чака", "чакат")} плащане`} href="/admin/gps" />
            <Chislo ime="Лийдове от Meta" stoinost={!m.reklama ? "—" : p.metaLiidove ? chislo(p.metaLiidove) : "няма"} pod={!m.reklama ? "не се зареди" : p.metaRazhod === "—" ? "няма разход" : `разход ${p.metaRazhod}`} href="/admin/meta-ads" />
            {z ? (
              <>
                <Chislo ime="Дължат ни по договори" stoinost={evro(z.vzemaniya)} pod={z.zaDogovaryane > 0 ? `и ${evro(z.zaDogovaryane)} за договаряне` : "вземания"} href="/admin/pari" />
                <Chislo ime="Дължим общо" stoinost={evro(z.dalg)} pod={`фирма ${evro(z.dalgFirma)}, лично ${evro(z.dalgLichen)}, вноски ${evro(z.vnoskiMesec)} на месец`} href="/admin/pari" />
                <Chislo ime="Теглени в брой" stoinost={z.imaDvizheniya ? evro(z.tegleni) : "—"} ton={z.tegleni > 1000 ? "trevoga" : undefined} pod={z.tegleniMesec ? `${mesec(z.tegleniMesec, true)}, от клиенти ${evro(z.tegleniOtKlienti)}` : z.imaDvizheniya ? "няма движение" : "няма записани движения"} href="/admin/pari" />
              </>
            ) : null}
          </div>
        </div>
      ) : (
        <Nesmetnato zaglavie="Приходи, разходи и плащания" />
      )}
    </Sekcia>
  );
}
