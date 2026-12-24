"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Страница за грешка вътре в /admin: менюто остава, а на мястото на счупената
 * страница излиза кратко обяснение с бутон за нов опит.
 */
export default function AdminGreshka({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("[admin] Страницата не се зареди.", error);
  }, [error]);

  const kod =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <div className="space-y-6 p-6 md:p-10">
      <h1 className="cc-title">Тази страница не се зареди</h1>
      <div className="cc-panel space-y-4 p-5">
        <p>Останалите страници работят. Опитай пак, а ако не стане, отвори друга страница от менюто.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="cc-btn cc-btn-primary" onClick={() => retry()}>
            Опитай пак
          </button>
          <Link href="/admin/clients" prefetch={false} className="cc-btn">
            Към клиентите
          </Link>
        </div>
        {kod ? <p className="hud">Код на грешката: {kod}</p> : null}
      </div>
    </div>
  );
}
