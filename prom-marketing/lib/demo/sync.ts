import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { DEMO_REGISTAR, demoAktivnost, demotaZaZapis, type DemoZapis } from "./registar";

/**
 * Записва в картона всяко лично демо от регистъра, което още го няма (15.12.2026).
 * Идемпотентно: ключът е metadata.demo_path на реда demo_created — второ пускане не пише нищо.
 * Вика се от крона на половин час (app/api/cron/lead-reminders), затова ново демо влиза
 * в картона само, щом се качи. Картон, който не съществува (изтрит), се прескача тихо.
 */
export async function syncDemoRegistar(registar: readonly DemoZapis[] = DEMO_REGISTAR): Promise<{ zapisani: string[]; greshki: string[] }> {
  const sb = createServiceClient();
  const sContact = registar.filter((z) => z.contactId);
  if (sContact.length === 0) return { zapisani: [], greshki: [] };

  const { data, error } = await sb
    .from("contact_activities")
    .select("metadata")
    .eq("activity_type", "demo_created")
    .in(
      "contact_id",
      sContact.map((z) => z.contactId as string)
    );
  if (error) return { zapisani: [], greshki: [error.message] };
  const veche = new Set<string>();
  for (const r of (data ?? []) as Array<{ metadata: Record<string, unknown> | null }>) {
    const p = r.metadata?.demo_path;
    if (typeof p === "string") veche.add(p);
  }

  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
  const zapisani: string[] = [];
  const greshki: string[] = [];
  for (const z of demotaZaZapis(registar, veche)) {
    const a = demoAktivnost(z, site);
    const { error: e } = await sb.from("contact_activities").insert({
      contact_id: z.contactId,
      ...a,
      occurred_at: `${z.data}T10:00:00.000Z`,
      created_by: "demo_registar",
    });
    if (e) greshki.push(`${z.path}: ${e.message}`);
    else zapisani.push(z.path);
  }
  return { zapisani, greshki };
}
