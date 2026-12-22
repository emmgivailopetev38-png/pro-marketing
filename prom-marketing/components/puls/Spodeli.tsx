"use client";
import { Share2 } from "lucide-react";

/** Споделя адреса на демото; без меню за споделяне — копира го. */
export function Spodeli({ saobshti }: { saobshti: (t: string) => void }) {
  const spodeli = async () => {
    const url = `${window.location.origin}/puls/demo`;
    try {
      if (navigator.share) { await navigator.share({ title: "Пулс · демо", url }); return; }
      await navigator.clipboard.writeText(url);
      saobshti("Адресът на демото е копиран.");
    } catch (e) {
      if ((e as DOMException)?.name !== "AbortError") saobshti(`Копирай адреса ръчно: ${url}`);
    }
  };
  return <button type="button" className="puls-buton" onClick={() => void spodeli()}><Share2 aria-hidden="true" />Сподели демото</button>;
}
