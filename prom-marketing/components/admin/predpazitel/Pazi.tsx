import type { ReactNode } from "react";

import { Granica } from "./Granica";

/**
 * Предпазител около една част от страница в /admin.
 *
 * Ако нещо вътре се счупи, при смятането или при рисуването, пада само тази част:
 * на нейно място излиза кратък надпис с бутон „Опитай пак“, а останалото на
 * страницата работи.
 *
 * Децата се подават като функция, за да се смята ВЪТРЕ в предпазителя:
 *
 *   <Pazi chast="Фактури">{() => <FakturiViz rows={rows} dnes={denSofia(new Date())} />}</Pazi>
 *
 * Така и грешка в израз от свойствата (тук `denSofia(...)`) остава вътре.
 *
 * Нарочно НЯМА собствен `Suspense`. С него React праща всяка по-голяма част отделно и я
 * слага на мястото ѝ след първото показване, та страница с много части подскача при
 * зареждане (мерено в продукционен билд, 11 части: разместване 0,41; без него 0,00).
 * При грешка на сървъра се включва `Suspense`-ът на самата страница (loading.tsx):
 * браузърът я рисува сам и надписът излиза само на мястото на счупената част.
 * Част, която чака свои данни, си носи свой `Suspense` (виж Tablo.tsx).
 */
export function Pazi({ chast, children }: { chast: string; children: ReactNode | (() => ReactNode) }) {
  return <Granica chast={chast}>{typeof children === "function" ? <Vatre napravi={children} /> : children}</Granica>;
}

function Vatre({ napravi }: { napravi: () => ReactNode }) {
  return <>{napravi()}</>;
}
