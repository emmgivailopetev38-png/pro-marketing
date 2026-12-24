import "./admin.css";
import "./admin-ghl.css";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { KotvaSkok } from "@/components/KotvaSkok";
import { getAdminViewer } from "@/lib/admin/demo-access";
import { ADMIN_TEMA_COOKIE, adminTemaOt } from "@/lib/admin/tema";
import { getTeamActor } from "@/lib/team/session";

/**
 * Собственикът вижда всичко. Човек от екипа с модул „Демо“ вижда само
 * JARVIS, Палубата и Гласовото демо (с измислени данни) — пътищата ги пази
 * middleware-ът, тук се проверява само дали изобщо има право.
 *
 * Изгледът (10.12.2026): бисквитката `admin_tema` (бутонът „Изглед“ в менюто) решава
 * светло платно като в GoHighLevel или тъмния команден център; без нея — светлото.
 */
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getAdminViewer();
  if (!viewer) {
    // Влязъл човек от екипа без модул „Демо“ → в неговата зона; непознат → вход.
    redirect((await getTeamActor()) ? "/ekip" : "/admin/login");
  }
  const tema = adminTemaOt((await cookies()).get(ADMIN_TEMA_COOKIE)?.value);

  return (
    <AdminShell email={viewer.name} demo={viewer.kind === "demo"} tema={tema}>
      <KotvaSkok />
      {children}
    </AdminShell>
  );
}
