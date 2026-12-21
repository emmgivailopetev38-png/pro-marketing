"use client";
import { usePathname } from "next/navigation";
import { eChastenPat } from "@/lib/site/chastni-patishta";

/** Рендерира тракерите само на публичните страници (виж lib/site/chastni-patishta.ts). */
export function SamoPublichni({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (eChastenPat(pathname)) return null;
  return <>{children}</>;
}
