import Link from "next/link";
import { redirect } from "next/navigation";
import { Vhod } from "@/components/afiliat/Formi";
import { Glava } from "@/components/afiliat/Rama";
import { segashen } from "@/lib/afiliat/baza";
import { TARGOVCI_TEL_DISPLAY, TARGOVCI_VIBER } from "@/lib/site/targovci";

const A = "font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4";

export default async function VhodPage() {
  if (await segashen()) redirect("/afiliat");
  return (
    <>
      <Glava title="Вход" />
      <Vhod />
      <p className="mt-6 text-[15px] leading-relaxed text-[var(--v2-muted)]">
        Забравена парола?{" "}
        <a href={TARGOVCI_VIBER} className={A}>
          Пиши ми във Viber на <span className="whitespace-nowrap">{TARGOVCI_TEL_DISPLAY}</span>
        </a>{" "}
        и ще ти дам нова.
        <br />
        Нямаш профил?{" "}
        <Link href="/afiliat/registracia" className={A}>
          Направи си
        </Link>
      </p>
    </>
  );
}
