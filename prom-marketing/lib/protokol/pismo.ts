import { escapeHtml } from "@/lib/text/escape";
import type { Firma } from "./firmi";
import { formatDatum, formatNomer, mesecGodina, type ProtokolZapis } from "./logika";

/**
 * Писмото с подписания протокол — кратко, на български, с цветовете и знака на
 * фирмата (знакът е вграден като cid:znak). Без наши адреси и имена.
 */
export function izgradiPismo(z: ProtokolZapis, firma: Firma): { tema: string; html: string; tekst: string } {
  const s = z.sadarzhanie;
  const nomer = formatNomer(s.nomer);
  const datum = formatDatum(s.datum);
  const sl = mesecGodina(s.sledvashto);
  const sledvashto = `${sl.mesec} ${sl.godina}`;
  const raboti = s.sistemataRaboti === "normalno" ? "Системата работи нормално." : "Отбелязани са неизправности / повреди, описани в протокола.";
  const podpis = [firma.ime, firma.grad, firma.telefon].filter(Boolean).join(" · ");
  const tema = `Протокол № ${nomer} · ${s.obekt.ime} · ${datum} (демо)`;
  const e = escapeHtml;
  const { osnoven, akcent } = firma.tema;

  const tekst = [
    "Здравейте,",
    "",
    `Изпращаме Ви подписания протокол от абонаментното обслужване на ${s.obekt.ime} от ${datum} г.`,
    raboti,
    `Следващо обслужване: ${sledvashto}.`,
    "Протоколът е в прикачения PDF.",
    "",
    s.tehnik.ime,
    podpis,
    "",
    "Писмо от демото на системата за протоколи.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(tema)}</title></head>
<body style="margin:0;padding:0;background:#f5f7fa;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fa;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #d3dae3;border-radius:14px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#0b1324;">
<tr><td style="background:${osnoven};padding:16px 20px;border-bottom:4px solid ${akcent};">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;"><div style="background:#ffffff;border-radius:10px;padding:5px 7px;"><img src="cid:znak" width="32" height="36" alt="" style="display:block;border:0;"></div></td>
<td style="color:#ffffff;"><div style="font-size:19px;font-weight:bold;letter-spacing:0.5px;line-height:1.1;">${e(firma.kratko.toUpperCase())}</div>
<div style="font-size:12px;opacity:0.85;margin-top:3px;">${e(firma.slogan)}</div></td>
</tr></table>
</td></tr>
<tr><td style="padding:22px 22px 6px;font-size:15px;line-height:1.55;">
<p style="margin:0 0 12px;">Здравейте,</p>
<p style="margin:0 0 12px;">Изпращаме Ви подписания протокол от абонаментното обслужване на <b>${e(s.obekt.ime)}</b> от ${e(datum)} г.</p>
<p style="margin:0 0 12px;">${e(raboti)} Следващо обслужване: <b>${e(sledvashto)}</b>.</p>
<p style="margin:0 0 4px;">Протоколът е в прикачения PDF.</p>
</td></tr>
<tr><td style="padding:6px 22px 18px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fa;border-radius:10px;font-size:13px;line-height:1.5;">
<tr><td style="padding:10px 14px;color:#46515f;">Протокол</td><td style="padding:10px 14px;font-weight:bold;">№ ${e(nomer)} · ${e(datum)}</td></tr>
<tr><td style="padding:0 14px 10px;color:#46515f;">Обект</td><td style="padding:0 14px 10px;font-weight:bold;">${e(s.obekt.ime)}</td></tr>
</table>
</td></tr>
<tr><td style="padding:0 22px 20px;font-size:14px;line-height:1.5;">
<div style="font-weight:bold;">${e(s.tehnik.ime)}</div>
<div style="color:#46515f;">${e(podpis)}</div>
</td></tr>
</table>
<p style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#8b939c;margin:12px 0 0;">Писмо от демото на системата за протоколи.</p>
</td></tr></table>
</body></html>`;

  return { tema, html, tekst };
}
