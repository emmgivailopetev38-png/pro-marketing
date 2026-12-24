"use client";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { usePathname } from "next/navigation";

/* Vercel Speed Insights — реалната скорост на страниците при истинските посетители
   (оценка по страница в таблото на Vercel → Speed Insights). Безплатният слой на Pro:
   10 000 събития за 30 дни общо за целия екип във Vercel; стигне ли се таванът,
   събирането спира за поне 14 дни — без сметка, сайтът не усеща нищо.

   Затова пазим квотата за това, което има смисъл да се мери:
   - само публичните страници — в /ekip и /admin екипът цъка цял ден и би изял квотата;
   - извадка 20 % — стига за вярна оценка и побира ~10 000 зареждания на месец.
   Вдига ли се трафикът и таблото покаже пауза, намали ИЗВАДКА. */
const VATRESHNI = ["/ekip", "/admin"] as const;
const IZVADKA = 0.2;

export function SkorostNaZhivo() {
  const pathname = usePathname();
  if (pathname && VATRESHNI.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return <SpeedInsights sampleRate={IZVADKA} />;
}
