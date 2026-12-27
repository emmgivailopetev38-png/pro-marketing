import Link from "next/link";
import { OtvoriPomoshtnika } from "@/components/afiliat/pomoshtnik/OtvoriPomoshtnika";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { Iztegli, SpodeliImeil, SpodeliLink, SpodeliTekst, VzemiLink } from "@/components/afiliat/Spodeli";
import { Baza } from "@/components/targovci/Baza";
import { CEL_PREZENTACIA, linkoveSPrezentacia } from "@/lib/afiliat/baza";
import { DEMOTA, USLUGI } from "@/lib/afiliat/celi";
import { linkUrl } from "@/lib/afiliat/link";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import {
  IMEIL,
  IMEIL_PRAVILA,
  IMEIL_SLED_DA,
  OBUCHENIE,
  OBUCHENIE_SLED_DA,
  OBUCHENIE_S_LINK,
  OBUCHENIE_VAPROS,
  POSTOVE,
  SAOBSHTENIA,
  SAOBSHTENIA_RED,
  SAOBSHTENIA_VAPROS,
  imeilSledDa,
  imeilTekst,
  podSnimka,
  podVideo,
  sLink,
  type Gotov,
} from "@/lib/afiliat/tekstove";
import { OTZIVI } from "@/lib/site/otzivi";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { ANALIZ } from "@/lib/site/targovci";
import { KAT_KLIENT, KAT_TI, VAPROSI_KLIENT, VAPROSI_TI } from "@/lib/site/targovci-vaprosi";

// Отговорите за личния портал на търговеца („Поръчай демо страница“) не важат за профила тук.
const TI = VAPROSI_TI.filter((q) => !/портал/i.test(q.o));
const VIDEA = OTZIVI_VIDEA.filter((v) => v.key !== "neli-kratko");
const TEKST = "whitespace-pre-line break-words text-[14.5px] leading-relaxed text-[var(--v2-muted)]";
const STAPKA = "mb-3 mt-6 text-[16.5px] font-bold leading-snug";
const SAOBSHTENIA_BROI = SAOBSHTENIA_VAPROS.length + SAOBSHTENIA.length;
const OBUCHENIE_BROI = OBUCHENIE_VAPROS.length + OBUCHENIE_SLED_DA.length + OBUCHENIE_S_LINK.length;

export default async function MaterialiPage() {
  const a = await samoVlyazal();
  const linkove = await linkoveSPrezentacia(a.id);
  const kodZa = (cel: string) => linkove.find((l) => l.cel === cel)?.kod ?? null;
  const kodPrezentacia = kodZa(CEL_PREZENTACIA);
  const kod = kodPrezentacia ?? kodZa("/") ?? linkove[0]?.kod ?? null;
  const moyat = kod ? linkUrl(kod) : null;

  const gotovi = (spisak: Gotov[]) => (
    <div className="grid gap-4 md:grid-cols-2">
      {spisak.map((g) => {
        const tekst = moyat || !g.tekst.includes("{LINK}") ? sLink(g.tekst, moyat ?? "") : null;
        return (
          <Karta key={g.id}>
            <p className="mb-2 text-[16px] font-bold">{g.ime}</p>
            <p className={TEKST}>{tekst ?? sLink(g.tekst, "(тук идва твоят линк)")}</p>
            {tekst ? <SpodeliTekst tekst={tekst} /> : null}
          </Karta>
        );
      })}
    </div>
  );

  /** Готовият текст, който върви под свалено видео или снимка от клиент. */
  const podFaila = (tekst: string | null) =>
    tekst ? (
      <div className="mt-4 border-t border-[var(--v2-line)] pt-3">
        <p className="mb-1 text-[13.5px] font-semibold">Текст под него, с твоя линк с презентацията</p>
        <p className={TEKST}>{tekst}</p>
        <SpodeliTekst tekst={tekst} />
      </div>
    ) : null;

  return (
    <>
      <Glava title="📦 Материали" sub="Първо питаш. Има ли интерес, пращаш линка си с презентацията. Който си остави телефона там, се води твой." />
      <OtvoriPomoshtnika kam="saobshtenia">Не знаеш кое съобщение да пратиш? Питай помощника</OtvoriPomoshtnika>

      <nav aria-label="Към раздела" className="flex flex-wrap gap-2">
        {[
          ["#prezentacia", "📊 Линк с презентацията"],
          ["#saobshtenia", "💜 Съобщения"],
          ["#obuchenie", "🎓 AI обучение"],
          ["#postove", "✍️ Постове"],
          ["#imeil", "✉️ Имейл"],
          ["#videa", "🎬 Видеа от клиенти"],
          ["#otzivi", "💬 Какво пишат клиентите"],
          ["#uslugi", "🧩 Услуги"],
          ["#demota", "🎁 Демота"],
          ["#analiz", "🔎 Какво да питаш"],
          ["#vaprosi", "❓ Въпроси и отговори"],
        ].map(([href, ime]) => (
          <a key={href} href={href} className="rounded-full border border-[var(--v2-line)] px-4 py-2.5 text-[14px] font-semibold text-[var(--v2-muted)]">
            {ime}
          </a>
        ))}
      </nav>

      {kodPrezentacia ? (
        <>
          <Podzaglavie id="prezentacia">📊 Твоят линк с презентацията</Podzaglavie>
          <Karta>
            <p className="mb-3 max-w-[70ch] text-[15px] leading-relaxed">
              Човекът вижда какво правим и си оставя телефона. Екипът му звъни и уговаря безплатната консултация. Остави ли си телефона през този линк и още не е говорил с нас, излиза в „Моите клиенти“ като твой. Текстовете долу, които са с линк, вече го носят.
            </p>
            <p className="v2-mono mb-3 break-all text-[15px] text-[var(--v2-cyan-2)]">{linkUrl(kodPrezentacia)}</p>
            <SpodeliLink kod={kodPrezentacia} />
          </Karta>
        </>
      ) : null}

      <Podzaglavie id="saobshtenia">💜 {SAOBSHTENIA_BROI} готови съобщения за Viber и WhatsApp</Podzaglavie>
      <p className="max-w-[70ch] text-[15px] font-semibold leading-relaxed">{SAOBSHTENIA_RED.red}</p>
      <h3 className={STAPKA}>{SAOBSHTENIA_RED.stapka1}</h3>
      {gotovi(SAOBSHTENIA_VAPROS)}
      <h3 className={STAPKA}>{SAOBSHTENIA_RED.stapka2}</h3>
      {gotovi(SAOBSHTENIA)}

      <Podzaglavie id="obuchenie">
        🎓 {OBUCHENIE.zaglavie} · {OBUCHENIE_BROI} готови съобщения
      </Podzaglavie>
      <p className="mb-2 max-w-[70ch] text-[15px] leading-relaxed text-[var(--v2-muted)]">{OBUCHENIE.zaKogo}</p>
      <p className="max-w-[70ch] text-[15px] font-semibold leading-relaxed">{OBUCHENIE.red}</p>
      <h3 className={STAPKA}>{OBUCHENIE.stapka1}</h3>
      {gotovi(OBUCHENIE_VAPROS)}
      <h3 className={STAPKA}>{OBUCHENIE.stapka2}</h3>
      {gotovi(OBUCHENIE_SLED_DA)}
      <h3 className={STAPKA}>{OBUCHENIE.napravo}</h3>
      {gotovi(OBUCHENIE_S_LINK)}

      <Podzaglavie id="postove">✍️ {POSTOVE.length} готови поста за групи</Podzaglavie>
      {gotovi(POSTOVE)}

      <Podzaglavie id="imeil">✉️ Готов имейл до фирма: първо въпрос, после презентацията</Podzaglavie>
      <div className="grid gap-4 md:grid-cols-2">
        <Karta>
          <p className="text-[14px] text-[var(--v2-muted)]">Първо писмо, без линк · Тема</p>
          <p className="mb-3 text-[16px] font-bold leading-snug">{IMEIL.tema}</p>
          <p className={TEKST}>{imeilTekst("", a.full_name)}</p>
          <SpodeliImeil tema={IMEIL.tema} tekst={imeilTekst("", a.full_name)} />
        </Karta>
        <Karta>
          <p className="text-[14px] text-[var(--v2-muted)]">Второ писмо, след „да“ · Тема</p>
          <p className="mb-3 text-[16px] font-bold leading-snug">{IMEIL_SLED_DA.tema}</p>
          <p className={TEKST}>{imeilSledDa(moyat ?? "(тук идва твоят линк)", a.full_name)}</p>
          {moyat ? <SpodeliImeil tema={IMEIL_SLED_DA.tema} tekst={imeilSledDa(moyat, a.full_name)} /> : null}
        </Karta>
        <Karta>
          <p className="mb-2 text-[16px] font-bold">Преди да го пратиш</p>
          <ul className="grid gap-2.5 text-[14.5px] leading-relaxed text-[var(--v2-muted)]">
            {IMEIL_PRAVILA.map((p) => (
              <li key={p} className="flex gap-2.5">
                <span aria-hidden className="font-bold text-[var(--v2-cyan-2)]">
                  ✓
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </Karta>
      </div>

      <Podzaglavie id="videa">🎬 Видеа от доволни клиенти</Podzaglavie>
      <p className="mb-4 max-w-[70ch] text-[15px] leading-relaxed text-[var(--v2-muted)]">
        Сваляш видеото, пращаш го в чата като файл и под него слагаш готовия текст с твоя линк с презентацията. За група или пост вземи линк към самото видео.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {VIDEA.map(({ key, karta }) => (
          <Karta key={key}>
            <video src={karta.video} poster={karta.poster} controls preload="none" playsInline className="mb-3 max-h-[420px] w-full rounded-xl bg-black object-contain" />
            <p className="text-[16px] font-bold">
              {karta.who} · {karta.len}
            </p>
            <p className="text-[14px] text-[var(--v2-muted)]">{karta.role}</p>
            <p className="mt-3 text-[15px] font-semibold leading-relaxed">„{karta.quote}“</p>
            <p className="my-3 text-[14.5px] leading-relaxed text-[var(--v2-muted)]">{karta.rezultat}</p>
            <div className="mb-3 flex flex-wrap gap-2">
              <Iztegli src={karta.video} ime={`otziv-${key}.mp4`} nadpis="⬇️ Свали видеото" />
            </div>
            <VzemiLink cel={`/otzivi#${karta.id}`} kod={kodZa(`/otzivi#${karta.id}`)} />
            {podFaila(moyat ? podVideo(key, moyat) : null)}
          </Karta>
        ))}
      </div>

      <Podzaglavie id="otzivi">💬 Какво пишат клиентите</Podzaglavie>
      <p className="mb-4 max-w-[70ch] text-[15px] leading-relaxed text-[var(--v2-muted)]">Истински съобщения от клиенти, със закрити имена. Сваляш снимката, пращаш я и под нея слагаш текста с твоя линк с презентацията.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {OTZIVI.map((o) => (
          <Karta key={o.id}>
            <a href={o.snimka.src} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o.snimka.src} alt={o.text} width={o.snimka.width} height={o.snimka.height} loading="lazy" className="h-auto w-full rounded-xl border border-[var(--v2-line)]" />
            </a>
            <p className="mt-3 text-[14px] text-[var(--v2-muted)]">
              {o.etiket} · {o.kanal} · {o.data}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Iztegli src={o.snimka.src} ime={`otziv-${o.id}.${o.snimka.src.split(".").pop()}`} nadpis="⬇️ Свали снимката" />
            </div>
            {podFaila(moyat ? podSnimka(o.etiket, moyat) : null)}
          </Karta>
        ))}
      </div>

      <Podzaglavie id="uslugi">🧩 Страници с услуги</Podzaglavie>
      <p className="mb-3 text-[15.5px] leading-relaxed text-[var(--v2-muted)]">Пита ли те човек за определена услуга, прати му страницата ѝ с твоя личен линк. Остави ли телефона си там, води се твой клиент.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {USLUGI.map((u) => (
          <Karta key={u.path}>
            <p className="text-[15.5px] font-bold leading-snug">{u.ime}</p>
            <Link href={u.path} target="_blank" className="my-2 inline-block py-1 text-[14.5px] font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              Виж я
            </Link>
            <VzemiLink cel={u.path} kod={kodZa(u.path)} />
          </Karta>
        ))}
      </div>

      <Podzaglavie id="demota">🎁 Демота по бранш</Podzaglavie>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DEMOTA.map((d) => (
          <Karta key={d.path}>
            <p className="text-[15.5px] font-bold leading-snug">{d.ime}</p>
            <Link href={d.path} target="_blank" className="my-2 inline-block py-1 text-[14.5px] font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              Виж го
            </Link>
            <VzemiLink cel={d.path} kod={kodZa(d.path)} />
          </Karta>
        ))}
      </div>

      <Podzaglavie id="analiz">🔎 Какво да питаш собственика</Podzaglavie>
      <div className="grid gap-3 md:grid-cols-2">
        {ANALIZ.map((x, i) => (
          <Karta key={x.pitai}>
            <p className="text-[15.5px] font-bold leading-snug">
              {i + 1}. „{x.pitai}“
            </p>
            <p className="mt-2 text-[14px] text-[var(--v2-muted)]">Знакът: {x.znak}</p>
            <p className="mt-1 text-[14.5px] font-semibold" style={{ color: "var(--v2-mint)" }}>
              → {x.predlagash}
            </p>
          </Karta>
        ))}
      </div>

      <Podzaglavie id="vaprosi">❓ Въпроси и отговори</Podzaglavie>
      <Baza ti={TI} klient={VAPROSI_KLIENT} katTi={KAT_TI} katKlient={KAT_KLIENT} />
    </>
  );
}
