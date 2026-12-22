"use client";
import { useState } from "react";
import { track } from "@/lib/analytics/track";
import { track as pixelTrack } from "@/lib/meta/pixel-client";
import type { CheckoutProductId } from "@/lib/stripe/products";

/**
 * Бутон „Купи" → POST /api/checkout → redirect към Stripe Checkout.
 * Ако Stripe още не е конфигуриран (503), показва съобщението от API-то
 * вместо счупен поток.
 */
export function CheckoutButton({
  product,
  children,
  className,
}: {
  product: CheckoutProductId;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "loading">("idle");
  const [notice, setNotice] = useState<string | null>(null);

  async function buy() {
    if (state === "loading") return;
    setState("loading");
    setNotice(null);
    track("checkout_clicked", { product });
    pixelTrack("InitiateCheckout", { params: { content_name: product, currency: "EUR" } });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setNotice(data.error ?? "Нещо се обърка — опитай пак след малко.");
    } catch {
      setNotice("Нещо се обърка — опитай пак след малко.");
    }
    setState("idle");
  }

  return (
    <div>
      <button
        type="button"
        onClick={buy}
        disabled={state === "loading"}
        className={
          className ?? "pm-btn max-[559px]:w-full disabled:opacity-60"
        }
      >
        {state === "loading" ? "Отваряме плащането…" : children}
      </button>
      {notice && <p className="mt-3 text-[15px] font-semibold text-[var(--v2-err)]">{notice}</p>}
      <p className="vc-usloviya max-w-md">
        С продължаването приемаш{" "}
        <a href="/usloviya-kursove" target="_blank">
          Общите условия за онлайн курсове
        </a>{" "}
        и се съгласяваш с незабавен достъп до цифровото съдържание. Важи нашата 14-дневна
        гаранция „връщане на парите".
      </p>
    </div>
  );
}
