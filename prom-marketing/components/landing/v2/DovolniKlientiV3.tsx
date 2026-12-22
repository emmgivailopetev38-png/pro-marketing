/* ---------------------------------------------------------------------------
   DovolniKlientiV3 — „Какво казват клиентите“ (25.10.2026).

   Веднага след героя: само истински скрийншоти на съобщения от клиенти —
   едро, без имена (правилото е в lib/site/otzivi.ts). Под всяка снимка:
   „клиент · дейност“ и канал/дата. Сървърен компонент, само v2 токени,
   без призив — единствено тих линк към случаите (#klienti).
--------------------------------------------------------------------------- */

import { Glava3D } from "@/components/scena3d/Glava3D";
import Image from "next/image";
import { OTZIVI, type Otziv } from "@/lib/site/otzivi";
import { CRM, REZ_KAM } from "@/lib/site/rezultati";
import { nb } from "@/lib/site/tipografia";

function OtzivCard({ o }: { o: Otziv }) {
  /* 20.12.2026 — думите на клиента се четат като текст (дословно), а снимката
     на съобщението стои отдолу като доказателство. Така и тесните снимки
     (имейл на един ред) не оставят празни дупки. */
  return (
    <figure className="pm-otzs m-0" data-zh-tilt="3">
      <span aria-hidden className="pm-zh-blyasak" />
      <blockquote className="pm-otzs-q" lang="bg">
        „{nb(o.text)}“
      </blockquote>
      <Image
        src={o.snimka.src}
        alt={`Оригиналното съобщение от клиента (${o.kanal})`}
        width={o.snimka.width}
        height={o.snimka.height}
        loading="lazy"
        sizes="(max-width: 1023px) 92vw, 540px"
        className="pm-otzs-img"
      />
      <figcaption className="pm-otzs-who">
        <span>{o.etiket}</span>
        <span className="pm-otzs-kanal">
          {o.kanal} · {o.data}
        </span>
      </figcaption>
    </figure>
  );
}

export function DovolniKlientiV3() {
  return (
    <section id="otzivi" className="v2-section">
      <div className="v2-wrap">
        <Glava3D vid="otziv">
          <div className="v2-head">
            <p className="v2-eyebrow">Доволни клиенти</p>
            <h2 className="v2-title-plain">Какво казват клиентите</h2>
            <p className="v2-mono text-[12.5px] text-[var(--v2-muted)] sm:text-sm">{`${CRM.klienti} клиента · ${CRM.sreshti} проведени срещи · проверено на ${REZ_KAM}`}</p>
          </div>
        </Glava3D>

        <div className="pm-otzs-grid">
          {OTZIVI.map((o) => (
            <OtzivCard key={o.id} o={o} />
          ))}
        </div>

        <p className="mt-8">
          <a href="#klienti" className="pm-link">
            Виж случаите →
          </a>
        </p>
      </div>
    </section>
  );
}
