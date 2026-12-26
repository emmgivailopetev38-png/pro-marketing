/** Адресът на линка: гол, на отделен ред, за Viber и групите. */
export const linkUrl = (kod: string) => `https://promarketing.pw/r/${kod}`;
export const viberUrl = (tekst: string) => `viber://forward?text=${encodeURIComponent(tekst)}`;
export const whatsappUrl = (tekst: string) => `https://wa.me/?text=${encodeURIComponent(tekst)}`;
export const facebookUrl = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
