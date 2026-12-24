import { BellRing, CalendarCheck, ContactRound, ShoppingBag, Smartphone, type LucideIcon } from "lucide-react";
import type { PlochkaVid, Scenarii } from "@/lib/site/primeren-razgovor";

/* Иконата до репликата и иконата на плочката са една и съща: така се вижда
   кое изречение какво е задействало, и когато линията я няма (на телефон). */
const IKONI: Record<PlochkaVid, LucideIcon> = {
  karton: ContactRound,
  zapis: CalendarCheck,
  napomnyane: BellRing,
  izvestie: Smartphone,
};

export function ikonaZa(vid: PlochkaVid, sc: Scenarii): LucideIcon {
  return vid === "zapis" && sc.bezImeNa === "магазина" ? ShoppingBag : IKONI[vid];
}
