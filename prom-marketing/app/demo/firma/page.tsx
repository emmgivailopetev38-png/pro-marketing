import { linkZapisvane } from "@/lib/demo-firma/firmi";
import { FirmaDemo } from "./FirmaDemo";
import { metadanni } from "./metadanni";

/** /demo/firma: общият вид с превключвателя Счетоводство · Магазин · Адвокат.
    Образецът за сайта и за търговците. noindex. */

export const metadata = metadanni(null, "/demo/firma");
export { viewport } from "./metadanni";

export default function FirmaObshtPage() {
  return <FirmaDemo firma={null} link={linkZapisvane(null)} />;
}
