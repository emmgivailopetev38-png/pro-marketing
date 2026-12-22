import "server-only";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/require-admin";

/** API-ят на Пулс е само за собственика. Връща отговора 401 или null, когато е влязъл. */
export async function samoSobstvenik(): Promise<NextResponse | null> {
  try {
    await requireAdmin();
    return null;
  } catch {
    return NextResponse.json({ error: "Влез отново" }, { status: 401 });
  }
}

export const greshka = (tekst: string, status = 400) => NextResponse.json({ error: tekst }, { status });
