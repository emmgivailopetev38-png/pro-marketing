"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { dobaviBelezhkaZaKlient, zapochniSnimkaZaKlient } from "@/app/afiliat/actions";
import type { Sastoyanie } from "@/lib/afiliat/forma";
import { MAX_BELEZHKA, MAX_SNIMKI_NA_BELEZHKA, SNIMKI_BUCKET, snimkaGreshka, snimkaMimeOk } from "@/lib/afiliat/rules";
import { createClient } from "@/lib/supabase/client";
import { POLE, Rezultat } from "./poleta";

const MALAK = { padding: "13px 18px", fontSize: 14.5 } as const;
/** Над толкова байта снимката се смалява преди качване (снимка от телефон е 3–8 MB). */
const BEZ_SMALYAVANE = 2 * 1024 * 1024;
const NAI_DALGA_STRANA = 2200;
const NE_SE_KACHI = "Снимката не се качи. Провери интернета и опитай пак.";

interface Kachena {
  id: string;
  /** само за малката картинка във формата */
  url: string;
}

/** Малък скрийншот тръгва както е (текстът остава остър). Голяма снимка става JPEG до 2200 px. */
async function zaKachvane(file: File): Promise<Blob> {
  if (snimkaMimeOk(file.type) && file.size <= BEZ_SMALYAVANE) return file;
  try {
    const bmp = await createImageBitmap(file);
    const m = Math.min(1, NAI_DALGA_STRANA / Math.max(bmp.width, bmp.height));
    const platno = document.createElement("canvas");
    platno.width = Math.max(1, Math.round(bmp.width * m));
    platno.height = Math.max(1, Math.round(bmp.height * m));
    const ctx = platno.getContext("2d");
    if (!ctx) return file;
    // Прозрачен PNG върху бяло: иначе фонът в JPEG излиза черен.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, platno.width, platno.height);
    ctx.drawImage(bmp, 0, 0, platno.width, platno.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((gotovo) => platno.toBlob(gotovo, "image/jpeg", 0.86));
    return blob ?? file;
  } catch {
    return file;
  }
}

async function kachi(klientId: string, file: File): Promise<{ ok: true; id: string } | { ok: false; greshka: string }> {
  try {
    const blob = await zaKachvane(file);
    const g = snimkaGreshka(blob.type, blob.size);
    if (g) return { ok: false, greshka: g };
    const start = await zapochniSnimkaZaKlient({ klientId, mime: blob.type, razmer: blob.size });
    if (!start.ok) return start;
    const { error } = await createClient().storage.from(SNIMKI_BUCKET).uploadToSignedUrl(start.path, start.token, blob, { contentType: blob.type });
    return error ? { ok: false, greshka: NE_SE_KACHI } : { ok: true, id: start.id };
  } catch {
    return { ok: false, greshka: NE_SE_KACHI };
  }
}

function Zapishi({ kachva }: { kachva: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || kachva} className="v2-btn v2-btn-primary self-start disabled:opacity-60" style={MALAK}>
      {pending ? "Записвам…" : kachva ? "Изчакай снимките…" : "Запиши бележката"}
    </button>
  );
}

/** „➕ Добави бележка“ под клиент: какво още знае афилиейтът за бизнеса му, със снимки и скрийншоти. */
export function BelezhkaForma({ klientId, ime }: { klientId: string; ime: string }) {
  const [snimki, setSnimki] = useState<Kachena[]>([]);
  const [kachva, setKachva] = useState(0);
  const [zaSnimkite, setZaSnimkite] = useState<string | null>(null);
  const izbor = useRef<HTMLInputElement>(null);
  const [s, act] = useActionState(async (predi: Sastoyanie | null, fd: FormData) => {
    const r = await dobaviBelezhkaZaKlient(predi, fd);
    if (r.ok) {
      setSnimki([]);
      setZaSnimkite(null);
    }
    return r;
  }, null);

  const svobodni = MAX_SNIMKI_NA_BELEZHKA - snimki.length;

  async function izbrani(e: React.ChangeEvent<HTMLInputElement>) {
    const fajlove = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (fajlove.length === 0 || svobodni <= 0) return;
    const red = fajlove.slice(0, svobodni);
    setZaSnimkite(fajlove.length > svobodni ? `Към една бележка влизат до ${MAX_SNIMKI_NA_BELEZHKA} снимки. Останалите ги добави с нова бележка.` : null);
    setKachva(red.length);
    for (const f of red) {
      const r = await kachi(klientId, f);
      if (r.ok) setSnimki((predi) => [...predi, { id: r.id, url: URL.createObjectURL(f) }]);
      else setZaSnimkite(r.greshka);
      setKachva((n) => n - 1);
    }
  }

  function mahni(id: string) {
    setSnimki((predi) => predi.filter((sn) => sn.id !== id));
  }

  return (
    <form action={act} className="mt-3 flex flex-col gap-3">
      <input type="hidden" name="klient" value={klientId} />
      <label className="block">
        <span className="mb-1.5 block text-[13.5px] leading-snug text-[var(--v2-muted)]">Колко души са, какво ползват сега, кой решава и кога е удобно да му звъннем.</span>
        <textarea
          name="tekst"
          required={snimki.length === 0}
          rows={4}
          maxLength={MAX_BELEZHKA}
          defaultValue={s?.poleta?.tekst}
          aria-label={`Бележка за бизнеса на ${ime}`}
          className={POLE}
          placeholder="Например: 6 души са и записват часовете на тетрадка. Решава собственикът. Най-удобно е да звъннем след 17 ч."
        />
      </label>

      <div className="flex flex-col gap-2.5">
        <input ref={izbor} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={izbrani} aria-label={`Снимки за бизнеса на ${ime}`} />
        {snimki.length ? (
          <ul className="flex flex-wrap gap-3">
            {snimki.map((sn, i) => (
              <li key={sn.id} className="relative">
                <input type="hidden" name="snimka" value={sn.id} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sn.url} alt={`Снимка ${i + 1}`} className="h-20 w-20 rounded-lg border border-[var(--v2-line)] object-cover" />
                <button
                  type="button"
                  onClick={() => mahni(sn.id)}
                  aria-label={`Махни снимка ${i + 1}`}
                  className="absolute -right-2.5 -top-2.5 grid h-8 w-8 place-items-center rounded-full bg-[var(--v2-ink)] text-[17px] font-bold leading-none text-white"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {svobodni > 0 ? (
          <button type="button" onClick={() => izbor.current?.click()} disabled={kachva > 0} className="v2-btn self-start disabled:opacity-60" style={MALAK}>
            {kachva > 0 ? "Качвам…" : snimki.length ? "📷 Добави още една" : "📷 Снимка или скрийншот"}
          </button>
        ) : null}
        <p className="text-[13px] leading-snug text-[var(--v2-muted)]">До {MAX_SNIMKI_NA_BELEZHKA} снимки. Например скрийншот от разговора ви или снимка на обекта.</p>
        {zaSnimkite ? (
          <p role="alert" className="text-[14px] font-semibold leading-snug text-[var(--pm-red)]">
            {zaSnimkite}
          </p>
        ) : null}
      </div>

      <Rezultat s={s} />
      <Zapishi kachva={kachva > 0} />
    </form>
  );
}
