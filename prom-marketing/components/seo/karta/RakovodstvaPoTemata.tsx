/* Блокът „Ръководства по темата“ в стълбовете: една голяма карта и четири
   малки с корица, останалите от клъстера като списък. Връзките са в HTML. */
import Image from "next/image";
import Link from "next/link";
import { koricaZa } from "@/lib/seo/korici";
import { rakovodstvaZaBlok } from "./izbor";

export function RakovodstvaPoTemata({ path, className = "" }: { path: string; className?: string }) {
  const { karti, oshte } = rakovodstvaZaBlok(path);
  return (
    <section className={`v2-section ${className}`} id="rakovodstva">
      <div className="v2-wrap">
        <h2 className="v2-title-plain">Ръководства по темата</h2>
        <div className="st-rak">
          {karti.map((g, i) => {
            const k = koricaZa(g.slug);
            return (
              <Link key={g.slug} href={`/rakovodstva/${g.slug}`} className={`st-rak-karta${i ? "" : " is-golyama"}`}>
                <Image
                  src={k.src}
                  alt={k.alt}
                  width={k.width}
                  height={k.height}
                  sizes={i ? "(max-width: 1023px) 124px, 270px" : "(max-width: 1023px) 92vw, 560px"}
                  loading="lazy"
                />
                <span>
                  <h3>{g.title}</h3>
                  <small>{g.readMinutes} мин четене</small>
                </span>
              </Link>
            );
          })}
        </div>
        <p className="st-rak-oshte">
          {oshte.map((g) => (
            <Link key={g.slug} href={`/rakovodstva/${g.slug}`}>{g.title}</Link>
          ))}
          <Link href="/rakovodstva">Всички ръководства</Link>
        </p>
      </div>
    </section>
  );
}
