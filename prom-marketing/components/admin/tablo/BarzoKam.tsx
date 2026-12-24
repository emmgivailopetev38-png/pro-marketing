import { ChevronDown } from "lucide-react";
import Link from "next/link";

import type { TabloModel } from "@/lib/admin/tablo/model";
import { broi, chislo, evro } from "@/lib/viz/format";

type Chip = { href: string; ime: string; pod: string; losho?: boolean };
const NE = "не се зареди";

/** Всички преки пътища от старото табло, плюс тези от плочките му: нито един линк не е изчезнал. */
function grupi(m: TabloModel): { ime: string; chipove: Chip[] }[] {
  const { prodazhbi: p, dnes: d, pari, povtaryashto: r } = m;
  return [
    {
      ime: "Хора и продажби",
      chipove: [
        { href: "/admin/clients", ime: "Клиенти", pod: p ? `${chislo(p.aktivni)} активни` : "всички контакти" },
        { href: "/admin/new-leads", ime: "Нови лийдове", pod: p ? `${chislo(p.novi72)} за 72 часа` : NE, losho: !p },
        { href: "/admin/moi-novi", ime: "Моите нови", pod: m.moiNovi === null ? NE : `${chislo(m.moiNovi)} за 7 дни`, losho: m.moiNovi === null },
        { href: "/admin/bookings", ime: "Срещи", pod: p ? broi(p.predstoyashti, "предстояща", "предстоящи") : NE },
        { href: "/admin/leads", ime: "Лийдове от Meta", pod: !d ? NE : d.netarseniMeta > 0 ? `${chislo(d.netarseniMeta)} нетърсени` : "всички са потърсени", losho: !d || d.netarseniMeta > 0 },
        { href: "/admin/follow-up", ime: "За обаждане", pod: !d ? NE : d.zaChuvane > 0 ? `${chislo(d.zaChuvane)} чакат днес` : "никой не чака", losho: !d || d.zaChuvane > 0 },
        { href: "/admin/zvanene", ime: "Звънене", pod: "гласовият агент" },
        { href: "/admin/email", ime: "Имейли", pod: "прати към клиент" },
        { href: "/admin/ads", ime: "Реклами", pod: "кампании в Meta" },
        { href: "/admin/konversii", ime: "Докъде стигат", pod: "пълният анализ" },
        { href: "/ekip/dashboard", ime: "Таблото на екипа", pod: "7 дни" },
        { href: "/admin/deck", ime: "Командна палуба", pod: "всичко на един екран" },
      ],
    },
    {
      ime: "Пари и документи",
      chipove: [
        { href: "/admin/accounting", ime: "Счетоводно табло", pod: "приходи и плащания" },
        { href: "/admin/invoices", ime: "Фактури", pod: !pari ? NE : pari.neplateniBroi > 0 ? `${chislo(pari.neplateniBroi)} чакат плащане` : "всичко е платено" },
        { href: "/admin/payments", ime: "Плащания", pod: "какво е влязло" },
        { href: "/admin/manual-review", ime: "Ръчна проверка", pod: m.rachnaProverka === null ? NE : m.rachnaProverka > 0 ? `${chislo(m.rachnaProverka)} отворени` : "чисто", losho: !!m.rachnaProverka },
        { href: "/admin/expenses", ime: "Разходи", pod: "към доставчици" },
        { href: "/admin/recurring", ime: "Абонаменти", pod: r?.abonamentiBroi ? `${chislo(r.abonamentiBroi)} активни, ${evro(r.abonamenti)} на месец` : "месечни услуги" },
        { href: "/admin/gps", ime: "GPS устройства", pod: r?.gpsBroi ? `${chislo(r.gpsBroi)} активни, ${evro(r.gps)} на месец` : "монтажи, история" },
        { href: "/admin/pari", ime: "Пари", pod: "кредити и падежи" },
        { href: "/admin/offers", ime: "Оферти", pod: m.dostavka ? `${chislo(m.dostavka.oferti)} отворени` : NE },
        { href: "/admin/projects", ime: "Проекти", pod: m.dostavka ? `${chislo(m.dostavka.aktivni)} активни` : NE },
        { href: "/admin/documents", ime: "Документи", pod: "фактури, разчитане" },
        { href: "/admin/meta-ads", ime: "Анализ на Meta", pod: "рекламите днес" },
      ],
    },
    {
      ime: "Канали и автоматизация",
      chipove: [
        { href: "/admin/social", ime: "Социални мрежи", pod: "готово за свързване" },
        { href: "/admin/chatbots", ime: "Чатботове", pod: "знания и разговори" },
        { href: "/admin/whatsapp", ime: "WhatsApp", pod: "чака потвърждение" },
        { href: "/admin/demo", ime: "Демо за клиенти", pod: "публични мостри" },
      ],
    },
  ];
}

export function BarzoKam({ m }: { m: TabloModel }) {
  const g = grupi(m);
  return (
    <details className="cc-panel tbl-sgunato">
      <summary><ChevronDown size={18} aria-hidden /> Бързо към <small>{g.reduce((s, x) => s + x.chipove.length, 0)} страници</small></summary>
      <nav className="tbl-sgunato-telo" aria-label="Бързо към">
        {g.map((x) => (
          <div key={x.ime} className="tbl-barzo">
            <h3>{x.ime}</h3>
            <div>
              {x.chipove.map((c) => (
                <Link key={c.href} href={c.href} prefetch={false} className="cc-chip">
                  <b>{c.ime}</b> <span data-losho={c.losho || undefined}>{c.pod}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </details>
  );
}
