import type { Metadata } from "next";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import { publicCloserSlots } from "@/lib/team/public-booking";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { NA_ZHIVO_METADATA } from "../obshto";

/**
 * Видео отзивите под календара (Ивайло, 04.12.2026: „под самия календар
 * клиповете на участниците, които вече са доволни“). Хората и подписите са
 * същите като на лендинга (NA_ZHIVO.dokazatelstvo.video, `na` решава кой се
 * показва); тук са 30-секундните „чисти“ версии (28.11), които започват с
 * резултата. Ред: първо ученичката от менторската, после клиентите.
 */
const KRATKI: ReadonlyArray<{ id: string; src: string; poster: string; kontekst?: string }> = [
  { id: "kati", src: "/ivailo/viber/0412-v-otziv-kati.mp4", poster: "/otzivi/video/30s/kati.jpg" },
  { id: "stroitel", src: "/ivailo/viber/0412-v-otziv-stroitel.mp4", poster: "/otzivi/video/30s/stroitel.jpg" },
  { id: "ivo", src: "/ivailo/viber/0412-v-otziv-ivo.mp4", poster: "/otzivi/video/30s/ivo.jpg" },
  // В 30-секундния клип Нели говори за търсенето и имейлите (статиите са само в дългия).
  { id: "neli", src: "/ivailo/viber/0412-v-otziv-neli.mp4", poster: "/otzivi/video/30s/neli.jpg", kontekst: "С AI търсенето и имейлите стават много по-бързо" },
];

function otziviPodKalendara() {
  return KRATKI.flatMap((k) => {
    const v = NA_ZHIVO.dokazatelstvo.video.find((x) => x.id === k.id);
    return v && v.na ? [{ ...k, kontekst: k.kontekst ?? v.kontekst, koi: v.koi, usluga: v.usluga }] : [];
  });
}

/**
 * ivailopetev.com/razgovor — „Запишете си разговор“ от презентацията на
 * уебинара. Стефчо (29.11, Viber): един календар без избор на оператор —
 * „нека автоматично им избира оператор, не те да си избират“ — и часове
 * само до 72 ч напред. Системата разпределя срещата между консултантите.
 * Показва се през rewrite в lib/uebinar/domen.ts; адресът остава /razgovor.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Запишете си разговор · Ивайло Петев",
  description: "Запазете си час за разговор: гледаме вашата ситуация и правите първата крачка. Безплатно, по телефона или в Google Meet.",
  robots: { index: false, follow: false },
  icons: NA_ZHIVO_METADATA.icons,
  // Споделен във Viber/WhatsApp, линкът показва снимката на фунията, не общата на promarketing.pw.
  openGraph: {
    title: "Запишете си разговор · Ивайло Петев",
    description: "Запазете си час: гледаме вашата ситуация и правите първата крачка. Безплатно.",
    images: [{ url: "https://ivailopetev.com/ivailo/og.jpg?v=0312", width: 1200, height: 630 }],
  },
};

export default async function RazgovorPage() {
  // Грешка тук никога не чупи страницата — показва се „часовете се изчерпаха“.
  // Ивайло (03.12, преди уебинара): следващите 6 дни по графиците на екипа,
  // както са си ги отбелязали (съботата на втория клоузър влиза; неделя никой
  // не е отбелязал, затова я няма). Падна maxHours:72, което режеше до 2 дни.
  const posleden = new Date(Date.now() + 6 * 86_400_000).toISOString().slice(0, 10);
  const closers = (await publicCloserSlots(undefined, { all: true }).catch(() => []))
    .map((c) => ({ ...c, slots: c.slots.filter((s) => s.slice(0, 10) <= posleden) }))
    .filter((c) => c.slots.length > 0);
  const otzivi = otziviPodKalendara();
  return (
    <main className="min-h-screen bg-[#030308] text-[#f5f7ff]">
      <div className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-14">
        <h1 className="mb-8 text-center font-display text-3xl font-extrabold md:text-4xl">Запишете си разговор</h1>
        <div className="rounded-2xl border border-cyan-500/15 bg-[#0a0a1f]/60 p-2 md:p-4">
          <RazgovorPicker closers={closers} />
        </div>

        {otzivi.length > 0 && (
          <section className="mt-12" aria-labelledby="otzivi-zaglavie">
            <h2 id="otzivi-zaglavie" className="text-center font-display text-2xl font-extrabold md:text-3xl">
              Вече са доволни. Чуй ги на видео
            </h2>
            <p className="mt-2 text-center text-sm text-[#f5f7ff]/60">Истински отзиви от срещите ни, по 30 секунди</p>
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {otzivi.map((o) => (
                <figure key={o.id} className="flex flex-col gap-2 rounded-2xl border border-cyan-500/15 bg-[#0a0a1f]/60 p-2 md:p-3">
                  <p className="min-h-[3.75em] text-sm font-bold leading-snug md:text-base">{o.kontekst}</p>
                  <video
                    controls
                    preload="none"
                    playsInline
                    poster={o.poster}
                    src={o.src}
                    className="aspect-[9/16] w-full rounded-xl bg-black object-cover"
                  />
                  <figcaption className="flex flex-col text-xs leading-snug md:text-sm">
                    <strong>{o.koi}</strong>
                    <span className="text-[#f5f7ff]/60">{o.usluga}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
