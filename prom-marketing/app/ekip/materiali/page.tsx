import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { canSee, homeFor } from "@/lib/team/roles";
import { materialsFor } from "@/lib/team/materials";
import { CLIENT_LINKS, REKLAMI_ZA_PREGLED, SYSTEM_GUIDE, VIDEO_OTZIVI_GOTOVI, VIDEO_OTZIVI_IDVAT } from "@/lib/team/klient-materiali";
import { OTZIVI, redSChisla } from "@/lib/site/otzivi";
import { OTZIVI_KARTI } from "@/lib/site/otzivi-karti";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { MaterialsList } from "@/components/ekip/MaterialsList";
import { ClientLinks } from "@/components/ekip/ClientLinks";
import { VideoFeedback } from "@/components/ekip/VideoFeedback";
import { FollowUpLibrary } from "@/components/ekip/FollowUpLibrary";
import { ZatoplyaneDobavi, ZatoplyaneSpisak } from "@/components/ekip/Zatoplyane";
import { EK_H2 } from "@/components/ekip/ui";
import { ekipVideoUrl, obuchenieVideoUrl } from "@/lib/team/obuchenie-video";
import { loadZatoplyane } from "@/lib/team/ekip-linkove";
import { pravoNa } from "@/lib/team/prava";
import { vizhdaZatoplyane } from "@/lib/team/zatoplyane-rules";
import { nalichniKlipove } from "@/lib/site/otzivi-sreshti-media";
import { OtziviSreshti } from "@/components/ekip/OtziviSreshti";
import { OtziviKarti } from "@/components/ekip/OtziviKarti";

export const dynamic = "force-dynamic";

/**
 * „Материали“ — как работи системата, какво се праща на клиента преди срещата
 * (видеата, уебинарът, портфолиото), отзивите на доволните клиенти, предложения
 * за нови видеа и обучението по роля (PDF за телефона, HTML за екрана).
 */
export default async function MaterialiPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "materiali")) redirect(homeFor(actor.member));
  // 🔥 Затоплящите материали — само екипът по продажбите (сетър, клоузър, мениджър, Ивайло).
  const zatoplyane = vizhdaZatoplyane(actor);

  const [nav, videoUrl, videoOtzivi, zatoplyashti, otziviSreshti] = await Promise.all([
    ekipNav(actor),
    obuchenieVideoUrl(),
    // готовите видео отзиви: линк за гледане + линк за сваляне; файл, който го няма в бъкета, не се показва
    Promise.all(
      VIDEO_OTZIVI_GOTOVI.map(async (v) => ({
        ...v,
        failove: (
          await Promise.all(
            v.failove.map(async (f) => ({ ...f, play: await ekipVideoUrl(f.path), down: await ekipVideoUrl(f.path, f.ime) })),
          )
        ).filter((f) => f.play),
      })),
    ).then((l) => l.filter((v) => v.failove.length > 0)),
    zatoplyane ? loadZatoplyane() : Promise.resolve([]),
    // 🎬 отзивите от срещите: едно четене на папката в бъкета; клип без файл не се показва
    nalichniKlipove(),
  ]);
  const role = actor.kind === "owner" ? "owner" : actor.member.role;
  const member = actor.kind === "owner" ? { role: "owner" as const, permissions: null } : actor.member;
  const { mine, other } = materialsFor(role, (m) => canSee(member, m));
  const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-4";

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="materiali" unread={nav.unread} />
      <main className="space-y-6 px-4 py-4">
        {/* ⭐ Отзиви по възражение (27.12.2026): текстови цитати. Първи в страницата, защото „Затоплящи“ отдолу е дълъг списък. */}
        <section id="otzivi-karti" className="scroll-mt-20 space-y-3 rounded-2xl border border-yellow-400/35 bg-yellow-500/[0.05] p-4">
          <div>
            <h2 className={EK_H2}>⭐ Отзиви по възражение</h2>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              Натисни това, което човекът ти каза, и копирай отзива за Viber. Думите са истински, без име, фирма и град.
            </p>
            <p className="mt-2 text-xs text-amber-100">
              ⚠️ Пращат се лично на човек, с когото говорим. За реклама или мрежите: само след „да“ от клиента, пита Ивайло.
            </p>
          </div>
          <OtziviKarti karti={OTZIVI_KARTI} />
        </section>

        {/* 🔥 Затоплящи материали (07.12.2026, оперативката): линковете за follow-up на едно място, едно докосване до копиране.
            Същият списък е в картата на човека — бутон „🔥 Затопли“. */}
        {zatoplyane && (
          <section id="zatoplyane" className="scroll-mt-20 space-y-3 rounded-2xl border border-orange-400/35 bg-orange-500/[0.06] p-4">
            <div>
              <h2 className={EK_H2}>🔥 Затоплящи материали · за follow-up</h2>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                Не се яви, не вдига, „ще помисля“: между обажданията пращаш нещо за гледане. Копираш линка или линка с готово съобщение и го пускаш във Viber. Същият списък е в картата на човека, бутон „🔥 Затопли“.
              </p>
            </div>
            <ZatoplyaneSpisak linkove={zatoplyashti} mozheDaSkriva={pravoNa(actor, "zatoplyane_skrii") === null} />
            <ZatoplyaneDobavi />
          </section>
        )}

        {/* Follow-up (05.12.2026, по молба на Тео и Даниел в групата): човекът каза X → пращаш материала за X. */}
        <section className="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.06] p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">📬 Follow-up · какво пращаш след разговор без „да“</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Един материал за ЕДИН проблем: този, който човекът каза с неговите думи. Пишеш името му, копираш съобщението (линкът и подписът са вътре) и пращаш. PDF-ите са за телефона и са без цени.
          </p>
          <a
            href="/ekip/dok/follow-up"
            target="_blank"
            className="mt-3 inline-block rounded-xl border border-emerald-300/50 px-3 py-2 text-sm font-semibold text-emerald-100 hover:border-emerald-200"
          >
            🗺 Картата: правилата и графикът ден 0 → 21 →
          </a>
          <div className="mt-4">
            <FollowUpLibrary />
          </div>
        </section>

        {/* B2B процесът (02.12.2026, срещата с RevStream): два разговора + видео демо. Без цени — тях ги казва Ивайло. */}
        <section className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.06] p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🏢 Продажби на фирми (B2B)</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Разговор 1 само с въпроси (болката в евро) → видео демо 4–5 мин → разговор 2 с решението. ТОП болките на фирмите, въпросите, възраженията и записите за слушане.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href="/ekip/dok/b2b-proces"
              target="_blank"
              className="inline-block rounded-xl border border-amber-300/50 px-3 py-2 text-sm font-semibold text-amber-100 hover:border-amber-200"
            >
              📄 Процесът за фирми →
            </a>
            {/* 07.12.2026: скриптовете за фирми (сетър + клоузър) — същите PDF-и като в „📚 Обучение“ отдолу. */}
            <a
              href="/materiali/skript-seter-firmi.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-block rounded-xl border border-amber-300/30 px-3 py-2 text-sm font-semibold text-amber-100/90 hover:border-amber-200"
            >
              📞 Скриптът на сетъра →
            </a>
            <a
              href="/materiali/skript-kloozar-firmi.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-block rounded-xl border border-amber-300/30 px-3 py-2 text-sm font-semibold text-amber-100/90 hover:border-amber-200"
            >
              🤝 Скриптът на клоузъра →
            </a>
          </div>
        </section>

        <section className={card}>
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🧭 Как работи системата · за 5 минути</h2>
          {videoUrl && (
            <div className="mt-3">
              <video controls preload="metadata" playsInline src={videoUrl} className="aspect-video w-full rounded-xl border border-white/10 bg-black" />
              <p className="mt-1.5 text-xs text-[var(--color-text-tertiary)]">
                🎬 Цялата система за 4 минути — кое къде е и какво се натиска. 🤖 Гласът е генериран с AI, екраните са истински.
              </p>
            </div>
          )}
          <div className="mt-2 space-y-2">
            {SYSTEM_GUIDE.map((s) => (
              <details key={s.title} className="rounded-xl border border-white/10 px-3 py-2">
                <summary className="cursor-pointer text-sm font-semibold">{s.title}</summary>
                <dl className="mt-2 space-y-1.5 text-sm">
                  {s.items.map(([k, v]) => (
                    <div key={k}>
                      <dt className="font-semibold">{k}</dt>
                      <dd className="text-[var(--color-text-secondary)]">{v}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-violet-400/30 bg-violet-500/[0.06] p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🎓 Академията — какво точно продаваш</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Всички курсове от програмата са отключени за теб. Регистрирай се в{" "}
            <a href="https://akademia.ivailopetev.com" target="_blank" rel="noreferrer" className="font-semibold text-violet-200 underline">
              akademia.ivailopetev.com
            </a>{" "}
            със същия имейл, с който влизаш тук — курсовете се отварят сами. Изгледай поне „Започни оттук“ и основите, за да говориш с клиента от първо лице.
          </p>
        </section>

        <section className={card}>
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🎬 Какво пращаш на клиента</h2>
          <p className="mt-1 mb-3 text-xs text-[var(--color-text-secondary)]">
            Видеата преди срещата са тези, които Георги праща досега: човек, който е гледал видеото, идва подготвен и по-често идва изобщо.
          </p>
          <ClientLinks links={CLIENT_LINKS} />
        </section>

        <section className="rounded-2xl border border-sky-400/30 bg-sky-500/[0.06] p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">{REKLAMI_ZA_PREGLED.title}</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{REKLAMI_ZA_PREGLED.about}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {REKLAMI_ZA_PREGLED.linkove.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-semibold underline-offset-2 hover:underline"
              >
                {l.title}
              </a>
            ))}
          </div>
        </section>

        <section className={card}>
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">⭐ Отзиви на доволни клиенти</h2>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
            Истински съобщения от клиенти (снимки, без имена — така стоят и на сайта). Можеш да ги пратиш като снимка или с линка към „Успехи и отзиви“. {redSChisla()}.
          </p>
          {videoOtzivi.map((v) => (
            <div key={v.id} className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.04] p-3">
              <p className="text-sm font-semibold">🎥 Видео отзив · {v.etiket}</p>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                <span className="font-semibold text-emerald-200">Кога: </span>
                {v.koga}
              </p>
              <div className="mt-3 flex flex-wrap items-start gap-3">
                {v.failove.map((f) => (
                  <div key={f.path} className={f.format === "9:16" ? "w-[200px] shrink-0" : "min-w-[260px] flex-1"}>
                    <video
                      controls
                      preload="metadata"
                      playsInline
                      src={f.play ?? undefined}
                      className={`w-full rounded-lg border border-white/10 bg-black ${f.format === "9:16" ? "aspect-[9/16]" : "aspect-video"}`}
                    />
                    <p className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--color-text-tertiary)]">
                      <span>{f.format} · {f.opisanie}</span>
                      {f.down && (
                        <a href={f.down} className="font-semibold text-emerald-200 underline">
                          ⬇️ Свали
                        </a>
                      )}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs font-semibold">На какво да стъпиш в разговора:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[var(--color-text-secondary)]">
                {v.citati.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          ))}
          <ul className="mt-3 space-y-3">
            {OTZIVI.map((o) => (
              <li key={o.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <a href={o.snimka.src} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.snimka.src} alt={o.text} width={o.snimka.width} height={o.snimka.height} className="h-auto w-full rounded-lg border border-white/10" loading="lazy" />
                </a>
                <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
                  {o.etiket} · {o.kanal} · {o.data}
                </p>
              </li>
            ))}
          </ul>
          {VIDEO_OTZIVI_IDVAT.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/5 p-3 text-xs text-[var(--color-text-secondary)]">
            <p className="font-semibold text-amber-200">🎥 Идват видео отзиви</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {VIDEO_OTZIVI_IDVAT.map((v) => (
                <li key={v.etiket}>
                  {v.etiket} — {v.status}
                </li>
              ))}
            </ul>
            <p className="mt-1">Качват се тук, щом клиентът одобри версията. Дотогава не се пращат.</p>
          </div>
          )}
        </section>

        {/* 🎬 Отзиви от срещите (15.12.2026): клиповете без име и лице. Един клип, група или всички, с линк или с готово съобщение. */}
        <section id="otzivi-sreshti" className="scroll-mt-20 space-y-3 rounded-2xl border border-rose-400/30 bg-rose-500/[0.05] p-4">
          <div>
            <h2 className={EK_H2}>🎬 Отзиви от срещите · без име и лице</h2>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              Кратки клипове от записи на срещи. На екрана е само Ивайло, гласът на човека е променен, няма име, фирма и град. Пращаш един клип, група или всички наведнъж.
            </p>
            <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
              ⚠️ Пращат се лично на човек, с когото говорим. За реклама или публикуване в мрежите: само след „да“ от клиента, пита Ивайло.
            </p>
          </div>
          <OtziviSreshti klipove={otziviSreshti} />
        </section>

        <section className={card}>
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">💡 Предложи корекция или ново видео</h2>
          <p className="mt-1 mb-3 text-xs text-[var(--color-text-secondary)]">
            Изгледай видеата преди срещата. Ако нещо трябва да се промени или липсва видео, което би помогнало на клиентите, напиши го тук. Отива направо при Ивайло.
          </p>
          <VideoFeedback videos={CLIENT_LINKS.map((l) => l.title.replace(/^\S+\s/, ""))} />
        </section>

        <MaterialsList title="📚 Обучение за теб" items={mine} />
        {other.length > 0 && <MaterialsList title="📖 За останалите роли — ако ти е любопитно как работят другите" items={other} muted />}
      </main>
    </div>
  );
}
