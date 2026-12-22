import { Glava3D, Panel3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BROI_PODARACI, PODARACI, PODARACI_BASE, PODARACI_ORIGIN } from "@/lib/uebinar/podaraci";
import { GiftFoot, GiftTop } from "@/components/uebinar/podaraci/GiftShell";

export const metadata: Metadata = {
  title: { absolute: `Твоите ${BROI_PODARACI} подаръка · Допълнителен доход с AI` },
  alternates: { canonical: `${PODARACI_ORIGIN}${PODARACI_BASE}` },
};

/** ivailopetev.com/podaraci — подаръците на едно място. */
export default function Page() {
  return (
    <>
      <GiftTop />
      <header className="pd-hero">
        <div className="nz-wrap">
          <Glava3D vid="podarak" ton="noshtno" className="is-krai is-samo-pk">
            <p className="pd-eyebrow">
              <span aria-hidden>🎁</span> Само за останалите до края
            </p>
            <h1 className="pd-h1">
              Ти остана до края. <em>Ето твоите {BROI_PODARACI} подаръка + бонус.</em>
            </h1>
            <p className="pd-hero-sub">
              Благодаря ти, че беше с мен на обучението „Допълнителен доход с AI“. Започни от теста — отнема 3 минути. После
              пусни видеото и го направи при теб. Другите ги отваряш, когато ти потрябват.
            </p>
            <div className="pd-from">
              <Image src="/images/ivailo/IMG_7318.jpeg" alt="" width={88} height={88} sizes="44px" className="pd-ava" />
              <span>
                <b>Ивайло Петев</b>
                <small>водещ на обучението</small>
              </span>
            </div>
          </Glava3D>
        </div>
      </header>

      <main id="top">
        {/* Пак вътре (29.11.2026, Ивайло): подаръците носят стойността и връщат човека към системата и разговора. */}
        <section className="pd-sec pd-vsl">
          <Glava3D vid="video" className="is-tesen is-samo-pk">
            <h2 className="pd-h2">
              <small>Пак вътре · 10 минути</small>Гледай системата още веднъж
            </h2>
            <p className="pd-body" style={{ maxWidth: "46rem" }}>
              Цялата система от обучението, събрана в 10 минути: как AI намира фирмите без сайт, прави примерния сайт и праща
              съобщението на собственика. Пусни го, когато искаш да си припомниш стъпките.
            </p>
          </Glava3D>
          <div className="pd-video" style={{ marginTop: "1rem" }}>
            <video src="/vsl/pari-s-ai-2026-11-29.mp4" controls playsInline preload="metadata" />
          </div>
          <p className="pd-ai-note">🤖 Видеото е с AI генериран глас (гласов клонинг на Ивайло) · EU AI Act чл. 50</p>
          <p style={{ marginTop: "1rem" }}>
            Ако искаш да минем пътя заедно, с програмата и екипа:{" "}
            <Link href="https://ivailopetev.com/razgovor" className="nz-btn pd-btn-sm">
              Запиши си разговор
            </Link>
          </p>
        </section>

        <ul className="pd-grid">
          {PODARACI.map((p) => (
            <li key={p.id}>
              <article
                className={`pd-card${p.id === "test" ? " pd-card-feature" : ""}${p.id === "tombola" ? " pd-card-ticket" : ""}`}
              >
                <span className="pd-ico" aria-hidden>
                  {p.emoji}
                </span>
                <p className="pd-kind">
                  {p.bonus ? p.kind : `№${p.n} · ${p.kind}`}
                </p>
                <h2 className="pd-name">{p.name}</h2>
                <p className="pd-body">{p.body}</p>
                {p.href ? (
                  <Link href={p.href} className="nz-btn pd-btn-sm pd-stretch">
                    {p.cta}
                  </Link>
                ) : (
                  <p className="pd-live">
                    <i aria-hidden /> Теглим на живо в края на обучението
                  </p>
                )}
              </article>
            </li>
          ))}
        </ul>
        {/* Телефон: видеото и подаръците са първи, макетът е след тях. */}
        <div className="pd-doc">
          <Panel3D vid="podarak" className="is-samo-tel !mt-8" />
        </div>

        <section className="pd-doc pd-sec">
          <div className="pd-letter">
            <p className="pd-letter-h">Едно последно нещо</p>
            <p>
              Подаръците работят само ако ги ползваш. Направи теста още тази вечер. Утре пусни видеото и направи първия сайт
              заедно с него.
            </p>
            <p>Първият клиент е най-трудният. После става навик.</p>
            <p className="pd-letter-sig">
              Успех! <b>— Ивайло</b>
            </p>
          </div>
        </section>
      </main>

      <GiftFoot />
    </>
  );
}
