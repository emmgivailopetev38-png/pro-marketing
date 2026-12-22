import Link from "next/link";
import { Glava, Karta, Podzaglavie } from "@/components/afiliat/Rama";
import { PatyatNaParite } from "@/components/afiliat/Vhodna";
import { USLOVIA } from "@/lib/afiliat/tekstove";

export default function UsloviaPage() {
  return (
    <>
      <Glava title="Условия на програмата" sub="Накратко и на разбираем език." />
      <Podzaglavie>Пътят на парите</Podzaglavie>
      <PatyatNaParite />
      <Podzaglavie>Правилата</Podzaglavie>
      <dl className="grid gap-3 md:grid-cols-2">
        {USLOVIA.map((u) => (
          <Karta key={u.z}>
            <dt className="text-[16px] font-bold">{u.z}</dt>
            <dd className="mt-1 text-[15px] leading-relaxed text-[var(--v2-muted)]">{u.t}</dd>
          </Karta>
        ))}
      </dl>
      <p className="mt-6 text-[15px] text-[var(--v2-muted)]">
        <Link href="/privacy" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
          Как пазим личните данни
        </Link>
      </p>
    </>
  );
}
