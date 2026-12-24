import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { isKonsultant } from "@/lib/team/types";
import { seesAnyMoney } from "@/lib/team/manager-rules";
import { pravoNa } from "@/lib/team/prava";
import { noteViewerOf } from "@/lib/team/sreshti";
import { loadKarton } from "@/lib/team/karton";
import { kolkoDaPokazhe, vremevaLinia, type KartonViewer } from "@/lib/team/karton-rules";
import { etapLabel } from "@/lib/team/etapi";
import { fmtSofia } from "@/lib/team/time";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyPhone } from "@/components/ekip/CopyPhone";
import { ProduktChip } from "@/components/ekip/ProduktChip";
import { KartonLinia } from "@/components/ekip/KartonLinia";
import { KartonDemota } from "@/components/ekip/KartonDemota";
import { EK_CARD, EK_H2, ekBadge } from "@/components/ekip/ui";
import { ZapisiRazgovori } from "@/components/ekip/ZapisiRazgovori";
import { zapisiZaKontakt } from "@/lib/team/razgovor-zapis";
import { isoToSofiaLocal } from "@/lib/team/time";
import { zayavkiZaKontakt } from "@/lib/demo/zayavki";
import { demoUrl } from "@/lib/demo/registar";
import { imeilOk } from "@/lib/demo/demo-imeil-rules";
import { DemoZayavki, type ZayavkaKarton } from "@/components/ekip/DemoZayavki";
import { eSamoNapomnyane } from "@/lib/team/prava";
import { ZatvoriKarton } from "@/components/ekip/ZatvoriKarton";
import { ZatvorenKarta } from "@/components/ekip/ZatvorenKarta";

export const dynamic = "force-dynamic";

const datum = (iso: string) => new Date(iso).toLocaleDateString("bg-BG", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" });

/**
 * Картонът на лийда (15.12.2026, Ивайло: „като се цъкне на дадена среща от миналото да се
 * вижда всичко какво се е случило с този лийд… поне 3 месеца назад и дори от началото“).
 * Кой е, откъде и кога е дошъл, чий е, демотата му и цялата история по дни — записите от
 * картона и срещите заедно. Вижда се от всеки с „Лийдове“; консултантът само чете и без суми;
 * личните хора и срещи на Ивайло остават само негови. Адресът /ekip/liid/[id] е постоянен —
 * към него сочат календарът, „Лийдове“, „Демота“ и проследимостта на числата.
 */
export default async function LiidKartonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ n?: string; demo?: string; b?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "liidove")) redirect(homeFor(actor.member));
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const viewer: KartonViewer = actor.kind === "owner" ? { kind: "owner" } : { kind: "member", pari: seesAnyMoney({ kind: "member", member: actor.member }) };
  const limit = kolkoDaPokazhe(sp.n);
  const [nav, k, zapisi, zayavki] = await Promise.all([
    ekipNav(actor),
    loadKarton(id, viewer, limit),
    // 🎙 Записите от разговорите (15.12.2026); без таблицата — празно, нищо не гърми.
    zapisiZaKontakt(id, actor.kind === "owner" ? { kind: "owner" } : { kind: "member", member: actor.member }).catch(() => ({ redove: [], ima: false })),
    // 🎁 Поръчките за демо (17.12.2026); без таблицата — празно.
    zayavkiZaKontakt(id).catch(() => []),
  ]);
  if (!k) notFound();

  const samoChete = actor.kind === "member" && isKonsultant(actor.member);
  const canNote = !samoChete && pravoNa(actor, "sreshta") === null;
  const now = new Date();
  const redove = vremevaLinia(k.akt, k.sreshti);
  const oshte = k.aktObshto > limit;
  // ✅ Затворен (18.12.2026, Сезер): същите права като „🏆 Спечелен“ (salesAction / canTouchContact) —
  // Ивайло или собственикът на картона; консултантът и „само напомняния“ — не.
  const mozheZatvori = k.stage !== "won" && !samoChete && !eSamoNapomnyane(actor) && (actor.kind === "owner" || k.ownerId === actor.member.id);
  const vodeshtZaZatvaryane = k.owner ?? [...k.sreshti].find((s) => !!s.closer)?.closer ?? null;
  const predstoyashta = [...k.sreshti].reverse().find((s) => new Date(s.at).getTime() > now.getTime() && (s.status === "accepted" || s.status === "pending"));
  const btn = "inline-flex min-h-10 items-center rounded-xl border px-3.5 py-2 text-sm font-semibold";
  // 🎁 Поръчка на демо: ?demo=1&b=<срещата> отваря формата със записа на тази среща.
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
  const otSreshta = sp.b ? k.sreshti.find((s) => s.id === sp.b) ?? null : null;
  const zapisUrl = otSreshta?.recording ?? k.sreshti.find((s) => !!s.recording)?.recording ?? null;
  const zayavkiKarton: ZayavkaKarton[] = zayavki.map((z) => ({
    id: z.id,
    vid: z.vid,
    popravka_na: z.popravka_na,
    status: z.status,
    poruchal_ime: z.poruchal_ime,
    created_at: z.created_at,
    vzeta_at: z.vzeta_at,
    zadanie: z.zadanie,
    belezhka: z.belezhka,
    saobshtenie_klient: z.saobshtenie_klient,
    tema: z.tema,
    url: z.status === "gotovo" && z.demo_path ? demoUrl({ path: z.demo_path, contactId: k.id }, site) : null,
  }));

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="liidove" unread={nav.unread} />
      <main className="space-y-4 px-4 py-4">
        <p className="text-xs">
          <Link href="/ekip/liidove" className="text-[var(--color-text-tertiary)] underline">
            ← Всички лийдове
          </Link>
        </p>

        <section className={EK_CARD}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold leading-tight break-words">{k.name}</h1>
              {(k.company || k.business) && <p className="text-sm text-[var(--color-text-secondary)]">{[k.company, k.business].filter(Boolean).join(" · ")}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={ekBadge(k.stage === "won" ? "emerald" : k.stage === "lost" ? "rose" : "cyan")}>{etapLabel(k.stage)}</span>
              <ProduktChip produkt={k.produkt} small />
            </div>
          </div>

          <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Телефон</dt>
              <dd>
                {k.phone ? (
                  <>
                    <a href={`tel:${k.phone}`} className="font-semibold tabular-nums text-[var(--color-accent-cyan)]">
                      {k.phone}
                    </a>
                    <CopyPhone phone={k.phone} className="ml-1.5" />
                  </>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Имейл</dt>
              <dd className="break-all">{k.email ? <a href={`mailto:${k.email}`} className="text-[var(--color-accent-cyan)]">{k.email}</a> : "—"}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Откъде дойде</dt>
              <dd>
                {k.source} · {datum(k.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Чий е</dt>
              <dd>
                {k.bukval ? `букна ${k.bukval} · ` : ""}
                {k.owner ? `води ${k.owner}` : "при Ивайло / ничий"}
                {k.setter ? ` · звъни ${k.setter}` : ""}
              </dd>
            </div>
            {k.nextFollowup && (
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Следващ контакт</dt>
                <dd>{fmtSofia(k.nextFollowup)}</dd>
              </div>
            )}
            {predstoyashta && (
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Предстояща среща</dt>
                <dd>
                  <a href={`#b-${predstoyashta.id}`} className="text-[var(--color-accent-cyan)] underline">
                    {fmtSofia(predstoyashta.at)} · води {predstoyashta.closer ?? "Ивайло"}
                  </a>
                </dd>
              </div>
            )}
            {k.dealValue ? (
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Сделка</dt>
                <dd>{k.dealValue.toLocaleString("bg-BG")} €</dd>
              </div>
            ) : null}
          </dl>

          {k.stage !== "won" && !mozheZatvori && !samoChete && (
            <p className="mt-3 text-xs text-[var(--color-text-tertiary)]">
              Затваря го водещият срещата{vodeshtZaZatvaryane ? ` (${vodeshtZaZatvaryane})` : ""} — от „Как мина?“ или оттук.
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            {mozheZatvori && <ZatvoriKarton contactId={k.id} dealValue={k.dealValue} />}
            {k.phone && (
              <a href={`tel:${k.phone}`} className={`${btn} border-emerald-400/60 bg-emerald-500/15 text-emerald-100`}>
                📞 Обади се
              </a>
            )}
            {!samoChete && allowed(actor, "zvanene") && k.phone && (
              <Link href={`/ekip?k=${k.id}`} className={`${btn} border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)]`}>
                Отвори в Звънене →
              </Link>
            )}
            {!samoChete && allowed(actor, "dogovori") && (
              <Link href={`/ekip/dogovori?contact=${k.id}`} className={`${btn} border-white/20 text-[var(--color-text-secondary)]`}>
                Договор
              </Link>
            )}
          </div>
        </section>

        {k.zatvoren && <ZatvorenKarta z={k.zatvoren} bukval={k.bukval} />}

        <section id="demo" className={`${EK_CARD} scroll-mt-20`}>
          <h2 className={EK_H2}>🎁 Демо{k.demota.length > 0 ? ` · ${k.demota.length}` : ""}</h2>
          <p className="mb-2 mt-1 text-xs text-[var(--color-text-tertiary)]">
            {samoChete
              ? "Личните демота на човека и поръчките за нови."
              : "След срещата поръчай демо тук. Claude го прави и ти пише, щом е готово. Личният линк брои всяко отваряне. Щом го пратиш, отбележи „📤 Пратих демото“."}
          </p>
          {k.demota.length > 0 && <KartonDemota contactId={k.id} demota={k.demota} mozhe={!samoChete} />}
          <div className={k.demota.length > 0 ? "mt-3" : ""}>
            <DemoZayavki
              contactId={k.id}
              zayavki={zayavkiKarton}
              demota={k.demota.map((d) => ({ path: d.path, tema: d.tema }))}
              mozhe={!samoChete}
              bookingId={otSreshta?.id ?? null}
              zapisUrl={zapisUrl}
              vtori={predstoyashta ? isoToSofiaLocal(predstoyashta.at) : null}
              otvorena={sp.demo === "1"}
              imeil={imeilOk(k.email) ? k.email : null}
              ime={k.company?.trim() || k.name}
            />
          </div>
        </section>

        {zapisi.redove.length > 0 && (
          <section className={EK_CARD}>
            <h2 className={EK_H2}>🎙 Записи от разговорите · {zapisi.redove.length}</h2>
            <div className="mt-2">
              <ZapisiRazgovori zapisi={zapisi.redove} chuva={zapisi.redove.some((z) => !!z.url)} />
            </div>
          </section>
        )}

        <section className={EK_CARD}>
          <h2 className={EK_H2}>🕓 Цялата история · {k.aktVidimi} записа · {k.sreshti.length} срещи</h2>
          <p className="mb-3 mt-1 text-xs text-[var(--color-text-tertiary)]">
            Всичко с човека от първия ден: обаждания, бележки, срещи с изхода, оферти, писма, демота, смени на етапа. Най-новото горе.
          </p>
          <KartonLinia redove={redove} now={now} canNote={canNote} noteViewer={noteViewerOf(actor)} />
          {oshte && (
            <p className="mt-4 text-center text-sm">
              <Link href={`/ekip/liid/${k.id}?n=${limit + 100}`} className="text-[var(--color-accent-cyan)] underline" scroll={false}>
                Покажи още ({k.aktObshto - limit} по-стари записа)
              </Link>
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
