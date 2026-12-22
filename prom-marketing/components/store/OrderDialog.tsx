"use client";
/* =====================================================================
   OrderDialog — бутон „Поръчай сега” + мини форма (име, имейл, телефон,
   бележка) за мигновена поръчка на услуга. POST /api/order → CRM +
   имейли. Работи навсякъде, където има услуга за продаване.
   ===================================================================== */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShoppingCart, X } from "lucide-react";
import { track } from "@/lib/analytics/track";
import { ga4Event, gadsConversion } from "@/lib/google/gtag-client";
import { track as pixelTrack } from "@/lib/meta/pixel-client";

export function OrderDialog({
  service,
  buttonLabel = "Поръчай сега",
  className,
}: {
  /** Името на услугата — влиза в поръчката и в CRM активитито. */
  service: string;
  buttonLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  // 22.12.2026: прозорецът излиза в обвивката на страницата. В картата с появяване при скрол
  // (translate) fixed се мереше спрямо самата карта и прозорецът се режеше.
  const [myasto, setMyasto] = useState<HTMLElement | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    track("store_order_submitted", { service });
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: name, email, phone, service, note }),
      });
      if (!res.ok) throw new Error("bad");
      pixelTrack("Lead", { params: { content_name: "store_order", content_category: service } });
      gadsConversion("lead");
      ga4Event("generate_lead", { form: "OrderDialog" });
      setState("done");
    } catch {
      setState("error");
    }
  }

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          setMyasto(e.currentTarget.closest<HTMLElement>(".pm-zeleno") ?? document.body);
          setOpen(true);
          track("store_order_opened", { service });
        }}
        className={
          className ?? "pm-btn w-full"
        }
      >
        <ShoppingCart className="h-[18px] w-[18px]" aria-hidden />
        {buttonLabel}
      </button>

      {open && myasto && createPortal(
        <div
          className="pm-overlay fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Поръчка: ${service}`}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[16px] border border-[var(--pm-line)] bg-white p-5 text-left md:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="vc-etiket !mb-1.5">Поръчка · без предплащане</p>
                <h3 className="text-[21px] font-extrabold leading-snug text-[var(--pm-ink)]">{service}</h3>
              </div>
              <button
                type="button"
                aria-label="Затвори"
                onClick={() => setOpen(false)}
                className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--pm-mut)] hover:bg-[var(--pm-soft)]"
              >
                <X className="h-6 w-6" aria-hidden />
              </button>
            </div>

            {state === "done" ? (
              <div className="py-5 text-center" role="status">
                <p className="text-4xl">🎉</p>
                <h4 className="mt-3 text-[21px] font-extrabold text-[var(--pm-ink)]">Поръчката е приета!</h4>
                <p className="mx-auto mt-2 max-w-xs text-[16px] leading-relaxed text-[var(--pm-mut)]">
                  Ще ти позвъним в следващите часове, за да уточним детайлите и да стартираме.
                  Провери и пощата си.
                </p>
                <button type="button" onClick={() => setOpen(false)} className="pm-btn-sec mt-5 cursor-pointer">
                  Готово
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="grid gap-3">
                <input className="w-full" placeholder="Твоето име" aria-label="Твоето име" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                <input className="w-full" placeholder="Имейл" aria-label="Имейл" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                <input className="w-full" placeholder="Телефон (за уточняване на детайлите)" aria-label="Телефон" type="tel" required minLength={6} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
                <textarea className="w-full resize-none" placeholder="Бележка (по желание): за какъв бизнес е, срокове…" aria-label="Бележка" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
                <button type="submit" disabled={state === "sending"} className="pm-btn w-full disabled:opacity-60">
                  {state === "sending" ? "Изпращаме…" : "Потвърди поръчката →"}
                </button>
                {state === "error" && <p role="alert" className="text-[16px] font-semibold text-[var(--pm-red-d)]">Нещо се обърка — опитай пак.</p>}
                <p className="vc-usloviya !mt-0 text-center">
                  Без предварително плащане — първо се чуваме и уточняваме, после плащаш.{" "}
                  <a href="/usloviya-kursove" target="_blank">Условия</a>
                </p>
              </form>
            )}
          </div>
        </div>,
        myasto,
      )}
    </>
  );
}
