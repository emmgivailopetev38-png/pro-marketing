import Link from "next/link";
import { redirect } from "next/navigation";
import { Registracia } from "@/components/afiliat/Formi";
import { Glava } from "@/components/afiliat/Rama";
import { segashen } from "@/lib/afiliat/baza";

export default async function RegistraciaPage() {
  if (await segashen()) redirect("/afiliat");
  return (
    <>
      <Glava title="Направи си профил" sub="Отнема минута. Веднага получаваш личен линк и можеш да запишеш първия си клиент." />
      <Registracia />
      <p className="mt-6 text-[15px] text-[var(--v2-muted)]">
        Вече имаш профил?{" "}
        <Link href="/afiliat/vhod" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
          Влез
        </Link>
      </p>
    </>
  );
}
