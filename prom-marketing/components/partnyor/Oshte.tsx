"use client";
import { preporakaText } from "@/lib/partnyor/tekstove";
import { vitrinaUrl } from "@/lib/partnyor/rules";
import type { PartnerLead, PartnerPublic } from "@/lib/partnyor/types";
import { KopiraiViber } from "./ui";

/** „📄 Договор“ — примерният договор, попълнен с данните на фирмата. */
export function Dogovor({ token, leads }: { token: string; leads: PartnerLead[] }) {
  return (
    <section className="pt-card">
      <h2>📄 Примерен договор</h2>
      <p className="pt-muted" style={{ marginTop: 0 }}>
        Отвори договора за фирмата, натисни „Печат“ и избери „Запази като PDF“. Окончателният договор се потвърждава от Ивайло.
      </p>
      {leads.map((l) => (
        <a key={l.id} className="pt-b sm full" style={{ marginTop: 8, justifyContent: "flex-start" }} href={`/partnyor/${token}/dogovor?lead=${l.id}`} target="_blank" rel="noopener">
          📄 {l.company}
        </a>
      ))}
      <a className="pt-b sm full" style={{ marginTop: 8 }} href={`/partnyor/${token}/dogovor`} target="_blank" rel="noopener">
        📄 Празен договор
      </a>
    </section>
  );
}

/** „🤝 Препоръчай ни“ — личната страничка на партньора за познати. */
export function Preporachai({ partner }: { partner: PartnerPublic }) {
  const text = preporakaText(partner.slug);
  return (
    <section className="pt-card">
      <h2>🤝 Препоръчай ни</h2>
      <p style={{ marginTop: 0 }}>
        Това е твоята страничка с видео отзивите и твоя телефон. Прати я на познати бизнесмени. Кой я е отворил, се вижда по гледанията.
      </p>
      <p style={{ wordBreak: "break-all" }}>
        <a className="pt-tel" href={vitrinaUrl(partner.slug)} target="_blank" rel="noopener">
          {vitrinaUrl(partner.slug)}
        </a>
      </p>
      <p className="pt-muted">
        👀 Отворена {partner.vitrina_views} {partner.vitrina_views === 1 ? "път" : "пъти"}
        {partner.vitrina_last_viewed_at ? `, последно ${new Date(partner.vitrina_last_viewed_at).toLocaleString("bg-BG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" })}` : ""}
      </p>
      <div className="pt-item" style={{ whiteSpace: "pre-wrap" }}>{text}</div>
      <KopiraiViber text={text} />
    </section>
  );
}
