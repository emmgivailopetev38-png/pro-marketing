"use client";
import { useState } from "react";

/** Бутон „Копирай линка на портала“ в /admin/partnyori/<id>. */
export function KopiraiLink({ url, label }: { url: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="cc-btn"
      onClick={async () => {
        await navigator.clipboard.writeText(url).catch(() => null);
        setOk(true);
        setTimeout(() => setOk(false), 1800);
      }}
    >
      {ok ? "✅ Копирано" : label}
    </button>
  );
}
