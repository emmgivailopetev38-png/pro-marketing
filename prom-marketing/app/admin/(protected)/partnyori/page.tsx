import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";
import { listPartners } from "@/lib/partnyor/repository";

export const dynamic = "force-dynamic";

/** /admin/partnyori — външните партньори (само собственикът; не е в демо достъпа). */
export default async function PartnyoriPage() {
  try {
    await requireAdmin();
  } catch {
    notFound();
  }
  const ps = await listPartners();
  return (
    <div className="min-h-screen">
      <div className="cc-content space-y-6 p-5 md:p-10">
        <header className="cc-panel cc-panel-accent overflow-hidden p-6">
          <p className="hud text-[var(--color-accent-cyan)]">ProMarketing · само за Ивайло</p>
          <h1 className="cc-title mt-2 font-display text-4xl font-bold">🤝 Партньори</h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Външни търговци. Не са в екипа, фирмите им не влизат в CRM-а, пишат само на теб. Новият партньор се добавя с SQL (виж миграцията 20261215140000_partnyori.sql).
          </p>
        </header>
        {ps.length === 0 && <p className="text-sm text-[var(--color-text-secondary)]">Още няма партньори.</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {ps.map((p) => (
            <Link key={p.id} href={`/admin/partnyori/${p.id}`} className="cc-panel block p-5">
              <p className="text-lg font-bold">
                {p.full_name} {p.enabled ? "" : "· ⛔ спрян"}
              </p>
              <p className="text-sm text-[var(--color-text-secondary)]">
                {[p.city, p.phone].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-2 text-sm">
                🏢 {p.leads} фирми · 👀 портал {p.views} · 🌐 страничка {p.vitrina_views}
                {p.neprocheteni > 0 ? ` · ✉️ ${p.neprocheteni} нови` : ""}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
