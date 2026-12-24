"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { useNovOpit } from "@/components/admin/predpazitel/nov-opit";
import { isDemoAdminPath } from "@/lib/admin/demo-paths";

/**
 * Страница за грешка вътре в /admin: менюто остава, а на мястото на счупената
 * страница излиза кратко обяснение с бутон за нов опит.
 */
export default function AdminGreshka({ error, retry, reset }: { error: unknown; retry: () => void; reset: () => void }) {
  const { opitai, chaka, bezMrezha } = useNovOpit(retry, reset);
  const pat = usePathname() ?? "";
  useEffect(() => {
    console.error("[admin] Страницата не се зареди.", error);
  }, [error]);

  const kod =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  /* Гледащият „Демо“ няма достъп до клиентите, а на самата страница с клиентите линкът би сочил към нея. */
  const izhod = isDemoAdminPath(pat) ? null : pat === "/admin/clients" ? { kam: "/admin", ime: "Към таблото" } : { kam: "/admin/clients", ime: "Към клиентите" };

  return (
    <div className="space-y-6 p-6 md:p-10">
      <h1 className="cc-title">Тази страница не се зареди</h1>
      <div className="cc-panel space-y-4 p-5">
        <p>
          {bezMrezha
            ? "Няма интернет. Опитай пак, когато се върне."
            : "Останалите страници работят. Опитай пак, а ако не стане, отвори друга страница от менюто."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="cc-btn cc-btn-primary" disabled={chaka} onClick={opitai}>
            {chaka ? "Опитвам…" : "Опитай пак"}
          </button>
          {izhod ? (
            /* Обикновен линк с пълно зареждане: линк на рутера към същия адрес не маха тази страница. */
            <a href={izhod.kam} className="cc-btn">
              {izhod.ime}
            </a>
          ) : null}
        </div>
        {kod ? <p className="hud">Код на грешката: {kod}</p> : null}
      </div>
    </div>
  );
}
