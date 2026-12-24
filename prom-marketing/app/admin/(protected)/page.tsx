import { Tablo } from "@/components/admin/tablo/Tablo";
import { narediModel } from "@/lib/admin/tablo/model";
import { zarediTablo } from "@/lib/admin/tablo/zaredi";

import { TabloAfiliati } from "./afiliati/TabloAfiliati";
import { TabloPartnyori } from "./partnyori/TabloPartnyori";

export const dynamic = "force-dynamic";

/** Таблото: заявките са в zaredi.ts, сметките в model.ts, видът в components/admin/tablo (там е и Suspense за двете последни секции). */
export default async function AdminHome() {
  const m = narediModel(await zarediTablo());
  return (
    <div className="p-5 md:p-8">
      <Tablo
        m={m}
        partnyori={<TabloPartnyori />}
        afiliati={<TabloAfiliati />}
      />
    </div>
  );
}
