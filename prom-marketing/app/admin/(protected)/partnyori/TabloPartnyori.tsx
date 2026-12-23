import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { tekstNaGreshka } from "@/lib/supabase/log-greshki";
import { tabloPartnyori, type TabloPartnyorChisla, type TabloPartnyorRed } from "@/lib/partnyor/tablo-rules";

/**
 * „🤝 Партньори · други канали“ за таблото /admin (20.12.2026).
 *
 * ⛔ Изолация: това е СЪРВЪРЕН компонент (без "use client") в партньорската папка на /admin —
 * чете таблиците със service клиента и връща готов HTML. Нищо от партньорите не минава през
 * props на клиентски компонент, AdminShell или /ekip. Вика се само от app/admin/(protected)/page.tsx,
 * която вижда единствено собственикът (не е в DEMO_ADMIN_PATHS).
 * Няма включени партньори → нищо не се показва.
 */
export async function TabloPartnyori() {
  const redove = await zaredi().catch((e: unknown) => {
    console.error("[tablo] партньори:", tekstNaGreshka(e));
    return [] as TabloPartnyorRed[];
  });
  if (redove.length === 0) return null;
  return (
    <section className="cc-panel p-5" aria-label="Партньори · други канали">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold">🤝 Партньори · други канали</h3>
          <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">
            Външните търговци извън екипа · последните 7 дни, в скоби общо · не се виждат от екипа
          </p>
        </div>
        <Link href="/admin/partnyori" className="hud hover:text-[var(--color-accent-cyan)]">всички партньори →</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-[var(--color-text-tertiary)]">
              <th className="py-2 pr-3 font-medium">Партньор</th>
              <th className="px-2 py-2 text-right font-medium" title="Нови фирми (вписани от партньора)">Фирми</th>
              <th className="px-2 py-2 text-right font-medium" title="Отбелязани обаждания: вдигна или не вдигна">Обаждания</th>
              <th className="px-2 py-2 text-right font-medium" title="Поискани срещи с Ивайло и демо">Срещи · демо</th>
              <th className="px-2 py-2 text-right font-medium" title="Поръчани демота (готови общо)">Поръчки демо</th>
              <th className="px-2 py-2 text-right font-medium" title="Поискани проформи и линкове за Stripe">Проформа · Stripe</th>
              <th className="px-2 py-2 text-right font-medium" title="Фирми със статус „спечелена“ (общо)">Спечелени</th>
              <th className="px-2 py-2 text-right font-medium" title="Клиентите отвориха подбраните линкове">Клиенти гледаха</th>
              <th className="px-2 py-2 text-right font-medium" title="Гледания на страничката на партньора (общо)">Страничка</th>
              <th className="py-2 pl-2 text-right font-medium" title="Непрочетени съобщения от партньора">✉️</th>
            </tr>
          </thead>
          <tbody>
            {redove.map((r) => (
              <tr key={r.id} className="border-t border-[var(--color-border-default)]">
                <td className="py-2.5 pr-3">
                  <Link href={`/admin/partnyori/${r.id}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent-cyan)]">
                    {r.ime}
                  </Link>
                  {r.grad && <span className="ml-1.5 text-[11px] text-[var(--color-text-tertiary)]">{r.grad}</span>}
                </td>
                <Kletka s={r.sedmica} o={r.obshto} k="firmi" pod={`ръчно ${r.sedmica.firmiSama} (${r.obshto.firmiSama})`} />
                <Kletka s={r.sedmica} o={r.obshto} k="obazhdania" pod={r.obshto.interes > 0 ? `👍 интерес ${r.sedmica.interes} (${r.obshto.interes})` : undefined} />
                <Kletka s={r.sedmica} o={r.obshto} k="sreshti" />
                <Kletka s={r.sedmica} o={r.obshto} k="demoPoruchki" pod={r.demoGotovi > 0 ? `готови ${r.demoGotovi}` : undefined} />
                <Kletka s={r.sedmica} o={r.obshto} k="plashtania" />
                <td className="px-2 py-2.5 text-right font-mono tabular-nums">{r.specheleni}</td>
                <Kletka s={r.sedmica} o={r.obshto} k="gledania" />
                <td className="px-2 py-2.5 text-right font-mono tabular-nums">{r.stranichka}</td>
                <td className="py-2.5 pl-2 text-right font-mono tabular-nums" style={r.neprocheteni > 0 ? { color: "#e2574e", fontWeight: 700 } : undefined}>
                  {r.neprocheteni}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Kletka({ s, o, k, pod }: { s: TabloPartnyorChisla; o: TabloPartnyorChisla; k: keyof TabloPartnyorChisla; pod?: string }) {
  return (
    <td className="px-2 py-2.5 text-right align-top">
      <span className="font-mono font-semibold tabular-nums">{s[k]}</span>
      <span className="ml-1 font-mono text-[11px] text-[var(--color-text-tertiary)] tabular-nums">({o[k]})</span>
      {pod && <span className="block text-[10px] text-[var(--color-text-tertiary)]">{pod}</span>}
    </td>
  );
}

async function zaredi(): Promise<TabloPartnyorRed[]> {
  const sb = createServiceClient();
  const { data: ps, error: psErr } = await sb.from("partners").select("id, full_name, city, enabled, vitrina_views, last_seen_at").eq("enabled", true).order("created_at", { ascending: true });
  if (psErr) throw new Error(`partners: ${psErr.message}`);
  const partnyori = (ps ?? []) as Parameters<typeof tabloPartnyori>[0]["partnyori"];
  if (partnyori.length === 0) return [];
  const ids = partnyori.map((p) => p.id);
  const [firmi, akt, demo, msgs] = await Promise.all([
    allRows<{ partner_id: string; source: string | null; status: string; created_at: string }>((from, to) =>
      sb.from("partner_leads").select("partner_id, source, status, created_at").in("partner_id", ids).order("id").range(from, to),
    ),
    allRows<{ partner_id: string; kind: string; outcome: string | null; created_at: string }>((from, to) =>
      sb.from("partner_activities").select("partner_id, kind, outcome, created_at").in("partner_id", ids).order("id").range(from, to),
    ),
    allRows<{ partner_id: string; status: string; created_at: string }>((from, to) =>
      sb.from("partner_demo_zayavki").select("partner_id, status, created_at").in("partner_id", ids).order("id").range(from, to),
    ),
    sb.from("partner_messages").select("partner_id").in("partner_id", ids).eq("from_owner", false).is("read_at", null),
  ]);
  // Падне ли заявка, секцията се скрива: нули, показани като истински числа, лъжат.
  const greshka = firmi.error ?? akt.error ?? demo.error ?? msgs.error;
  if (greshka) throw new Error(`partner tablo: ${String((greshka as { message?: string }).message ?? greshka)}`);
  return tabloPartnyori({
    partnyori,
    firmi: firmi.rows,
    aktivnosti: akt.rows,
    demo: demo.rows,
    neprocheteni: (msgs.data ?? []) as Array<{ partner_id: string }>,
  });
}
