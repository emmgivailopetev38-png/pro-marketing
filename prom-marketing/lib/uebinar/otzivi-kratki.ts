import { NA_ZHIVO } from "./na-zhivo";

/**
 * Кратките видео отзиви (по 30 секунди) — общи за ivailopetev.com/razgovor
 * (под календара) и ivailopetev.com/konsultacia (между „За кого е“ и формата).
 *
 * Ивайло, 04.12.2026: „под самия календар клиповете на участниците, които
 * вече са доволни“. Хората и подписите са същите като на лендинга
 * (NA_ZHIVO.dokazatelstvo.video, `na` решава кой се показва); тук са
 * 30-секундните „чисти“ версии (28.11), които започват с резултата.
 * Ред: първо ученичката от менторската, после клиентите.
 */
export const KRATKI_OTZIVI: ReadonlyArray<{ id: string; src: string; poster: string; kontekst?: string }> = [
  { id: "kati", src: "/ivailo/viber/0412-v-otziv-kati.mp4", poster: "/otzivi/video/30s/kati.jpg" },
  { id: "stroitel", src: "/ivailo/viber/0412-v-otziv-stroitel.mp4", poster: "/otzivi/video/30s/stroitel.jpg" },
  { id: "ivo", src: "/ivailo/viber/0412-v-otziv-ivo.mp4", poster: "/otzivi/video/30s/ivo.jpg" },
  // В 30-секундния клип Нели говори за търсенето и имейлите (статиите са само в дългия).
  { id: "neli", src: "/ivailo/viber/0412-v-otziv-neli.mp4", poster: "/otzivi/video/30s/neli.jpg", kontekst: "С AI търсенето и имейлите стават много по-бързо" },
];

/** Заглавието и редът под него — еднакви на двете страници. */
export const KRATKI_OTZIVI_TEKST = {
  title: "Вече са доволни. Чуй ги на видео",
  sub: "Истински отзиви от срещите ни, по 30 секунди",
} as const;

export type KratakOtziv = { id: string; src: string; poster: string; kontekst: string; koi: string; usluga: string };

/** Само видеата, които се показват и на лендинга (`na: true`), с подписите оттам. */
export function kratkiOtzivi(): KratakOtziv[] {
  return KRATKI_OTZIVI.flatMap((k) => {
    const v = NA_ZHIVO.dokazatelstvo.video.find((x) => x.id === k.id);
    return v && v.na ? [{ ...k, kontekst: k.kontekst ?? v.kontekst, koi: v.koi, usluga: v.usluga }] : [];
  });
}
