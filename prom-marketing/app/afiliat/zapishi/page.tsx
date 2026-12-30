import Link from "next/link";
import { ZapishiForma } from "@/components/afiliat/Formi";
import { OtvoriPomoshtnika } from "@/components/afiliat/pomoshtnik/OtvoriPomoshtnika";
import { Glava } from "@/components/afiliat/Rama";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { dnesSofia } from "@/lib/afiliat/rules";

export default async function ZapishiPage() {
  await samoVlyazal();
  return (
    <>
      <Glava title="➕ Запиши клиент" sub="Говорил си с човек, който има интерес. Запиши го тук. После му запазваш час или екипът ни му се обажда. Колкото повече напишеш за разговора, толкова по-лесно ще го затворим." />
      <OtvoriPomoshtnika kam="kakvo-vpisvam">Не знаеш какво да впишеш? Питай помощника</OtvoriPomoshtnika>
      <p className="mb-5 text-[15.5px] leading-relaxed">
        Ако човекът вече е съгласен за среща:{" "}
        <Link href="/afiliat/sreshta" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
          📅 Запиши го направо за час
        </Link>
      </p>
      <ZapishiForma dnes={dnesSofia()} />
    </>
  );
}
