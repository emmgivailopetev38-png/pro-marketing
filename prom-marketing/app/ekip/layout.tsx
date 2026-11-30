import type { Metadata } from "next";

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
 */
export default function EkipLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ekip-zona min-h-screen overflow-x-clip [overflow-wrap:break-word] bg-[var(--color-bg-void)] text-[var(--color-text-primary)] lg:has-[.ekip-sidebar]:pl-60">
      {children}
    </div>
  );
}
