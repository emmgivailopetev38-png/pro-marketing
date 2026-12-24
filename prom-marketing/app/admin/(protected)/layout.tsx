import "./admin.css";
import "./admin-ghl.css";
import "./admin-vizia.css";
import "./admin-vizia-kozha.css";
import "./admin-vizia-cvetove.css";
import "./admin-vizia-obvivka.css";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { KotvaSkok } from "@/components/KotvaSkok";
import { getAdminViewer } from "@/lib/admin/demo-access";
import { ADMIN_TEMA3_COOKIE, ADMIN_TEMA_COOKIE, adminTema3Ot, adminTemaOt } from "@/lib/admin/tema";
import { getTeamActor } from "@/lib/team/session";

/**
 * Собственикът вижда всичко. Човек от екипа с модул „Демо“ вижда само
 * JARVIS, Палубата и Гласовото демо (с измислени данни) — пътищата ги пази
 * middleware-ът, тук се проверява само дали изобщо има право.
 *
 * Изгледът (24.12.2026): собственикът вижда новата обвивка („Реката“, admin-vizia*.css) и
 * помни режима си в `admin_tema3` (тъмен по подразбиране). Човекът от екипа остава на
 * стария изглед и старата бисквитка `admin_tema`.
 */
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getAdminViewer();
  if (!viewer) {
    // Влязъл човек от екипа без модул „Демо“ → в неговата зона; непознат → вход.
    redirect((await getTeamActor()) ? "/ekip" : "/admin/login");
  }
  const demo = viewer.kind === "demo";
  const biskvitki = await cookies();
  const tema = demo ? adminTemaOt(biskvitki.get(ADMIN_TEMA_COOKIE)?.value) : adminTema3Ot(biskvitki.get(ADMIN_TEMA3_COOKIE)?.value);

  return (
    <AdminShell email={viewer.name} demo={demo} tema={tema}>
      <KotvaSkok />
      {children}
    </AdminShell>
  );
}
