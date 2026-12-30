import Link from "next/link";
import { izlezOtProfila } from "@/app/afiliat/actions";
import { ParolaForma } from "@/components/afiliat/Formi";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { afiliatPoId } from "@/lib/afiliat/baza";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { TARGOVCI_TEL_DISPLAY, TARGOVCI_VIBER } from "@/lib/site/targovci";

const A = "font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4";

export default async function ProfilPage() {
  const a = await samoVlyazal();
  const nadreden = a.nadreden_id ? await afiliatPoId(a.nadreden_id).catch(() => null) : null;
  return (
    <>
      <Glava title="👤 Профил" />
      <Karta>
        <p className="text-[18px] font-bold">{a.full_name}</p>
        <p className="mt-1 text-[15px] text-[var(--v2-muted)]">{[a.city, a.phone, a.email].filter(Boolean).join(" · ")}</p>
        {nadreden ? (
          <p className="mt-1 text-[15px]">
            В екипа на {nadreden.full_name}
            {nadreden.city ? ` (${nadreden.city})` : ""}
          </p>
        ) : null}
        <p className="mt-3 text-[14.5px] text-[var(--v2-muted)]">
          За промяна пиши на{" "}
          <a href={TARGOVCI_VIBER} className={A}>
            Ивайло във Viber, <span className="whitespace-nowrap">{TARGOVCI_TEL_DISPLAY}</span>
          </a>
          .{" "}
          <Link href="/afiliat/uslovia" className={A}>
            Условия на програмата
          </Link>
        </p>
      </Karta>
      <Podzaglavie>Смяна на паролата</Podzaglavie>
      <ParolaForma />
      <form action={izlezOtProfila} className="mt-10">
        <button type="submit" className="v2-btn">
          Изход
        </button>
      </form>
    </>
  );
}
