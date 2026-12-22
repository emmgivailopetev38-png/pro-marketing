import { PulsApp } from "@/components/puls/PulsApp";
import { demoDnes, demoSabitia } from "@/lib/puls/demo";
import { PULS_NASTROIKI_PODRAZBIRANE } from "@/lib/puls/types";

// Публично. Само измислени данни: без база и без /api/puls.
export const dynamic = "force-dynamic";

export default async function PulsDemo({ searchParams }: { searchParams: Promise<{ s?: string | string[] }> }) {
  const { s } = await searchParams;
  const sega = new Date();
  const sabitia = demoSabitia(sega);
  const otvoriId = sabitia.find((x) => x.id === s)?.id ?? null;
  return <PulsApp rezhim="demo" dnes={demoDnes(sabitia, sega)} sabitia={sabitia} nastroiki={PULS_NASTROIKI_PODRAZBIRANE} ustroistva={[]} vapidKey={null} qrSvg={null} otvoriId={otvoriId} />;
}
