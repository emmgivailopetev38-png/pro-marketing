"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registriraiSe, smeniParola, vlezVProfila, zapishi } from "@/app/afiliat/actions";
import { MIN_PAROLA } from "@/lib/afiliat/rules";
import { Izprati, Otmetka, POLE, Pole, Rezultat } from "./poleta";

const FORMA = "flex max-w-[560px] flex-col gap-4";
const LINK = "font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4";

export function Registracia({ ot = null }: { ot?: string | null }) {
  const [s, act] = useActionState(registriraiSe, null);
  const p = s?.poleta ?? {};
  return (
    <form action={act} className={FORMA}>
      {ot ? <input type="hidden" name="ot" value={ot} /> : null}
      <Pole ime="ime" etiket="Име и фамилия" required defaultValue={p.ime} autoComplete="name" maxLength={120} />
      <Pole ime="telefon" etiket="Телефон" required type="tel" inputMode="tel" defaultValue={p.telefon} autoComplete="tel" placeholder="0888 123 456" pomosht="С него влизаш в профила." />
      <Pole ime="grad" etiket="Град" required defaultValue={p.grad} autoComplete="address-level2" maxLength={60} pomosht="За да знае екипът ни откъде идва клиентът." />
      <Pole ime="imeil" etiket="Имейл (по желание)" type="email" defaultValue={p.imeil} autoComplete="email" />
      <Pole ime="parola" etiket="Парола" required type="password" minLength={MIN_PAROLA} autoComplete="new-password" pomosht={`Поне ${MIN_PAROLA} знака.`} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <Otmetka ime="uslovia">
        Приемам{" "}
        <Link href="/afiliat/uslovia" target="_blank" className={LINK}>
          условията на програмата
        </Link>{" "}
        и{" "}
        <Link href="/privacy" target="_blank" className={LINK}>
          политиката за поверителност
        </Link>
        .
      </Otmetka>
      <Rezultat s={s} />
      <Izprati>Направи профила ми</Izprati>
    </form>
  );
}

export function Vhod() {
  const [s, act] = useActionState(vlezVProfila, null);
  return (
    <form action={act} className={FORMA}>
      <Pole ime="telefon" etiket="Телефон" required type="tel" inputMode="tel" defaultValue={s?.poleta?.telefon} autoComplete="username" placeholder="0888 123 456" />
      <Pole ime="parola" etiket="Парола" required type="password" autoComplete="current-password" />
      <Rezultat s={s} />
      <Izprati>Влез</Izprati>
    </form>
  );
}

export function ZapishiForma({ dnes }: { dnes: string }) {
  const [s, act] = useActionState(zapishi, null);
  const p = s?.poleta ?? {};
  return (
    <form action={act} className={FORMA}>
      <Pole ime="ime" etiket="Име на клиента" required defaultValue={p.ime} maxLength={120} autoComplete="off" />
      <Pole ime="telefon" etiket="Телефонът му" required type="tel" inputMode="tel" defaultValue={p.telefon} placeholder="0888 123 456" autoComplete="off" />
      <Pole ime="belezhka" etiket="Какво си говорихте и какво го интересува *">
        <textarea name="belezhka" required rows={5} maxLength={2000} defaultValue={p.belezhka} className={POLE} placeholder="Например: има автосервиз, пропуска обаждания, докато работи. Иска AI да записва часовете." />
      </Pole>
      <Pole ime="firma" etiket="Фирма" defaultValue={p.firma} maxLength={120} autoComplete="off" />
      <Pole ime="grad" etiket="Град" defaultValue={p.grad} maxLength={60} autoComplete="off" />
      <Pole ime="deynost" etiket="С какво се занимава" defaultValue={p.deynost} maxLength={160} autoComplete="off" />
      <Pole ime="koga" etiket="Кога говорихте" type="date" max={dnes} defaultValue={p.koga || dnes} />
      <Otmetka ime="saglasie">
        Човекът знае, че ще му се обадим от Pro Marketing.{" "}
        <Link href="/privacy" target="_blank" className={LINK}>
          Как пазим данните му
        </Link>
      </Otmetka>
      <Rezultat s={s} />
      {s?.ok && p.klient ? (
        <Link href={`/afiliat/sreshta/${p.klient}`} className="v2-btn v2-btn-primary is-lg w-full justify-center">
          📅 Запази му час сега
        </Link>
      ) : null}
      <Izprati>Запиши клиента</Izprati>
    </form>
  );
}

export function ParolaForma() {
  const [s, act] = useActionState(smeniParola, null);
  return (
    <form action={act} className={FORMA}>
      <Pole ime="stara" etiket="Сегашната парола" required type="password" autoComplete="current-password" />
      <Pole ime="nova" etiket="Новата парола" required type="password" minLength={MIN_PAROLA} autoComplete="new-password" pomosht={`Поне ${MIN_PAROLA} знака.`} />
      <Rezultat s={s} />
      <Izprati>Смени паролата</Izprati>
    </form>
  );
}
