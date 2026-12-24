"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { anuliraiAction, udalzhiAction, zameniAction } from "@/app/ekip/dogovori/actions";
import type { Rez } from "@/lib/dogovori/sreda";
import { LINK_VALIDEN_DNI } from "@/lib/dogovori/stoinosti";
import { type EfektivenStatus, mozheDa } from "@/lib/dogovori/status-rules";
import { mozheZamyana } from "./deistvia-rules";
import { DE_BUTON, DE_BUTON_2, DE_GRESHKA, DE_POLE, DE_SIVO, NYAMA_VRAZKA } from "./vid";

/** За „Подписан на хартия“: само на страницата на договора, където е и текстът. */
export interface HartiPodskazka {
  akademia: boolean;
  klient: string;
  nie: string;
}

export async function pratiHarti(id: string, forma: HTMLFormElement): Promise<Rez> {
  const o = await fetch(`/ekip/dogovori/${id}/harti`, { method: "POST", body: new FormData(forma) });
  if (o.status === 413) return { ok: false, greshka: "Файлът е над 4 MB. Качи по-малък." };
  // „няма връзка“ е само когато заявката не е стигнала; страница за грешка от сървъра не е
  const r = (await o.json().catch(() => null)) as Rez | null;
  return r && typeof r.ok === "boolean" ? r : { ok: false, greshka: "Не стана, опитай пак след минута." };
}

/** Редките действия по договор. Всяко пита веднъж, преди да се изпълни. */
export function Deistvia({ id, status, zamenen, dnes, harti }: { id: string; status: EfektivenStatus; zamenen: boolean; dnes: string; harti?: HartiPodskazka }) {
  const uid = useId();
  const router = useRouter();
  const [koe, setKoe] = useState<null | "zameni" | "harti" | "anulirai">(null);
  const [data, setData] = useState(dnes);
  const [belezhka, setBelezhka] = useState("");
  const [zaet, setZaet] = useState(false);
  const [otg, setOtg] = useState<{ ok: boolean; tekst: string } | null>(null);

  async function pusni<T extends object>(rabota: () => Promise<Rez<T>>, uspeh: string, posle?: (r: T) => void) {
    if (zaet) return;
    setZaet(true);
    setOtg(null);
    try {
      const r = await rabota();
      if (r.ok) {
        setKoe(null);
        setOtg({ ok: true, tekst: uspeh });
        posle?.(r);
      } else setOtg({ ok: false, tekst: r.greshka });
    } catch {
      setOtg({ ok: false, tekst: NYAMA_VRAZKA });
    }
    setZaet(false);
  }

  const aktiven = status === "izpraten" || status === "otvoren" || status === "iztekal";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {mozheDa(status, "udalzhi") && (
          <button type="button" disabled={zaet} className={DE_BUTON_2} onClick={() => void pusni(() => udalzhiAction(id), `Линкът важи още ${LINK_VALIDEN_DNI} дни.`)}>
            {status === "iztekal" ? "Отвори линка пак" : "Удължи"} с {LINK_VALIDEN_DNI} дни
          </button>
        )}
        {mozheZamyana(status) && !zamenen && (
          <button type="button" disabled={zaet} aria-expanded={koe === "zameni"} className={DE_BUTON_2} onClick={() => setKoe("zameni")}>
            {aktiven ? "Анулирай и направи нов" : "Направи нов със същите данни"}
          </button>
        )}
        {mozheDa(status, "harti") && !harti && (
          <Link href={`/ekip/dogovori/${id}`} className={DE_BUTON_2}>
            Подписан е на хартия
          </Link>
        )}
        {mozheDa(status, "harti") && harti && (
          <button type="button" disabled={zaet} aria-expanded={koe === "harti"} className={DE_BUTON_2} onClick={() => setKoe("harti")}>
            Отбележи подписан на хартия
          </button>
        )}
        {mozheDa(status, "anulirai") && (
          <button type="button" disabled={zaet} aria-expanded={koe === "anulirai"} className={DE_BUTON_2} onClick={() => setKoe("anulirai")}>
            {status === "chernova" ? "Махни черновата" : "Анулирай"}
          </button>
        )}
      </div>

      {koe && (
        <form
          className="space-y-3 rounded-xl border border-white/15 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (koe === "zameni") void pusni(() => zameniAction(id), "Новата чернова е готова.", (r) => router.push(`/ekip/dogovori/nov?id=${r.id}`));
            if (koe === "anulirai") void pusni(() => anuliraiAction(id), status === "chernova" ? "Черновата е махната." : "Договорът е анулиран.");
            if (koe === "harti") {
              const forma = e.currentTarget;
              void pusni(() => pratiHarti(id, forma), "Отбелязано.", () => router.refresh());
            }
          }}
        >
          {koe === "zameni" && <p className="text-sm">{aktiven ? "Старият линк спира. Отваря се нова чернова със същите данни, която поправяш и изпращаш." : "Отваря се нова чернова със същите данни."}</p>}
          {koe === "anulirai" && <p className="text-sm">{status === "chernova" ? "Черновата се анулира и повече не може да се изпрати." : "Клиентът вече няма да може да подпише по този линк."}</p>}
          {koe === "harti" && harti && (
            <>
              <p className="text-sm">
                Само ако клиентът е подписал разпечатан точно този договор. Без качен скан договорът не се брои за сключен.
                {harti.akademia && " Отбележи го в деня на подписа: от него тече срокът за отказ."}
              </p>
              <div>
                <label htmlFor={`${uid}-s`} className="text-sm font-semibold">
                  Скан или снимка, до 4 MB
                </label>
                <input id={`${uid}-s`} name="skan" type="file" accept="application/pdf,image/jpeg,image/png" required className={DE_POLE} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-pk`} className="text-sm font-semibold">
                    Подписал за клиента
                  </label>
                  <input id={`${uid}-pk`} name="podpisal_klient" defaultValue={harti.klient} minLength={5} maxLength={200} required className={DE_POLE} />
                </div>
                <div>
                  <label htmlFor={`${uid}-pn`} className="text-sm font-semibold">
                    Подписал за нас
                  </label>
                  <input id={`${uid}-pn`} name="podpisal_nie" defaultValue={harti.nie} minLength={5} maxLength={200} required className={DE_POLE} />
                </div>
              </div>
              {harti.akademia && (
                <div>
                  <label htmlFor={`${uid}-z`} className="text-sm font-semibold">
                    Поискал ли е на хартията да започне в срока за отказ
                  </label>
                  <select id={`${uid}-z`} name="zapochni_vednaga" defaultValue="" required className={DE_POLE}>
                    <option value="">Избери</option>
                    <option value="da">Да, подписал е искането</option>
                    <option value="ne">Не</option>
                  </select>
                </div>
              )}
              <div>
                <label htmlFor={`${uid}-d`} className="text-sm font-semibold">
                  Дата на хартията
                </label>
                <input id={`${uid}-d`} name="data" type="date" value={data} max={dnes} onChange={(e) => setData(e.target.value)} required className={`${DE_POLE} max-w-52`} />
              </div>
              <div>
                <label htmlFor={`${uid}-b`} className="text-sm font-semibold">
                  Бележка <span className={`font-normal ${DE_SIVO}`}>(по желание)</span>
                </label>
                <input id={`${uid}-b`} name="belezhka" value={belezhka} onChange={(e) => setBelezhka(e.target.value)} maxLength={1000} placeholder="Къде е хартията" className={DE_POLE} />
              </div>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={zaet} className={DE_BUTON}>
              {zaet ? "Записва…" : koe === "zameni" ? "Направи нов" : koe === "harti" ? "Отбележи" : status === "chernova" ? "Да, махни я" : "Да, анулирай"}
            </button>
            <button type="button" disabled={zaet} onClick={() => setKoe(null)} className={DE_BUTON_2}>
              Назад
            </button>
          </div>
        </form>
      )}
      <p role="status" className={otg ? (otg.ok ? "text-sm text-emerald-200" : DE_GRESHKA) : "sr-only"}>
        {otg?.tekst}
      </p>
    </div>
  );
}
