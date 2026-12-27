"use client";

import type { Buton } from "@/lib/afiliat/pomoshtnik";
import { TARGOVCI_VIBER } from "@/lib/site/targovci";
import { nashAdres, vanshenAdres } from "./pamet";
import { zaEkrana } from "./tekst";

interface Props {
  butoni: Buton[];
  vlyazal: boolean;
  naTema: (kluch: string, nadpis: string) => void;
  naStranica: (adres: string) => void;
  naIvailo: () => void;
}

/** Бутоните под последния отговор. Главният е най-много един, и да дойдат повече, и стои пръв. */
export function Butoni({ butoni, vlyazal, naTema, naStranica, naIvailo }: Props) {
  if (butoni.length === 0) return null;
  const glaven = butoni.find((b) => b.glaven);
  const podredeni = glaven ? [glaven, ...butoni.filter((b) => b !== glaven)] : butoni;
  return (
    <div role="group" aria-label="Бързи отговори" className="pmh-red pmh-barzi">
      {podredeni.map((b, i) => {
        const klas = b === glaven ? "pmh-btn is-glaven" : "pmh-btn";
        const kluch = `${i}-${b.tekst}`;
        const d = b.deistvie;
        const buton = (naKlik: () => void) => (
          <button key={kluch} type="button" className={klas} onClick={naKlik}>
            {zaEkrana(b.tekst)}
          </button>
        );
        if (b.kam) {
          const kam = b.kam;
          return buton(() => naTema(kam, b.tekst));
        }
        if (d?.vid === "ivailo" && vlyazal) return buton(naIvailo);
        if (d?.vid === "stranica" && nashAdres(d.adres)) return buton(() => naStranica(d.adres));
        const href = d?.vid === "ivailo" ? TARGOVCI_VIBER : d?.vid === "vrazka" && vanshenAdres(d.adres) ? d.adres : null;
        if (!href) return null;
        return (
          // tel:, viber: и mailto: отварят приложение: в нов раздел оставят празна страница
          <a key={kluch} className={klas} href={href} {...(/^https:/i.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {zaEkrana(b.tekst)}
          </a>
        );
      })}
    </div>
  );
}
