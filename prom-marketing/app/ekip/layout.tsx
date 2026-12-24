import type { Metadata } from "next";
import { cookies } from "next/headers";
import { KotvaSkok } from "@/components/KotvaSkok";
import { TEMA_COOKIE, temaOt } from "@/lib/team/tema";
import "./ekip-ghl.css";

export const metadata: Metadata = {
  title: "ProMarketing CRM · екип",
  robots: { index: false, follow: false },
};

/**
 * Зоната на екипа. На телефон — само списъкът и бутоните; на компютър — меню
 * вляво като в истински CRM. Отстъпът вляво се включва само когато страницата
 * има меню (входът и поканата нямат), през `has-[.ekip-sidebar]`.
 *
 * Пръст (телефон, таблет — `pointer-coarse`, 30.11.2026): всеки бутон и падащ списък е
 * поне 44 px висок, а полетата за писане са 16 px — иначе iPhone приближава екрана при
 * всяко докосване на поле. С мишка всичко си остава компактно, както е. `overflow-x-clip`
 * пази страницата от хоризонтален скрол, ако нещо широко (таблица, дълъг линк) избяга —
 * широките таблици скролват вътре в своята кутия.
 *
 * Изгледът (10.12.2026): светлата тема по модела на GoHighLevel е клас `ekip-ghl`
 * (app/ekip/ekip-ghl.css) — само цветове, нищо от поведението. Кой изглед вижда човекът
 * решава бисквитката `ekip_tema` (бутонът „Изглед“ в менюто); без нея — подразбирането.
 */
export default async function EkipLayout({ children }: { children: React.ReactNode }) {
  const tema = temaOt((await cookies()).get(TEMA_COOKIE)?.value);
  return (
    <div
      data-tema={tema}
      className={`ekip-zona ${tema === "svetla" ? "ekip-ghl " : ""}min-h-screen overflow-x-clip [overflow-wrap:break-word] bg-[var(--color-bg-void)] text-[var(--color-text-primary)] lg:has-[.ekip-sidebar]:pl-60`}
    >
      {/* Линк с котва (#demo, #b-…) стига до мястото си и когато страницата идва на части. */}
      <KotvaSkok />
      {children}
    </div>
  );
}
