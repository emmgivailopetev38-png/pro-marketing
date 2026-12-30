import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Dvizhenie, Korekcia, Nadreden, NovaParola, Prevklyuchi, Priznai, ProcentEkip } from "@/components/afiliat/AdminFormi";
import { Pazi } from "@/components/admin/predpazitel/Pazi";
import { LentiPanel } from "@/components/admin/viz-pari/LentiPanel";
import { requireAdmin } from "@/lib/admin/require-admin";
import { afiliatiKlasaciya } from "@/lib/admin/viz-pari/ostanali";
import { pokaniZaReshenie } from "@/lib/afiliat/ekip";
import { greshkaNadreden, procentTekst } from "@/lib/afiliat/ekip-rules";
import { vaprosiZaAdmina } from "@/lib/afiliat/pomoshtnik/zapis";
import { PRAZEN, zarediPregled, type KlientPalen, type Pregled } from "@/lib/afiliat/pregled";
import { broiSnimki, dataSofia, dnesSofia } from "@/lib/afiliat/rules";
import { evro } from "@/lib/site/targovci";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { EkipPokani } from "./EkipPokani";
import { VaprosiPomoshtnik } from "./VaprosiPomoshtnik";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Афилиейти", robots: { index: false, follow: false } };

type Red = { id: string; full_name: string; phone: string; email: string | null; city: string | null; enabled: boolean; test: boolean; last_seen_at: string | null; created_at: string; nadreden_id: string | null; nadreden_ot: string | null; procent_ekip: number | null };

function KlientRedove({ klienti }: { klienti: KlientPalen[] }) {
  if (!klienti.length) return <p className="text-sm text-[var(--color-text-tertiary)]">Още няма препоръки.</p>;
  return (
    <ul className="divide-y divide-white/10">
      {klienti.map((k) => (
        <li key={k.id} className="flex flex-col gap-2 py-3">
          <p className="text-sm">
            <b>{k.person}</b>
            {[k.company, k.phone, k.city].filter(Boolean).map((x) => ` · ${x}`)} · {k.kak === "link" ? "през линк" : "записан"} {dataSofia(k.created_at)} · {k.statusTekst}
            {k.contact_id ? (
              <>
                {" · "}
                <Link href={`/admin/clients/${k.contact_id}`} className="text-[var(--color-accent-cyan)] underline">
                  картонът
                </Link>
              </>
            ) : null}
          </p>
          {k.belezhka ? <p className="whitespace-pre-line text-xs text-[var(--color-text-secondary)]">{k.belezhka}</p> : null}
          {k.belezhki.length ? (
            <ul className="flex flex-col gap-1 border-l border-white/15 pl-3 text-xs text-[var(--color-text-secondary)]">
              {k.belezhki.map((b) => (
                <li key={b.id} className="whitespace-pre-line">
                  <span className="text-[var(--color-text-tertiary)]">
                    📝 {dataSofia(b.created_at)}
                    {b.v_kartona ? "" : " · още не е в картона"}:
                  </span>{" "}
                  {b.tekst}
                  {b.snimki.length ? (
                    <>
                      {" "}
                      <Link href={`/afiliat/snimki/${b.id}`} target="_blank" className="text-[var(--color-accent-cyan)] underline">
                        📎 {broiSnimki(b.snimki.length)}
                      </Link>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-xs text-[var(--color-text-tertiary)]">
            В картона: {k.deal_value_eur == null ? "без сума" : `${evro(k.deal_value_eur)} с ДДС`}
            {k.komisiona ? ` · сделка № ${k.komisiona.nomer} · база ${k.komisiona.baza == null ? "няма" : `${evro(k.komisiona.baza)} без ДДС`} · комисионна ${k.komisiona.suma == null ? (k.komisiona.sledZakrila ? "чака теб: спечелен след 90-те дни (впиши база или 0)" : "се уточнява") : evro(k.komisiona.suma)}` : ""}
            {k.zakrila_do ? ` · закрила до ${k.zakrila_do.split("-").reverse().join(".")}` : ""}
          </p>
          {k.sastoyanie === "dublikat" ? <Priznai id={k.id} /> : <Korekcia id={k.id} baza={k.baza_eur} procent={k.procent} />}
        </li>
      ))}
    </ul>
  );
}

function AfiliatRed({ a, p, dnes, nadreden, izbor }: { a: Red; p: Pregled; dnes: string; nadreden: string | null; izbor: { id: string; ime: string }[] }) {
  const zatvoreni = p.klienti.filter((k) => k.status === "zatvoren").length;
  const chakat = p.klienti.filter((k) => k.sastoyanie === "dublikat").length;
  return (
    <details id={`afiliat-${a.id}`} className="cc-panel scroll-mt-24 p-4">
      <summary className="cursor-pointer">
        <span className="font-semibold">
          {a.test ? "🧪 " : ""}
          {a.full_name}
        </span>
        <span className="text-sm text-[var(--color-text-secondary)]">
          {" "}
          · {a.city ?? "без град"} · {a.phone}
          {a.enabled ? "" : " · ⏸ спрян"}
          {nadreden ? ` · Под: ${nadreden}` : ""}
          {p.ekip.length ? ` · 👥 ${p.ekip.length} в екипа` : ""}
        </span>
        <span className="mt-1 block text-sm">
          Записани {p.klienti.length} · затворени {zatvoreni} · начислено {evro(p.smetka.nachisleno)}
          {p.smetka.otEkipa > 0 ? ` (от екипа ${evro(p.smetka.otEkipa)})` : ""} · изплатено {evro(p.smetka.izplateno)} · <b className="text-amber-300">за изплащане {evro(p.smetka.zaIzplashtane)}</b>
          {chakat ? ` · ⏳ ${chakat} за преглед` : ""} · последно тук {a.last_seen_at ? dataSofia(a.last_seen_at) : "никога"}
        </span>
      </summary>
      <div className="mt-4 flex flex-col gap-4">
        <KlientRedove klienti={p.klienti} />
        {p.dvizhenia.length ? (
          <ul className="text-xs text-[var(--color-text-secondary)]">
            {p.dvizhenia.map((d) => (
              <li key={d.id}>
                {d.na_data.split("-").reverse().join(".")} · {d.vid === "izplashtane" ? "изплатено" : "начислено"} {evro(d.suma_eur)}
                {d.belezhka ? ` · ${d.belezhka}` : ""}
              </li>
            ))}
          </ul>
        ) : null}
        <Dvizhenie id={a.id} vid="izplashtane" dnes={dnes} />
        <Dvizhenie id={a.id} vid="nachislenie" dnes={dnes} />
        <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
          <p className="text-sm font-semibold">👥 Екипът</p>
          <p className="text-xs text-amber-300">
            ⚠️ Сумата от екипа се смята на живо. Смениш ли процента или преместиш човека, тя се променя и за старите сделки. Ако вече начисленото трябва да остане, първо го впиши с „➕ Начисление“.
          </p>
          <Nadreden id={a.id} sega={a.nadreden_id} izbor={izbor} />
          <ProcentEkip id={a.id} procent={a.procent_ekip} />
          <p className="text-xs text-[var(--color-text-tertiary)]">
            {a.nadreden_id && a.nadreden_ot ? `Под ${nadreden ?? "друг профил"} от ${dataSofia(a.nadreden_ot)}. Броят се само клиенти, записани след тази дата. ` : ""}
            {a.procent_ekip ? `Взима ${procentTekst(a.procent_ekip)} % от сделките на хората директно под него.` : "Без процент от екипа не се смята нищо."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Prevklyuchi id={a.id} kakvo="enabled" sega={a.enabled} />
          <Prevklyuchi id={a.id} kakvo="test" sega={a.test} />
          <NovaParola id={a.id} />
        </div>
        {a.email ? <p className="text-xs text-[var(--color-text-tertiary)]">Имейл: {a.email}</p> : null}
      </div>
    </details>
  );
}

/** /admin/afiliati: кой какво е довел, колко му дължим и изплащанията. Само за Ивайло. */
export default async function AfiliatiPage() {
  try {
    await requireAdmin();
  } catch {
    notFound();
  }
  const sb = createServiceClient();
  const [r, pregled, vaprosi, pokani] = await Promise.all([
    allRows<Red>((from, to) => sb.from("afiliati").select("id, full_name, phone, email, city, enabled, test, last_seen_at, created_at, nadreden_id, nadreden_ot, procent_ekip").order("created_at", { ascending: false }).order("id").range(from, to)),
    zarediPregled(null).catch((e) => {
      console.error("[admin/afiliati]", e);
      return null;
    }),
    vaprosiZaAdmina(),
    pokaniZaReshenie().catch(() => null),
  ]);
  const redove = r.rows.map((a) => ({ a, p: pregled?.get(a.id) ?? PRAZEN })).sort((x, y) => Number(x.a.test) - Number(y.a.test));
  const zaIzplashtane = redove.filter((x) => !x.a.test).reduce((s, x) => s + x.p.smetka.zaIzplashtane, 0);
  const dnes = dnesSofia();
  const imena = new Map(r.rows.map((a) => [a.id, a.full_name]));
  const vrazki = new Map(r.rows.map((a) => [a.id, a.nadreden_id]));
  // Сегашният надреден остава в списъка и да е спрян: иначе друг запис би го махнал тихо.
  const izborZa = (a: Red) => r.rows.filter((n) => n.id === a.nadreden_id || !greshkaNadreden(a.id, n, vrazki)).map((n) => ({ id: n.id, ime: `${n.full_name}${n.city ? ` (${n.city})` : ""}` }));
  return (
    <div className="cc-content space-y-4">
      <header>
        <p className="hud">Пари</p>
        <h1 className="cc-title">🤝 Афилиейти</h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Страницата им е{" "}
          <Link href="/afiliat" className="text-[var(--color-accent-cyan)] underline">
            promarketing.pw/afiliat
          </Link>
          . Сумата в картона е с ДДС, комисионната се смята без ДДС. Общо за изплащане: <b>{evro(zaIzplashtane)}</b>
        </p>
      </header>
      {vaprosi.chakashti.length > 0 ? <VaprosiPomoshtnik v={vaprosi} /> : null}
      <EkipPokani pokani={pokani} imena={imena} />
      {pregled && !r.error && redove.length > 0 ? (
        <Pazi chast="Афилиейтите по препоръки">
          {() => (
            <LentiPanel
              ime="afiliati"
              smetni={() =>
                afiliatiKlasaciya(
                  redove.filter((x) => !x.a.test).map(({ a, p }) => ({ id: a.id, ime: a.full_name, zapisani: p.klienti.length, zatvoreni: p.klienti.filter((k) => k.status === "zatvoren").length, zaIzplashtane: p.smetka.zaIzplashtane })),
                )
              }
              prazno="Когато някой стане афилиейт, ще се види тук"
            />
          )}
        </Pazi>
      ) : null}
      {r.error || !pregled ? (
        <p className="cc-panel p-4 text-sm text-rose-300">Данните не се заредиха. Ако миграцията 20261230120000_afiliat_ekip.sql още не е пусната, колоните за екипа ги няма.</p>
      ) : redove.length === 0 ? (
        <p className="cc-panel p-4 text-sm">Още няма афилиейти.</p>
      ) : (
        redove.map(({ a, p }) => <AfiliatRed key={a.id} a={a} p={p} dnes={dnes} nadreden={a.nadreden_id ? (imena.get(a.nadreden_id) ?? null) : null} izbor={izborZa(a)} />)
      )}
      {vaprosi.chakashti.length > 0 ? null : <VaprosiPomoshtnik v={vaprosi} />}
    </div>
  );
}
