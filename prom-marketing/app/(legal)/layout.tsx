import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";

/* 22.12.2026 — правните страници в гамата на сайта. Старото меню излизаше извън
   екрана на телефон (хоризонтален скрол) — вече е общото NavbarV2. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light />
      <main className="pm-pravni mx-auto max-w-3xl px-5 pt-28 pb-24 md:px-6 md:pt-32">{children}</main>
      <FooterV2 light />
    </div>
  );
}
