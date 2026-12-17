"use client";
import { useActionState, useState } from "react";
import { dobaviDemoAction, otkazhiDemoAction, poruchaiDemoAction, type DemoStanje } from "@/app/ekip/liid/[id]/demo-actions";
import { STATUS_ZNACHKA, ZADANIE_MAX, ZADANIE_MIN, type ZayavkaStatus } from "@/lib/demo/zayavki-rules";
import { CopyLink } from "./KalendarTools";
import { DemoSaobshtenie } from "./DemoSaobshtenie";
import { ekBadge, type EkTone } from "./ui";

export interface ZayavkaKarton {
  id: string;
  vid: "novo" | "popravka";
  popravka_na: string | null;
  status: ZayavkaStatus;
  poruchal_ime: string;
  created_at: string;
  vzeta_at: string | null;
  zadanie: string;
  belezhka: string | null;
  saobshtenie_klient: string | null;
  tema: string | null;
  /** личният линк (с ?k=), когато е готово */
  url: string | null;
}

const NACHALO: DemoStanje = { status: "nachalo" };
const POLE = "w-full rounded-lg border border-white/15 bg-black/20 px-2.5 py-2 text-sm";
const BTN = "inline-flex min-h-10 items-center rounded-xl border px-3.5 py-2 text-sm font-semibold disabled:opacity-50";
const TON: Record<ZayavkaStatus, EkTone> = { nova: "sky", v_rabota: "violet", gotovo: "emerald", problem: "amber", otkazana: "neutral" };
const OTVORENI: ZayavkaStatus[] = ["nova", "v_rabota", "problem"];
const koga = (iso: string) => new Date(iso).toLocaleString("bg-BG", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
const chas = (iso: string) => new Date(iso).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });

function Znachka({ z }: { z: ZayavkaKarton }) {
  const tekst =
    z.status === "nova"
      ? `${STATUS_ZNACHKA.nova} · ${z.poruchal_ime} · ${koga(z.created_at)}`
      : z.status === "v_rabota"
        ? `⚙️ Строи се от ${z.vzeta_at ? chas(z.vzeta_at) : "сега"}`
        : STATUS_ZNACHKA[z.status];
  return <span className={ekBadge(TON[z.status])}>{tekst}</span>;
}

/** Допълване и отказ на отворена поръчка. */
function OtvorenaForma({ z, contactId }: { z: ZayavkaKarton; contactId: string }) {
  const [d, dobavi, dobavya] = useActionState(dobaviDemoAction, NACHALO);
  const [o, otkazhi, otkazva] = useActionState(otkazhiDemoAction, NACHALO);
  const mozheOtkaz = z.status === "nova" || z.status === "problem";
  return (
    <div className="mt-2 space-y-1.5">
      <form action={dobavi} className="space-y-1.5">
        <input type="hidden" name="id" value={z.id} />
        <input type="hidden" name="contact_id" value={contactId} />
        <label htmlFor={`dob-${z.id}`} className="text-xs font-semibold">
          ➕ Добави към поръчката
        </label>
        <textarea id={`dob-${z.id}`} name="tekst" rows={3} maxLength={2000} placeholder="Какво още каза клиентът, какво липсва" className={POLE} />
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={dobavya} className={`${BTN} border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)]`}>
            {dobavya ? "Добавям…" : "➕ Добави"}
          </button>
          {d.status === "ok" && <span className="text-xs text-emerald-300">✅ {d.saobshtenie}</span>}
          {d.status === "greshka" && <span className="text-xs text-rose-300">{d.greshka}</span>}
        </div>
      </form>
      {mozheOtkaz && (
        <form action={otkazhi} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={z.id} />
          <input type="hidden" name="contact_id" value={contactId} />
          <button disabled={otkazva} className="min-h-9 px-1 text-xs text-rose-300 underline disabled:opacity-50">
            ✖ Откажи поръчката
          </button>
          {o.status === "greshka" && <span className="text-xs text-rose-300">{o.greshka}</span>}
        </form>
      )}
    </div>
  );
}

/** Формата „🎁 Поръчай демо“ / „✏️ Поправки по демото“. */
function NovaPoruchka({
  contactId,
  bookingId,
  zapisUrl,
  vtori,
  demota,
  zaetiIzbori,
  otvorena,
}: {
  contactId: string;
  bookingId: string | null;
  zapisUrl: string | null;
  vtori: string | null;
  demota: Array<{ path: string; tema: string }>;
  zaetiIzbori: Set<string>;
  otvorena: boolean;
}) {
  const [open, setOpen] = useState(otvorena);
  const izbori = [{ v: "novo", label: "🎁 Ново демо" }, ...demota.map((d) => ({ v: d.path, label: `✏️ Поправки: ${d.tema}` }))].filter((x) => !zaetiIzbori.has(x.v));
  const [izbor, setIzbor] = useState(izbori[0]?.v ?? "novo");
  const [zadanie, setZadanie] = useState("");
  const [st, run, pending] = useActionState(poruchaiDemoAction, NACHALO);

  if (st.status === "ok") return <p className="mt-2 text-sm font-semibold text-emerald-300">✅ {st.saobshtenie}</p>;
  if (izbori.length === 0) return null;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${BTN} mt-2 border-violet-400/60 bg-violet-500/15 text-violet-100`}>
        {demota.length > 0 ? "🎁 Поръчай демо или поправки" : "🎁 Поръчай демо"}
      </button>
    );
  }
  const popravka = izbor !== "novo";
  return (
    <form action={run} className="mt-3 space-y-2 rounded-xl border border-violet-400/30 bg-violet-500/[0.05] p-3">
      <input type="hidden" name="contact_id" value={contactId} />
      {bookingId && <input type="hidden" name="booking_id" value={bookingId} />}
      <input type="hidden" name="vid" value={popravka ? "popravka" : "novo"} />
      {popravka && <input type="hidden" name="popravka_na" value={izbor} />}
      {izbori.length > 1 && (
        <select aria-label="Какво поръчваш" value={izbor} onChange={(e) => setIzbor(e.target.value)} className={POLE}>
          {izbori.map((x) => (
            <option key={x.v} value={x.v}>
              {x.label}
            </option>
          ))}
        </select>
      )}
      <label htmlFor={`zad-${contactId}`} className="block text-xs font-semibold">
        {popravka ? "Какво да поправим?" : "Заданието"}
      </label>
      <textarea
        id={`zad-${contactId}`}
        name="zadanie"
        rows={7}
        required
        minLength={ZADANIE_MIN}
        maxLength={ZADANIE_MAX}
        value={zadanie}
        onChange={(e) => setZadanie(e.target.value)}
        placeholder={
          popravka
            ? "Какво каза клиентът за демото: какво да сменим, какво липсва, какво да махнем."
            : "Какво иска клиентът? С неговите думи: какво го боли, какво иска да получи, кой какво прави във фирмата, числата му, какво НЕ иска сега."
        }
        className={POLE}
      />
      <p className={`text-[11px] ${zadanie.trim().length < ZADANIE_MIN ? "text-amber-300" : "text-[var(--color-text-tertiary)]"}`}>
        {zadanie.trim().length} / {ZADANIE_MAX} знака{zadanie.trim().length < ZADANIE_MIN ? ` · поне ${ZADANIE_MIN}` : ""}
      </p>
      <label htmlFor={`zap-${contactId}`} className="block text-xs font-semibold">
        Линк към записа на срещата
      </label>
      <input id={`zap-${contactId}`} name="zapis_url" type="url" defaultValue={zapisUrl ?? ""} placeholder="https://fathom.video/…" className={POLE} />
      <label htmlFor={`vtori-${contactId}`} className="block text-xs font-semibold">
        Кога е вторият разговор
      </label>
      <input id={`vtori-${contactId}`} name="vtori_razgovor" type="datetime-local" defaultValue={vtori ?? ""} className={POLE} />
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button disabled={pending || zadanie.trim().length < ZADANIE_MIN} className={`${BTN} border-violet-400/60 bg-violet-500/20 text-violet-100`}>
          {pending ? "Поръчвам…" : popravka ? "✏️ Поръчай поправките" : "🎁 Поръчай демо"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-9 px-2 text-xs text-[var(--color-text-tertiary)] underline">
          Затвори
        </button>
      </div>
      {st.status === "greshka" && <p className="text-xs text-rose-300">{st.greshka}</p>}
    </form>
  );
}

/** 🎁 Поръчките за лично демо в картона (17.12.2026). */
export function DemoZayavki(p: {
  contactId: string;
  zayavki: ZayavkaKarton[];
  demota: Array<{ path: string; tema: string }>;
  mozhe: boolean;
  bookingId: string | null;
  zapisUrl: string | null;
  vtori: string | null;
  otvorena: boolean;
  imeil: string | null;
  ime: string;
}) {
  const zaeti = new Set(p.zayavki.filter((z) => OTVORENI.includes(z.status)).map((z) => (z.vid === "novo" ? "novo" : z.popravka_na ?? "")));
  const vidimi = p.zayavki.filter((z) => z.status !== "otkazana").concat(p.zayavki.filter((z) => z.status === "otkazana").slice(0, 2));
  return (
    <div className="space-y-2">
      {vidimi.length > 0 && (
        <ul className="space-y-2">
          {vidimi.map((z) => (
            <li key={z.id} className="rounded-xl border border-white/10 bg-black/10 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Znachka z={z} />
                {z.vid === "popravka" && <span className={ekBadge("neutral")}>✏️ поправки</span>}
                {z.status !== "nova" && <span className="text-[11px] text-[var(--color-text-tertiary)]">поръча {z.poruchal_ime} · {koga(z.created_at)}</span>}
              </div>
              {z.status === "problem" && z.belezhka && <p className="mt-1.5 text-sm text-amber-200">⚠️ Трябва още от теб: {z.belezhka}</p>}
              {z.status === "gotovo" && z.url && (
                <>
                  <p className="mt-1.5 text-sm font-semibold">🎁 {z.tema ?? "Демото"}</p>
                  <a href={z.url} target="_blank" rel="noreferrer" className="block break-all text-xs text-[var(--color-accent-cyan)] underline">
                    {z.url}
                  </a>
                  <div className="mt-1.5">
                    <CopyLink url={z.url} label="📋 Копирай линка" />
                  </div>
                  <DemoSaobshtenie id={z.id} contactId={p.contactId} url={z.url} saobshtenie={z.saobshtenie_klient} imeil={p.imeil} temaDefault={`Демото за ${p.ime}`} mozhe={p.mozhe} />
                </>
              )}
              {OTVORENI.includes(z.status) && (
                <details className="mt-1.5 text-xs">
                  <summary className="cursor-pointer text-[var(--color-text-tertiary)]">Заданието</summary>
                  <p className="mt-1 whitespace-pre-line">{z.zadanie}</p>
                </details>
              )}
              {p.mozhe && OTVORENI.includes(z.status) && <OtvorenaForma z={z} contactId={p.contactId} />}
            </li>
          ))}
        </ul>
      )}
      {p.mozhe ? (
        <NovaPoruchka contactId={p.contactId} bookingId={p.bookingId} zapisUrl={p.zapisUrl} vtori={p.vtori} demota={p.demota} zaetiIzbori={zaeti} otvorena={p.otvorena} />
      ) : (
        vidimi.length === 0 && <p className="text-xs text-[var(--color-text-tertiary)]">Още няма поръчани демота.</p>
      )}
    </div>
  );
}
