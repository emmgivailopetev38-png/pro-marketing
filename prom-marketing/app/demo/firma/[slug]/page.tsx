import type { Metadata } from "next";
import { izgledZa, linkZapisvane } from "@/lib/demo-firma/firmi";
import { FirmaDemo } from "../FirmaDemo";
import { metadanni } from "../metadanni";

/** /demo/firma/<slug>: личният вид. Името и браншът идват САМО от lib/demo-firma/firmi.ts.
    Непознат slug → общият вид, без грешка и без 404. noindex.

    СЛЕДЕНЕ (следваща стъпка, не е направено): събитието „👀 Отвори демото“ по slug
    влиза тук, по механизма на DemoViewTracker в app/demo/layout.tsx и
    lib/crm/demo-views.ts, с contactId от реда на фирмата. Ботовете и прегледът
    на линка не се броят. Сега layout-ът брои само ?k=<8 hex>, а slug-ът не се праща. */

type Props = { params: Promise<{ slug: string }> };

export { viewport } from "../metadanni";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { firma } = izgledZa((await params).slug);
  return metadanni(firma, firma ? `/demo/firma/${firma.slug}` : "/demo/firma");
}

export default async function FirmaLichnaPage({ params }: Props) {
  const { firma } = izgledZa((await params).slug);
  return (
    <FirmaDemo
      firma={firma ? { ime: firma.ime, grad: firma.grad, bransh: firma.bransh } : null}
      link={linkZapisvane(firma)}
    />
  );
}
