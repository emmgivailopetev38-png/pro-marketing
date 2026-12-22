"use client";
import { useState } from "react";
import { BellRing } from "lucide-react";
import type { PulsUstroistvo } from "@/lib/puls/types";
import { greshkaTekst, pulsApi } from "./api";
import { useIzvestia, type IzvestiaSastoyanie } from "./useIzvestia";
import { chasOt, dataDalga } from "./vreme";

const TEKST: Record<Exclude<IzvestiaSastoyanie, "iphone-instalirai">, string> = {
  proveriavam: "Проверявам това устройство…",
  vklyucheni: "✅ Включени са на това устройство.",
  izklyucheni: "На това устройство още са изключени.",
  otkazani: "Спрени са от настройките на устройството. На телефон: Настройки → Известия → Пулс → разреши. На компютър: иконата вляво от адреса → Известия → Разреши. После се върни тук.",
  "nyama-podrazhka": "Този браузър не поддържа известия. Отвори приложението в Chrome или Safari.",
  "lipsva-klyuch": "Сървърът още няма ключ за известия. Щом бъде добавен, бутонът ще се появи тук.",
};

export function BlokIzvestia({ nachalni, vapidKey, saobshti }: { nachalni: PulsUstroistvo[]; vapidKey: string | null; saobshti: (t: string) => void }) {
  const [ustroistva, setUstroistva] = useState(nachalni);
  const [prashta, setPrashta] = useState(false);
  const iz = useIzvestia(vapidKey, true, saobshti);

  const prezaredi = async () => {
    const u = await pulsApi.nastroiki().then((r) => r.ustroistva).catch(() => null);
    if (u) setUstroistva(u);
    return u;
  };
  const probno = async () => {
    setPrashta(true);
    try {
      const { prateni } = await pulsApi.test();
      saobshti(prateni > 0 ? `Пробното известие тръгна към ${prateni} ${prateni === 1 ? "устройство" : "устройства"}.` : "Няма устройство, което да го получи. Включи известията първо.");
    } catch (e) { saobshti(greshkaTekst(e, "Пробното известие не тръгна.")); }
    finally { setPrashta(false); }
  };
  const mahni = async (u: PulsUstroistvo) => {
    try {
      await pulsApi.otpishi({ id: u.id });
      const ostanali = (await prezaredi()) ?? ustroistva.filter((x) => x.id !== u.id);
      setUstroistva(ostanali);
      if (ostanali.length === 0) await iz.zabravi();
      saobshti(`${u.ustroistvo ?? "Устройството"} вече не получава известия.`);
    } catch (e) { saobshti(greshkaTekst(e, "Устройството не се махна.")); }
  };

  return (
    <section className="puls-blok">
      <h2>Известия</h2>
      {iz.sastoyanie === "iphone-instalirai" ? (
        <>
          <p>На iPhone известията тръгват, след като сложиш „Пулс“ на началния екран:</p>
          <ol className="puls-stapki"><li>Натисни Сподели долу в Safari.</li><li>Избери „Добави към начален екран“.</li><li>Отвори „Пулс“ от иконата и се върни тук.</li></ol>
        </>
      ) : <p role="status">{TEKST[iz.sastoyanie]}</p>}
      {iz.sastoyanie === "izklyucheni" && (
        <button type="button" className="puls-buton puls-buton-glaven" disabled={iz.zaet} onClick={async () => { if (await iz.vklyuchi()) await prezaredi(); }}>
          <BellRing aria-hidden="true" />Включи известията на това устройство
        </button>
      )}
      <div className="puls-butoni">
        {ustroistva.length > 0 && <button type="button" className="puls-buton" disabled={prashta} onClick={() => void probno()}>Прати пробно известие</button>}
        {iz.sastoyanie === "vklyucheni" && <button type="button" className="puls-tih-buton" disabled={iz.zaet} onClick={async () => { await iz.izklyuchi(); await prezaredi(); }}>Изключи тук</button>}
      </div>
      {ustroistva.length > 0 && (
        <>
          <h3>Устройства с известия</h3>
          <ul className="puls-ustroistva">
            {ustroistva.map((u) => (
              <li key={u.id}>
                <span><b>{u.ustroistvo ?? "Устройство"}</b><small>{u.posledno_ok_at ? `Последно известие: ${dataDalga(u.posledno_ok_at)}, ${chasOt(u.posledno_ok_at)}` : `Добавено: ${dataDalga(u.created_at)}`}</small></span>
                <button type="button" className="puls-tih-buton" onClick={() => void mahni(u)} aria-label={`Махни ${u.ustroistvo ?? "устройството"}`}>Махни</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
