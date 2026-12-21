"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/require-admin";
import { postPartnerMessage, setPartnerEnabled } from "@/lib/partnyor/repository";
import { UUID_RE } from "@/lib/partnyor/rules";

/** Ивайло: отговор в нишката на партньора и спиране/пускане на достъпа. Само собственикът. */

function id(fd: FormData): string | null {
  const v = String(fd.get("id") ?? "");
  return UUID_RE.test(v) ? v : null;
}

export async function otgovorAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const pid = id(fd);
  if (!pid) return;
  await postPartnerMessage(pid, String(fd.get("body") ?? ""), true);
  revalidatePath(`/admin/partnyori/${pid}`);
}

export async function dostapAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const pid = id(fd);
  if (!pid) return;
  await setPartnerEnabled(pid, fd.get("enabled") === "1");
  revalidatePath(`/admin/partnyori/${pid}`);
  revalidatePath("/admin/partnyori");
}
