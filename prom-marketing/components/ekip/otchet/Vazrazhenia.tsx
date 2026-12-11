import Link from "next/link";
import { denLabel, type Klasacia, type SravnenieRed, type SurovTekst, type VazrBlok, type VazrMesec } from "@/lib/team/otchet-rules";
import { EK_CARD } from "@/components/ekip/ui";
import { TB, num, signed } from "@/components/ekip/dashboard/format";
import { SecHead } from "@/components/ekip/dashboard/Tip";
import { chip, lnk, type OtchetNav } from "./nav";

const SAMO_OBOBSHTENO = "Текстовете виждат само авторът и мениджърът. Тук е обобщението за целия екип, без имена.";

/** Изборът на човек: „Целият екип“ + хората, чиито текстове гледащият вижда. */
function Izbor({ izbor, izbran, param, nav, q }: { izbor: Array<{ key: string; name: string }>; izbran: string | null; param: string; nav: OtchetNav; q: Record<string, string | undefined> }) {
  if (izbor.length === 0) return null;
  return (
    <nav aria-label="Чии отчети" className="-mx-4 mb-3 overflow-x-auto px-4">
      <ul className="flex w-max gap-2">
        <li>
          <Link href={lnk(nav, { ...q, [param]: null })} aria-current={izbran === null ? "page" : undefined} className={chip(izbran === null)}>
            Целият екип
          </Link>
        </li>
        {izbor.map((h) => (
          <li key={h.key}>
            <Link href={lnk(nav, { ...q, [param]: h.key })} aria-current={izbran === h.key ? "page" : undefined} className={chip(izbran === h.key)}>
              {h.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function KlasaciaSpisak({ title, k }: { title: string; k: Klasacia }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-[var(--color-text-primary)]">{title}</h3>
      {k.komentari === 0 ? (
        <p className="text-sm text-[var(--color-text-tertiary)]">Нищо записано.</p>
      ) : (
        <ol className="space-y-1">
          {k.redove.map((r) => (
            <li key={r.key} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 text-[var(--color-text-secondary)]">{r.label}</span>
              <span className="shrink-0 font-semibold tabular-nums text-[var(--color-text-primary)]">{num(r.broi)}</span>
            </li>
          ))}
          {k.nekategorizirani > 0 && (
            <li className="flex items-baseline justify-between gap-3 border-t border-white/10 pt-1 text-sm">
              <span className="text-[var(--color-text-tertiary)]">Некатегоризирани</span>
              <span className="shrink-0 tabular-nums text-[var(--color-text-tertiary)]">{num(k.nekategorizirani)}</span>
            </li>
          )}
        </ol>
      )}
    </div>
  );
}

function Surovi({ title, list }: { title: string; list: SurovTekst[] }) {
  if (list.length === 0) return null;
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-[var(--color-text-primary)]">{title}</h3>
      <ul className="space-y-2">
        {list.map((t, i) => (
          <li key={`${t.den}-${t.ime}-${i}`} className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm leading-snug">
            <span className="block text-xs text-[var(--color-text-tertiary)]">
              {denLabel(t.den)} · {t.ime}
            </span>
            <span className="whitespace-pre-line text-[var(--color-text-primary)]">{t.tekst}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** „Възражения и трудности“ за седмицата — за сетърите или за клоузърите. */
export function VazrSedmica({ b, nav, q, param }: { b: VazrBlok; nav: OtchetNav; q: Record<string, string | undefined>; param: "vs" | "vc" }) {
  const koi = b.vid === "setter" ? "сетъри" : "клоузъри";
  return (
    <section className={EK_CARD}>
      <SecHead title={`Възражения и трудности · ${koi}`} sub="По категориите от таблицата на Рей. Един коментар се брои във всяка категория, чиято дума съдържа." />
      <Izbor izbor={b.izbor} izbran={b.izbran} param={param} nav={nav} q={q} />
      <p className="mb-3 text-sm text-[var(--color-text-secondary)]">
        Дни с възражение: <span className="font-semibold text-[var(--color-text-primary)]">{num(b.dniVazr)}</span> · Дни с трудност:{" "}
        <span className="font-semibold text-[var(--color-text-primary)]">{num(b.dniTrud)}</span>
      </p>
      <div className="grid gap-5 md:grid-cols-2">
        <KlasaciaSpisak title="Възражения, от най-честото" k={b.vazr} />
        <KlasaciaSpisak title="Трудности, от най-честото" k={b.trud} />
      </div>
      {b.surovi ? (
        (b.surovi.vazr.length > 0 || b.surovi.trud.length > 0) && (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <Surovi title="Какво са написали за възраженията" list={b.surovi.vazr} />
            <Surovi title="Какво са написали за трудностите" list={b.surovi.trud} />
          </div>
        )
      ) : (
        <p className="mt-4 text-xs text-[var(--color-text-tertiary)]">{SAMO_OBOBSHTENO}</p>
      )}
    </section>
  );
}

function SravnenieTablica({ title, redove, nek }: { title: string; redove: SravnenieRed[]; nek: SravnenieRed }) {
  const vsichki = nek.sega > 0 || nek.predi > 0 ? [...redove, nek] : redove;
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-[var(--color-text-primary)]">{title}</h3>
      {vsichki.length === 0 ? (
        <p className="text-sm text-[var(--color-text-tertiary)]">Нищо записано и в двата месеца.</p>
      ) : (
        <div className={`${TB.wrap} -mx-4 px-4`}>
          <table className={`${TB.table} min-w-[26rem]`}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className={TB.thFirst}>
                  Категория
                </th>
                <th scope="col" className={TB.th}>
                  Този месец
                </th>
                <th scope="col" className={TB.th}>
                  Предишният
                </th>
                <th scope="col" className={TB.th}>
                  Промяна
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {vsichki.map((r) => (
                <tr key={r.key}>
                  <th scope="row" className={`${TB.tdFirst} max-w-[14rem] whitespace-normal font-normal ${r.key === nek.key ? "text-[var(--color-text-tertiary)]" : ""}`}>
                    {r.label}
                  </th>
                  <td className={TB.td}>{num(r.sega)}</td>
                  <td className={TB.td}>{num(r.predi)}</td>
                  <td className={TB.td}>{signed(r.promyana)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** „Възражения и трудности“ за месеца — двата месеца един до друг. */
export function VazrMesecView({ b, nav, q, param }: { b: VazrMesec; nav: OtchetNav; q: Record<string, string | undefined>; param: "vs" | "vc" }) {
  const koi = b.vid === "setter" ? "сетъри" : "клоузъри";
  return (
    <section className={EK_CARD}>
      <SecHead title={`Възражения и трудности · ${koi}`} sub="Този месец срещу предишния, по категориите от таблицата на Рей." />
      <Izbor izbor={b.izbor} izbran={b.izbran} param={param} nav={nav} q={q} />
      <div className={`${TB.wrap} -mx-4 mb-4 px-4`}>
        <table className={`${TB.table} min-w-[22rem] max-w-md`}>
          <thead>
            <tr className="border-b border-white/10">
              <th scope="col" className={TB.thFirst}>
                Дни
              </th>
              <th scope="col" className={TB.th}>
                Този месец
              </th>
              <th scope="col" className={TB.th}>
                Предишният
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            <tr>
              <th scope="row" className={`${TB.tdFirst} font-normal`}>
                С възражение
              </th>
              <td className={TB.td}>{num(b.sega.dniVazr)}</td>
              <td className={TB.td}>{num(b.predi.dniVazr)}</td>
            </tr>
            <tr>
              <th scope="row" className={`${TB.tdFirst} font-normal`}>
                С трудност
              </th>
              <td className={TB.td}>{num(b.sega.dniTrud)}</td>
              <td className={TB.td}>{num(b.predi.dniTrud)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <SravnenieTablica title="Възражения, от най-честото" redove={b.vazr.redove} nek={b.vazr.nekategorizirani} />
        <SravnenieTablica title="Трудности, от най-честото" redove={b.trud.redove} nek={b.trud.nekategorizirani} />
      </div>
      {b.sega.surovi ? (
        (b.sega.surovi.vazr.length > 0 || b.sega.surovi.trud.length > 0) && (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <Surovi title="Възраженията този месец" list={b.sega.surovi.vazr} />
            <Surovi title="Трудностите този месец" list={b.sega.surovi.trud} />
          </div>
        )
      ) : (
        <p className="mt-4 text-xs text-[var(--color-text-tertiary)]">{SAMO_OBOBSHTENO}</p>
      )}
    </section>
  );
}
