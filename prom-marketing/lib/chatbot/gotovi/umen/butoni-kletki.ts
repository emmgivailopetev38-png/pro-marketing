/* Бутоните на клетките за браншовете, стъпките и болките. Главният призив идва от PRIZIV, не се преписва. */

import { PRIZIV } from "@/lib/site/priziv";
import type { Buton } from "../tipove";

export const CHAS: Buton = { tekst: PRIZIV.butonKas, deistvie: { vid: "zapisvane" }, glaven: true };
export const TELEFON: Buton = { tekst: "Остави телефон", deistvie: { vid: "forma" } };
export const str = (tekst: string, adres: string): Buton => ({ tekst, deistvie: { vid: "vrazka", adres } });
export const pitai = (tekst: string, kam: string): Buton => ({ tekst, kam });

export const DEMO_FIRMA = str("Демо с името на фирмата", "/#demo-firma");
export const DEMO_3D = str("Завърти 3D демо", "/#3d-demota");
