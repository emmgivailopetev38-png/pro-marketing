"use client";
import { useEffect, useState, type FormEvent } from "react";
import { track } from "@/lib/analytics/track";
import { ga4Event, gadsConversion } from "@/lib/google/gtag-client";
import { BOOKING_BEZ_CHASOVE, BOOKING_BEZ_KALENDAR } from "@/lib/leads/zvani-chovek";
import { LichniDanni } from "@/components/landing/v2/LichniDanni";
import s from "./booking.module.css";

/** /booking без нито един час за избор: човекът оставя телефон, вместо да си тръгне. Звъни човек. */
export function OstaviTelefon({ greshka }: { greshka: boolean }) {
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"gotov" | "prashta" | "prieto" | "greshka">("gotov");

  // Рекламите не бива да водят към празен календар, без никой да разбере.
  useEffect(() => {
    track("booking_bez_chasove", { prichina: greshka ? "greshka" : "izcherpani" });
  }, [greshka]);

  async function prati(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "prashta") return;
    if (phone.replace(/\D/g, "").length < 8) {
      setStatus("greshka");
      return;
    }
    setStatus("prashta");
    try {
      const res = await fetch("/api/leads/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message: greshka ? BOOKING_BEZ_KALENDAR : BOOKING_BEZ_CHASOVE }),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !j?.ok) {
        setStatus("greshka");
        return;
      }
      setStatus("prieto");
      track("booking_ostaven_telefon");
      gadsConversion("lead");
      ga4Event("generate_lead", { form: "BookingBezChasove" });
    } catch {
      setStatus("greshka");
    }
  }

  if (status === "prieto") {
    return (
      <p role="status" className={s.telPrieto}>
        Прието. Звъним ти в работно време, от понеделник до петък, и избираме час.
      </p>
    );
  }
  return (
    <form onSubmit={prati} className={`${s.forma} ${s.telForma}`} aria-label="Остави телефон">
      <div className={s.pole}>
        <label htmlFor="bk-tel">Телефон</label>
        <input
          id="bk-tel"
          className="ph-no-capture"
          type="tel"
          required
          maxLength={40}
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <button type="submit" disabled={status === "prashta"} className="pm-btn disabled:opacity-60">
        {status === "prashta" ? "Изпращам…" : "Обадете ми се"}
      </button>
      {status === "greshka" ? (
        <p role="alert" className={s.greshka}>
          Не се изпрати. Провери телефона (поне 8 цифри) и опитай пак.
        </p>
      ) : null}
      <LichniDanni className={s.danni} />
    </form>
  );
}
