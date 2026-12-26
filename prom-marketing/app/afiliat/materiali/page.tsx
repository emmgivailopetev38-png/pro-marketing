import Link from "next/link";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { SpodeliImeil, SpodeliTekst, VzemiLink } from "@/components/afiliat/Spodeli";
import { Baza } from "@/components/targovci/Baza";
import { linkoveNa } from "@/lib/afiliat/baza";
import { DEMOTA } from "@/lib/afiliat/celi";
import { linkUrl } from "@/lib/afiliat/link";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { IMEIL, IMEIL_PRAVILA, POSTOVE, SAOBSHTENIA, imeilTekst, sLink, type Gotov } from "@/lib/afiliat/tekstove";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { ANALIZ } from "@/lib/site/targovci";
import { KAT_KLIENT, KAT_TI, VAPROSI_KLIENT, VAPROSI_TI } from "@/lib/site/targovci-vaprosi";

// Отговорите за личния портал на търговеца („Поръчай демо страница“) не важат за профила тук.
const TI = VAPROSI_TI.filter((q) => !/портал/i.test(q.o));

export default async function MaterialiPage() {
  const a = await samoVlyazal();
  const linkove = await linkoveNa(a.id);
  const kodZa = (cel: string) => linkove.find((l) => l.cel === cel)?.kod ?? null;
  const kod = kodZa("/booking") ?? kodZa("/") ?? linkove[0]?.kod ?? null;
  const moyat = kod ? linkUrl(kod) : null;

  const gotovi = (spisak: Gotov[]) => (
    <div className="grid gap-4 md:grid-cols-2">
      {spisak.map((g) => {
        const tekst = moyat ? sLink(g.tekst, moyat) : null;
        return (
          <Karta key={g.id}>
            <p className="mb-2 text-[16px] font-bold">{g.ime}</p>
            <p className="whitespace-pre-line break-words text-[14.5px] leading-relaxed text-[var(--v2-muted)]">{tekst ?? sLink(g.tekst, "(тук идва твоят линк)")}</p>
            {tekst ? <SpodeliTekst tekst={tekst} /> : null}
          </Karta>
        );
      })}
    </div>
  );

  return (
    <>
      <Glava title="📦 Материали" sub="Всичко тук носи твоя линк. Копираш, пускаш и който се запише, се води твой." />

      <nav aria-label="Към раздела" className="flex flex-wrap gap-2">
        {[
          ["#postove", "✍️ Постове"],
          ["#saobshtenia", "💜 Съобщения"],
          ["#imeil", "✉️ Имейл"],
          ["#videa", "🎬 Видеа"],
          ["#demota", "🎁 Демота"],
          ["#analiz", "🔎 Какво да питаш"],
          ["#vaprosi", "❓ Въпроси и отговори"],
        ].map(([href, ime]) => (
          <a key={href} href={href} className="rounded-full border border-[var(--v2-line)] px-4 py-2.5 text-[14px] font-semibold text-[var(--v2-muted)]">
            {ime}
          </a>
        ))}
      </nav>

      {kodZa("/booking") ? null : (
        <Karta className="mt-6">
          <p className="mb-3 text-[15px] leading-relaxed">Направи си и линк към безплатната консултация. Човекът сам си избира час, а готовите текстове долу ще ползват този линк.</p>
          <VzemiLink cel="/booking" kod={null} />
        </Karta>
      )}

      <Podzaglavie id="postove">✍️ 3 готови поста за групи</Podzaglavie>
      {gotovi(POSTOVE)}

      <Podzaglavie id="saobshtenia">💜 2 готови съобщения за Viber</Podzaglavie>
      {gotovi(SAOBSHTENIA)}

      <Podzaglavie id="imeil">✉️ Готов имейл до фирма</Podzaglavie>
      <div className="grid gap-4 md:grid-cols-2">
        <Karta>
          <p className="text-[14px] text-[var(--v2-muted)]">Тема</p>
          <p className="mb-3 text-[16px] font-bold leading-snug">{IMEIL.tema}</p>
          <p className="whitespace-pre-line break-words text-[14.5px] leading-relaxed text-[var(--v2-muted)]">{imeilTekst(moyat ?? "(тук идва твоят линк)", a.full_name)}</p>
          {moyat ? <SpodeliImeil tema={IMEIL.tema} tekst={imeilTekst(moyat, a.full_name)} /> : null}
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
      <div className="grid gap-4 md:grid-cols-2">
        {OTZIVI_VIDEA.filter((v) => v.key !== "neli-kratko").map(({ key, karta }) => (
          <Karta key={key}>
            <video src={karta.video} poster={karta.poster} controls preload="none" playsInline className="mb-3 max-h-[420px] w-full rounded-xl bg-black object-contain" />
            <p className="text-[16px] font-bold">
              {karta.who} · {karta.len}
            </p>
            <p className="text-[14px] text-[var(--v2-muted)]">{karta.role}</p>
            <p className="my-3 text-[14.5px] leading-relaxed text-[var(--v2-muted)]">{karta.rezultat}</p>
            <VzemiLink cel={`/otzivi#${karta.id}`} kod={kodZa(`/otzivi#${karta.id}`)} />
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
