import { EkipEkran } from "@/components/afiliat/EkipEkran";
import { Glava } from "@/components/afiliat/Rama";
import { moyatEkip } from "@/lib/afiliat/ekip";
import { samoVlyazal } from "@/lib/afiliat/moyat";

export default async function EkipPage() {
  const d = await moyatEkip(await samoVlyazal());
  return (
    <>
      <Glava title="👥 Моят екип" sub="Каниш хора, които също препоръчват клиенти. Тук виждаш как върви всеки от тях." />
      <EkipEkran d={d} />
    </>
  );
}
