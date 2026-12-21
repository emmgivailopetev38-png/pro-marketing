"use client";
import { useState } from "react";
import { DOGOVOR_VIDOVE, preporakaText, type DogovorVid } from "@/lib/partnyor/tekstove";
import { vitrinaUrl } from "@/lib/partnyor/rules";
import type { PartnerLead, PartnerPublic } from "@/lib/partnyor/types";
import { KopiraiViber } from "./ui";

/** „📄 Договор“ — бързите договори: избираш вида, после фирмата или празен. */
export function Dogovor({ token, leads }: { token: string; leads: PartnerLead[] }) {
  // „auto“: видът се избира по услугата от искането за проформа (иначе изработка).
  const [vid, setVid] = useState<DogovorVid | "auto">("auto");
  const d = vid === "auto" ? null : DOGOVOR_VIDOVE[vid];
  return (
    <section className="pt-card">
      <h2>📄 Бързи договори</h2>
      <p className="pt-muted" style={{ marginTop: 0 }}>
        Избери вида, после фирмата. Договорът излиза с нейните данни. Натисни „Печат“ и избери „Запази като PDF“. Празните места (____) ги попълваш на ръка. Окончателния договор го потвърждава Ивайло.
      </p>
      <div className="pt-row">
        <button type="button" className={`pt-b sm ${vid === "auto" ? "go" : ""}`} onClick={() => setVid("auto")}>
          ✨ По услугата
        </button>
        {(Object.keys(DOGOVOR_VIDOVE) as DogovorVid[]).map((k) => (
          <button key={k} type="button" className={`pt-b sm ${vid === k ? "go" : ""}`} onClick={() => setVid(k)}>
            {DOGOVOR_VIDOVE[k].ime}
          </button>
        ))}
      </div>
      <p style={{ margin: "10px 0 0" }}>
        {d ? (
          <>
            <b>{d.zaglavie}</b>
            <br />
            <span className="pt-muted">За: {d.za}</span>
          </>
        ) : (
          <span className="pt-muted">Видът се избира сам по услугата, която си поискала в „💳 Проформа / линк“. Ако още няма такова искане, излиза договор за изработка.</span>
        )}
      </p>
      {leads.map((l) => (
        <a key={l.id} className="pt-b sm full" style={{ marginTop: 8, justifyContent: "flex-start" }} href={`/partnyor/${token}/dogovor?lead=${l.id}${vid === "auto" ? "" : `&vid=${vid}`}`} target="_blank" rel="noopener">
          📄 {l.company}
        </a>
      ))}
      <a className="pt-b sm full" style={{ marginTop: 8 }} href={`/partnyor/${token}/dogovor?vid=${vid === "auto" ? "izrabotka" : vid}`} target="_blank" rel="noopener">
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
