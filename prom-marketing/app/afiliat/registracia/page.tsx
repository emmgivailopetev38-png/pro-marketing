import Link from "next/link";
import { redirect } from "next/navigation";
import { Registracia } from "@/components/afiliat/Formi";
import { Glava } from "@/components/afiliat/Rama";
import { SamoPisaneKratko, SamoPisaneLenta } from "@/components/afiliat/SamoPisane";
import { segashen } from "@/lib/afiliat/baza";

export default async function RegistraciaPage() {
  if (await segashen()) redirect("/afiliat");
  return (
    <>
      <Glava title="Направи си профил" sub="Отнема минута. Веднага получаваш личен линк и можеш да запишеш първия си клиент." />
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] xl:gap-14">
        <div>
          <div className="xl:hidden">
            <SamoPisaneLenta />
          </div>
          <Registracia />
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
