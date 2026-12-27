import { ZapishiForma } from "@/components/afiliat/Formi";
import { OtvoriPomoshtnika } from "@/components/afiliat/pomoshtnik/OtvoriPomoshtnika";
import { Glava } from "@/components/afiliat/Rama";
import { samoVlyazal } from "@/lib/afiliat/moyat";
import { dnesSofia } from "@/lib/afiliat/rules";

export default async function ZapishiPage() {
  await samoVlyazal();
  return (
    <>
      <Glava title="➕ Запиши клиент" sub="Говорил си с човек, който има интерес. Запиши го тук и екипът ни му се обажда. Колкото повече напишеш за разговора, толкова по-лесно ще го затворим." />
      <OtvoriPomoshtnika kam="kakvo-vpisvam">Не знаеш какво да впишеш? Питай помощника</OtvoriPomoshtnika>
      <ZapishiForma dnes={dnesSofia()} />
    </>
  );
}
