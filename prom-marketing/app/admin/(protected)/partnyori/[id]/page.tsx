import { eAiNova } from "@/lib/partnyor/ai-firmi";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";
import { markPartnerMessagesRead, partnerForAdmin } from "@/lib/partnyor/repository";
import { ISHODI, STATUS_LABEL, UUID_RE, broiachi, isLeadStatus, podredi, portalUrl, showcaseUrl, vitrinaUrl, type Ishod } from "@/lib/partnyor/rules";
import { evro } from "@/lib/site/targovci";
import { KopiraiLink } from "@/components/partnyor/KopiraiLink";
import { dostapAction, otgovorAction } from "../actions";

export const dynamic = "force-dynamic";

const fmt = (iso: string) => new Date(iso).toLocaleString("bg-BG", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });

const KIND: Record<string, string> = {
  call: "📞",
  no_answer: "📵 Не вдигна",
  message: "💬",
  meeting: "🤝 Среща",
  note: "📝",
  showcase_sent: "🎬",
  demo_request: "🎬 ИСКА ДЕМО",
  meeting_request: "📅 ИСКА СРЕЩА",
  payment_request: "💳 ИСКА ПЛАЩАНЕ",
};

/** /admin/partnyori/<id> — фирмите, активностите, линковете и нишката на партньора. */
export default async function PartnyorAdminPage({ params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
  } catch {
    notFound();
  }
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const res = await partnerForAdmin(id);
  if (!res) notFound();
  await markPartnerMessagesRead(id);
  const { data, token, partner } = res;
  const { leads: vsichki, activities, showcases, messages } = data;
  // Новите AI фирми (по 50 на нощ) не се смесват с нейните; тук само броят им.
  const leads = vsichki.filter((l) => !eAiNova(l));
  const aiNoviBroi = vsichki.length - leads.length;
  const b = broiachi(activities);
  const leadName = new Map(vsichki.map((l) => [l.id, l.company]));

  return (
    <div className="min-h-screen">
      <div className="cc-content space-y-6 p-5 md:p-10">
        <header className="cc-panel cc-panel-accent overflow-hidden p-6">
          <p className="hud text-[var(--color-accent-cyan)]">
            <Link href="/admin/partnyori">← Партньори</Link>
          </p>
          <h1 className="cc-title mt-2 font-display text-4xl font-bold">
            {partner.full_name} {partner.enabled ? "" : "· ⛔ спрян"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {[partner.city, partner.phone, partner.email].filter(Boolean).join(" · ")}
            {partner.last_seen_at ? ` · в портала последно ${fmt(partner.last_seen_at)}` : " · още не е отварял портала"}
          </p>
          <p className="mt-2 text-sm">
            Седмицата: 📞 {b.sedmica.obazhdania} · 👍 {b.sedmica.interes} · 📅 {b.sedmica.sreshti} · 👀 {b.sedmica.gledania} · 🌐 страничката е отворена {partner.vitrina_views} пъти
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <KopiraiLink url={portalUrl(token)} label="📋 Копирай линка на портала" />
            <KopiraiLink url={vitrinaUrl(partner.slug)} label="🌐 Копирай страничката" />
            <form action={dostapAction}>
              <input type="hidden" name="id" value={partner.id} />
              <input type="hidden" name="enabled" value={partner.enabled ? "0" : "1"} />
              <button className="cc-btn">{partner.enabled ? "⛔ Спри достъпа" : "✅ Пусни достъпа"}</button>
            </form>
          </div>
        </header>

        <section className="cc-panel p-5">
          <h2 className="text-lg font-bold">✉️ Съобщения</h2>
          <div className="mt-3 space-y-2">
            {messages.length === 0 && <p className="text-sm text-[var(--color-text-secondary)]">Още няма.</p>}
            {messages.map((m) => (
              <div key={m.id} className={`rounded-xl p-3 text-sm ${m.from_owner ? "ml-10 bg-[rgba(34,211,238,.12)]" : "mr-10 bg-[rgba(255,255,255,.05)]"}`}>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {m.from_owner ? "Ти" : partner.full_name} · {fmt(m.created_at)}
                  {m.from_owner ? (m.read_at ? " · ✓ видяно" : " · не е видяно") : ""}
                </p>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </div>
            ))}
          </div>
          <form action={otgovorAction} className="mt-3 space-y-2">
            <input type="hidden" name="id" value={partner.id} />
            <textarea name="body" required maxLength={3000} className="w-full rounded-xl border border-[var(--color-border)] bg-transparent p-3 text-sm" rows={3} placeholder={`Отговор до ${partner.full_name}…`} />
            <button className="cc-btn cc-btn-primary">Изпрати</button>
          </form>
        </section>

        <section className="cc-panel p-5">
          <h2 className="text-lg font-bold">🏢 Фирми · {leads.length}{aiNoviBroi > 0 ? ` · 🆕 непипнати AI: ${aiNoviBroi}` : ""}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {podredi(leads).map((l) => (
                  <tr key={l.id} className="border-t border-[var(--color-border)] align-top">
                    <td className="py-2 pr-3">
                      <b>{l.company}</b>
                      <div className="text-[var(--color-text-secondary)]">{[l.person, l.phone, l.city, l.industry].filter(Boolean).join(" · ")}</div>
                      {l.need && <div>🎯 {l.need}</div>}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">{isLeadStatus(l.status) ? STATUS_LABEL[l.status] : l.status}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{l.next_step_at ? `⏰ ${fmt(l.next_step_at)}` : ""}</td>
                    <td className="py-2 whitespace-nowrap">{l.deal_value_eur ? evro(l.deal_value_eur) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="cc-panel p-5">
          <h2 className="text-lg font-bold">🎬 Линкове с видеа · {showcases.length}</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {showcases.map((s) => (
              <li key={s.id}>
                <b>{s.title}</b> · {s.video_ids.length} видео · 👀 {s.views}
                {s.last_viewed_at ? ` (последно ${fmt(s.last_viewed_at)})` : ""} ·{" "}
                <a href={showcaseUrl(partner.slug, s.code)} target="_blank" rel="noopener" className="underline">
                  отвори
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="cc-panel p-5">
          <h2 className="text-lg font-bold">📋 Активности</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {activities.slice(0, 150).map((a) => (
              <li key={a.id}>
                <span className="text-[var(--color-text-secondary)]">{fmt(a.created_at)}</span> · {a.outcome && a.outcome in ISHODI ? ISHODI[a.outcome as Ishod].label : KIND[a.kind] ?? a.kind}
                {a.lead_id ? ` · ${leadName.get(a.lead_id) ?? ""}` : ""}
                {a.body ? ` · ${a.body}` : ""}
                {a.kind === "payment_request" && a.meta ? ` · ${JSON.stringify(a.meta)}` : ""}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
