import Link from "next/link";
import { PATYAT_NA_PARITE, PISANE, STAPKI_AFILIAT } from "@/lib/afiliat/tekstove";
import { Karta, Podzaglavie } from "./Rama";
import { SamoPisane } from "./SamoPisane";

export function PatyatNaParite() {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {PATYAT_NA_PARITE.map((s, i) => (
        <li key={s} className="v2-card p-4 text-[15px] font-semibold leading-snug" style={{ transform: "none" }}>
          <span className="v2-mono mr-2 text-[13px] text-[var(--v2-cyan-2)]">{i + 1}.</span>
          {s}
        </li>
      ))}
    </ol>
  );
}

/** Екранът без вход. */
export function Vhodna() {
  return (
    <>
      <section className="pb-4 pt-8">
        <p className="v2-eyebrow">Афилиейт програма</p>
        <h1 className="v2-title mt-3" style={{ fontSize: "clamp(2rem, 6vw, 3.6rem)", lineHeight: 1.08 }}>
          Препоръчай ни фирма. <span className="v2-grad">Ние я затваряме, ти взимаш 10 %.</span>
        </h1>
        <p className="mt-5 max-w-[60ch] text-[17px] leading-relaxed text-[var(--v2-muted)]">
          Правим AI системи за малки и средни фирми. Пращаш линка си и човекът сам си избира ден и час за безплатна консултация. Можеш и ти да го запишеш, щом сте говорили. В профила си виждаш докъде е стигнал всеки и колко имаш да получиш.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link href="/afiliat/registracia" className="v2-btn v2-btn-primary is-lg justify-center">
            Направи си профил
          </Link>
          <Link href="/afiliat/vhod" className="v2-btn is-lg justify-center">
            Вход
          </Link>
        </div>
        <a href="#pisane" className="afp-kam">
          <span aria-hidden>✍️</span>
          <span>
            {PISANE.zaglavie}: {PISANE.kratko.charAt(0).toLowerCase() + PISANE.kratko.slice(1)}
          </span>
        </a>
      </section>

      <Podzaglavie>Как работи</Podzaglavie>
      <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STAPKI_AFILIAT.map((s, i) => (
          <li key={s.z}>
            <Karta className="h-full">
              <span className="v2-mono text-[13px] text-[var(--v2-cyan-2)]">{i + 1}</span>
              <p className="mt-1 text-[17px] font-bold leading-snug">{s.z}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--v2-muted)]">{s.t}</p>
            </Karta>
          </li>
        ))}
      </ol>

      <SamoPisane />

      <Podzaglavie>Пътят на парите</Podzaglavie>
      <PatyatNaParite />

      <p className="mt-8 text-[15.5px] leading-relaxed text-[var(--v2-muted)]">
        Искаш първо да видиш какво предлагаме и за колко?{" "}
        <Link href="/targovci" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
          Всичко за работата
        </Link>{" "}
        ·{" "}
        <Link href="/afiliat/uslovia" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
          Условия на програмата
        </Link>
      </p>
    </>
  );
}
