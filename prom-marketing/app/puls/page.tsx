import QRCode from "qrcode";
import { PulsApp } from "@/components/puls/PulsApp";
import { pulsDnes, pulsNastroiki, pulsUstroistva, spisakPuls } from "@/lib/puls/chetene";
import { PULS_NASTROIKI_PODRAZBIRANE, PULS_TEMI, type PulsDnes } from "@/lib/puls/types";

export const dynamic = "force-dynamic";

const prazenDen = (): PulsDnes => ({
  smetnatoV: new Date().toISOString(),
  chisla: [],
  oblasti: PULS_TEMI.map((tema) => ({ tema, sastoyanie: "nyama", red: "Няма данни", neprocheteni: 0, posledno: null })),
  neprocheteni: 0,
});

export default async function PulsPage({ searchParams }: { searchParams: Promise<{ s?: string | string[] }> }) {
  const greshki: string[] = [];
  // Счупен източник не спира страницата: резервна стойност + ред на екрана.
  const ili = async <T,>(ime: string, vzemi: () => Promise<T>, rezerva: T): Promise<T> => {
    try { return await vzemi(); }
    catch (e) { console.error(`[puls] ${ime}`, e); greshki.push(ime); return rezerva; }
  };
  const [{ s }, dnes, sabitia, nastroiki, ustroistva, qrSvg] = await Promise.all([
    searchParams,
    ili("числата", () => pulsDnes(), prazenDen()),
    ili("лентата", () => spisakPuls({ limit: 50 }), []),
    ili("настройките", () => pulsNastroiki(), PULS_NASTROIKI_PODRAZBIRANE),
    ili("устройствата", () => pulsUstroistva(), []),
    ili<string | null>("QR кода", () => QRCode.toString("https://promarketing.pw/puls", { type: "svg", margin: 2, errorCorrectionLevel: "M" }), null),
  ]);
  return (
    <PulsApp rezhim="zhivo" dnes={dnes} sabitia={sabitia} nastroiki={nastroiki} ustroistva={ustroistva}
      vapidKey={process.env.VAPID_PUBLIC_KEY ?? null} qrSvg={qrSvg} otvoriId={typeof s === "string" ? s : null} greshki={greshki} />
  );
}
