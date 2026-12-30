import Link from "next/link";
import { redirect } from "next/navigation";
import { Registracia } from "@/components/afiliat/Formi";
import { Glava } from "@/components/afiliat/Rama";
import { SamoPisaneKratko, SamoPisaneLenta } from "@/components/afiliat/SamoPisane";
import { parvoIme } from "@/components/prezentacia/ime";
import { segashen } from "@/lib/afiliat/baza";
import { koyKani } from "@/lib/afiliat/ekip";

export default async function RegistraciaPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (await segashen()) redirect("/afiliat");
  const { ot } = await searchParams;
  const kod = typeof ot === "string" ? ot.toLowerCase() : null;
  const kani = kod ? await koyKani(kod) : null;
  const ime = parvoIme(kani?.full_name);
  return (
    <>
      <Glava title="Направи си профил" sub="Отнема минута. Веднага получаваш личен линк и можеш да запишеш първия си клиент." />
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] xl:gap-14">
        <div>
          <div className="xl:hidden">
            <SamoPisaneLenta />
          </div>
          {kani && ime ? (
            <p className="mb-4 max-w-[560px] rounded-xl border border-[var(--v2-mint)] px-4 py-3 text-[15.5px] font-semibold">
              🤝 Кани те {ime}
              {kani.city ? ` от ${kani.city}` : ""}
            </p>
          ) : null}
          <Registracia ot={kani ? kod : null} />
          <p className="mt-6 text-[15px] text-[var(--v2-muted)]">
            Вече имаш профил?{" "}
            <Link href="/afiliat/vhod" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              Влез
            </Link>
          </p>
        </div>
        <SamoPisaneKratko />
      </div>
    </>
  );
}
