"use client";
/**
 * Качването на един запис от браузъра: сървърът дава подписан линк → файлът отива направо
 * в частния бъкет (не през Vercel) → сървърът го потвърждава и преписва.
 */
import { createClient } from "@/lib/supabase/client";
import { ZAPIS_BUCKET, normalizeMime, proveriZapis, type ZapisVid } from "@/lib/team/razgovor-zapis-rules";
import { zapochniZapisAction, zavarshiZapisAction } from "@/app/ekip/zapis-actions";

export type KachiRezultat = { ok: true; prepis: string | null; vFon: boolean; sekundi: number | null } | { ok: false; error: string };

export async function kachiZapis(args: {
  contactId: string;
  vid: ZapisVid;
  file: Blob;
  name: string | null;
  sekundi: number | null;
}): Promise<KachiRezultat> {
  const err = proveriZapis({ vid: args.vid, mime: args.file.type, name: args.name, size: args.file.size, sekundi: args.sekundi });
  if (err) return { ok: false, error: err };
  const mime = normalizeMime(args.file.type, args.name) as string;
  const start = await zapochniZapisAction({
    contactId: args.contactId,
    vid: args.vid,
    mime,
    name: args.name,
    size: args.file.size,
    sekundi: args.sekundi,
  });
  if (!start.ok) return start;
  // Типът на файла = каноничният (телефоните често дават празен тип за .amr/.m4a).
  const body = new Blob([args.file], { type: start.mime });
  const { error } = await createClient().storage.from(ZAPIS_BUCKET).uploadToSignedUrl(start.path, start.token, body, { contentType: start.mime });
  if (error) return { ok: false, error: `Качването не стана: ${error.message}` };
  return zavarshiZapisAction(start.id);
}

/** Продължителността на файл от телефона (секунди) — от метаданните; null, ако браузърът не я каже. */
export function prodalzhitelnost(file: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    const done = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    const t = setTimeout(() => done(null), 4000);
    a.preload = "metadata";
    a.onloadedmetadata = () => {
      clearTimeout(t);
      done(Number.isFinite(a.duration) ? a.duration : null);
    };
    a.onerror = () => {
      clearTimeout(t);
      done(null);
    };
    a.src = url;
  });
}
