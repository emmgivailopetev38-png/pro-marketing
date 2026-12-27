"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { mahniDopalnenie, otgovoriNaVapros, otmetniVapros } from "@/lib/afiliat/pomoshtnik/zapis";
import type { Otgovor } from "./actions";

/* Действията на „💬 Въпроси към помощника“. Всяко проверява, че е Ивайло. */

const PAK: Otgovor = { ok: false, tekst: "Не се записа. Опитай пак." };
const niz = (fd: FormData, ime: string) => {
  const v = fd.get(ime);
  return typeof v === "string" ? v : "";
};

function gotovo(tekst: string): Otgovor {
  revalidatePath("/admin/afiliati");
  return { ok: true, tekst };
}

export async function otgovori(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  const zaVsichki = fd.get("zaVsichki") === "on";
  const r = await otgovoriNaVapros(niz(fd, "id"), { otgovor: niz(fd, "otgovor"), zaVsichki, oshte: niz(fd, "oshte"), tekst: niz(fd, "tekst") });
  if (!r.ok) return { ok: false, tekst: r.greshka };
  return gotovo(zaVsichki ? "Записано. Помощникът вече го казва на всички." : "Записано. Ще го види, щом отвори помощника.");
}

export async function otmetni(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  return (await otmetniVapros(niz(fd, "id"))) ? gotovo("Махнат е от списъка.") : PAK;
}

export async function mahni(_: Otgovor | null, fd: FormData): Promise<Otgovor> {
  await requireAdmin();
  return (await mahniDopalnenie(niz(fd, "id"))) ? gotovo("Помощникът вече не го казва.") : PAK;
}
