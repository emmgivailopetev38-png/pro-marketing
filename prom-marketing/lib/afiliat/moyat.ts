import "server-only";
import { redirect } from "next/navigation";
import { linkoveSPrezentacia, segashen, type Afiliat, type Link } from "./baza";
import { PRAZEN, zarediPregled, zaEkrana, type Pregled } from "./pregled";

/** Екран само за влязъл афилиейт. */
export async function samoVlyazal(): Promise<Afiliat> {
  const a = await segashen();
  if (!a) redirect("/afiliat/vhod");
  return a;
}

/** Прегледът на влезлия: клиентите вече са минали през скриването на личните данни. */
export async function moyatPregled(a: Afiliat): Promise<{ klienti: ReturnType<typeof zaEkrana>[]; smetka: Pregled["smetka"]; vPregovori: number; dvizhenia: Pregled["dvizhenia"]; ekip: Pregled["ekip"]; linkove: Link[] }> {
  const [m, linkove] = await Promise.all([zarediPregled(a.id), linkoveSPrezentacia(a.id)]);
  const p = m.get(a.id) ?? PRAZEN;
  return { klienti: p.klienti.map(zaEkrana), smetka: p.smetka, vPregovori: p.vPregovori, dvizhenia: p.dvizhenia, ekip: p.ekip, linkove };
}
