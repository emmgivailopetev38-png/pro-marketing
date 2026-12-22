"use client";
import { useState } from "react";
import { BellRing } from "lucide-react";
import { pokaziDemoIzvestie } from "./useIzvestia";

export function DemoIzvestie() {
  const [otgovor, setOtgovor] = useState<string | null>(null);
  const [zaet, setZaet] = useState(false);
  const pokazi = async () => {
    setZaet(true);
    setOtgovor(await pokaziDemoIzvestie().catch(() => "Известието не се показа. Опитай пак."));
    setZaet(false);
  };
  return (
    <section className="puls-blok">
      <h2>Така идва известие</h2>
      <p>Важното стига до телефона веднага, дори когато приложението е затворено.</p>
      <button type="button" className="puls-buton" disabled={zaet} onClick={() => void pokazi()}><BellRing aria-hidden="true" />Покажи ми известие</button>
      <p role="status" className="puls-otgovor">{otgovor}</p>
    </section>
  );
}
