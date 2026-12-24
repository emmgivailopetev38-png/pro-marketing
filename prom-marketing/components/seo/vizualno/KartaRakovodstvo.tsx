/* Картата на едно ръководство: диорамата му, заглавието, минутите.
   Сървърна, без JavaScript. Видът идва от CSS (app/v2/rakovodstva.css):
   - karta     решетка: корица отгоре; на телефон малка корица вляво;
   - golyama   „Започни оттук“, първото: голяма диорама + описанието;
   - shiroka   „Започни оттук“, останалите: корица вляво, текст вдясно;
   - vTekst    в дългия текст, „Още едно ръководство“. */
import Image from "next/image";
import Link from "next/link";
import type { Guide } from "@/lib/seo/guides";
import { koricaZa } from "@/lib/seo/korici";

const SIZES = {
  karta: "(min-width: 1024px) 270px, (min-width: 640px) 45vw, 150px",
  golyama: "(min-width: 1024px) 620px, 92vw",
  shiroka: "(min-width: 1024px) 300px, (min-width: 640px) 45vw, 170px",
  vTekst: "(min-width: 640px) 260px, 200px",
} as const;

export function KartaRakovodstvo({
  g,
  vid = "karta",
  zaglavie: Z = "h3",
  bezOpisanie = false,
}: {
  g: Guide;
  vid?: keyof typeof SIZES;
  /** В текста заглавието е <b>: чуждо заглавие не бива да влиза в плана на статията. */
  zaglavie?: "h2" | "h3" | "b";
  /** Когато същата корица вече е описана на страницата, картинката е само украса. */
  bezOpisanie?: boolean;
}) {
  const k = koricaZa(g.slug);
  return (
    <Link href={`/rakovodstva/${g.slug}`} className={`rk-karta is-${vid}`}>
      <span className="rk-karta-kadar">
        <Image src={k.src} alt={bezOpisanie ? "" : k.alt} width={k.width} height={k.height} sizes={SIZES[vid]} />
      </span>
      <span className="rk-karta-telo">
        {vid === "vTekst" ? <span className="rk-karta-oshte">Още едно ръководство</span> : null}
        <Z>{g.title}</Z>
        {vid === "golyama" ? <span className="rk-karta-opis">{g.description}</span> : null}
        <span className="rk-karta-min">{g.readMinutes} мин. четене</span>
      </span>
    </Link>
  );
}
