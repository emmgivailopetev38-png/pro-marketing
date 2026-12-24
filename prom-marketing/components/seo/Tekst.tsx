import { Fragment } from "react";
import Link from "next/link";
import { parcheta, relVanshna } from "@/lib/seo/tekst";

/**
 * Текст с връзки [анкор](/път): вътрешните минават през <Link>, външните
 * (първоизточници) се отварят в нов раздел. Сървърен компонент, без JS:
 * връзките са в HTML-а, който Google и AI търсачките четат.
 */
export function Tekst({ text }: { text: string }) {
  const p = parcheta(text);
  if (p.length === 1 && !p[0].href) return <>{text}</>;
  return (
    <>
      {p.map((x, i) =>
        !x.href ? (
          <Fragment key={i}>{x.t}</Fragment>
        ) : x.href.startsWith("/") ? (
          <Link key={i} href={x.href} className="pmA-vrazka">
            {x.t}
          </Link>
        ) : (
          <a key={i} href={x.href} className="pmA-vrazka" target="_blank" rel={relVanshna(x.href)}>
            {x.t}
          </a>
        ),
      )}
    </>
  );
}
