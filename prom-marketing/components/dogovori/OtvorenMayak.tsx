"use client";
import { useEffect } from "react";

/**
 * Отбелязва, че клиентът е отворил договора: след 2 s на страницата, веднъж. Никога при самото
 * зареждане: прегледът на линка във Viber и скенерът на пощата също я зареждат, но не пускат JS.
 * Токенът пътува в тялото, не в адреса.
 */
export function OtvorenMayak({ token }: { token: string }) {
  useEffect(() => {
    const t = setTimeout(() => {
      void fetch("/api/tracking/dogovor-view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        keepalive: true,
      }).catch(() => {});
    }, 2000);
    return () => clearTimeout(t);
  }, [token]);
  return null;
}
