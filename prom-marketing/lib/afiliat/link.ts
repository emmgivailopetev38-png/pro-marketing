/** Адресът на линка: гол, на отделен ред, за Viber и групите. */
export const linkUrl = (kod: string) => `https://promarketing.pw/r/${kod}`;
export const viberUrl = (tekst: string) => `viber://forward?text=${encodeURIComponent(tekst)}`;
export const whatsappUrl = (tekst: string) => `https://wa.me/?text=${encodeURIComponent(tekst)}`;
export const facebookUrl = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;

/** Viber реже предадения текст до толкова знака, без да каже. Линкът ни е най-накрая и изчезва пръв. */
export const VIBER_NAI_DALAG = 200;
/**
 * Как текстът да стигне цял до Viber: късият се предава направо, дългият минава през менюто на
 * телефона, а където го няма, се копира и човекът го поставя сам.
 */
export const kakVavViber = (tekst: string, imaMenyu: boolean): "napravo" | "menyu" | "kopirai" => (tekst.length <= VIBER_NAI_DALAG ? "napravo" : imaMenyu ? "menyu" : "kopirai");
