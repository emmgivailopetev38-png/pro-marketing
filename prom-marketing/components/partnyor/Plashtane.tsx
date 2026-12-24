"use client";
import { useState } from "react";
import { MIN_CENA, USLUGI, evro } from "@/lib/site/targovci";
import { imeNaUsluga } from "@/lib/partnyor/narachnik";
import { PLASHTANE_VID, type PlashtaneVid } from "@/lib/partnyor/rules";
import type { PartnerLead } from "@/lib/partnyor/types";
import type { useApi } from "./ui";

/**
 * „💳 Поискай проформа / линк за плащане“ — партньорът не издава нищо:
 * данните отиват при Ивайло (Telegram), той издава проформата или Stripe линка.
 */
export function Plashtane({ lead, api, onDone }: { lead: PartnerLead; api: ReturnType<typeof useApi>; onDone: () => void }) {
  const [f, setF] = useState({ firma: lead.company, eik: "", mol: lead.person ?? "", adres: "", email: lead.email ?? "", usluga: USLUGI[0].id, suma: "", note: "" });
  const [vid, setVid] = useState<PlashtaneVid>("proforma");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const u = USLUGI.find((x) => x.id === f.usluga);
  // Маркетингът е инсталация + месечна такса; сумата в полето е само инсталацията.
  const sTaksa = Boolean(u?.mesechnoKakvo);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const suma = Number(f.suma.replace(",", ".").replace(/\s/g, ""));
    const r = await api.send(`lead:${lead.id}`, { action: "payment", lead_id: lead.id, ...f, suma, vid });
    if (r) onDone();
  }

  return (
    <form onSubmit={submit} className="pt-card" style={{ background: "rgba(34,211,238,.05)" }}>
      <h2>💳 Как плаща клиентът</h2>
      <p className="pt-muted" style={{ marginTop: 0 }}>
        Плаща се на 2 части, с проформа фактура или линк за плащане с карта (Stripe). Ти само пращаш данните, Ивайло издава документа.
      </p>
      <div className="pt-grid2">
        {(Object.keys(PLASHTANE_VID) as PlashtaneVid[]).map((v) => (
          <button key={v} type="button" className={`pt-b sm ${vid === v ? "go" : ""}`} onClick={() => setVid(v)}>
            {v === "proforma" ? "🧾 Проформа" : "💳 Stripe линк"}
          </button>
        ))}
      </div>
      <label className="pt-lbl">Фирма</label>
      <input className="pt-in" required maxLength={120} value={f.firma} onChange={set("firma")} />
      <div className="pt-grid2">
        <div>
          <label className="pt-lbl">ЕИК {vid === "proforma" ? "*" : ""}</label>
          <input className="pt-in" inputMode="numeric" maxLength={13} required={vid === "proforma"} value={f.eik} onChange={set("eik")} />
        </div>
        <div>
          <label className="pt-lbl">МОЛ</label>
          <input className="pt-in" maxLength={120} value={f.mol} onChange={set("mol")} />
        </div>
      </div>
      <label className="pt-lbl">Адрес</label>
      <input className="pt-in" maxLength={300} value={f.adres} onChange={set("adres")} />
      <label className="pt-lbl">Имейл (там отива документът)</label>
      <input className="pt-in" type="email" maxLength={120} value={f.email} onChange={set("email")} />
      <label className="pt-lbl">Услуга</label>
      <select className="pt-sel" value={f.usluga} onChange={set("usluga")}>
        {USLUGI.map((x) => (
          <option key={x.id} value={x.id}>
            {imeNaUsluga(x)}
          </option>
        ))}
      </select>
      {u && (
        <p className="pt-muted" style={{ margin: "4px 0 0" }}>
          {sTaksa ? "Инсталация" : "Цена"}: {u.ot ? "от " : ""}
          {evro(u.cena)} без ДДС{u.primer ? ", по оферта" : ""}
          {u.mesechno ? ` · после ${sTaksa ? "такса" : "поддръжка"} ${evro(u.mesechno)} на месец` : ""}
        </p>
      )}
      <p className="pt-muted" style={{ margin: "4px 0 0" }}>
        {sTaksa ? "Пишеш цялата инсталация, без месечната такса." : "Пишеш цялата цена."} Ивайло прави първата проформа за 50 %, другите 50 % са след свършената работа.
      </p>
      <label className="pt-lbl">{sTaksa ? "Инсталацията в евро, без ДДС *" : "Цената на сделката в евро, без ДДС *"}</label>
      <input className="pt-in" required inputMode="decimal" value={f.suma} onChange={set("suma")} placeholder={`напр. ${evro(MIN_CENA).replace(" €", "")}`} />
      <label className="pt-lbl">Бележка за Ивайло</label>
      <textarea className="pt-ta" maxLength={2000} value={f.note} onChange={set("note")} />
      <button className="pt-b go full" style={{ marginTop: 10 }} disabled={!!api.busy}>
        Изпрати на Ивайло
      </button>
    </form>
  );
}
