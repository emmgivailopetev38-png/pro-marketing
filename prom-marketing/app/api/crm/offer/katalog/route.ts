import { NextResponse } from "next/server";
import { checkHermesAuth } from "@/lib/crm/auth";
import { ABOUT, GROUP_LABEL, MODULES, SELLERS, VAT_MODE_LABEL } from "@/lib/oferti/katalog";
import { listTemplates } from "@/lib/oferti/repository";
import { fmtEur } from "@/lib/oferti/smetki";

export const dynamic = "force-dynamic";

/**
 * GET /api/crm/offer/katalog — модулите, от които се сглобява оферта, и
 * примерните шаблони. За асистентите (Хермес) и за билдъра в админа.
 */
export async function GET(request: Request) {
  if (!checkHermesAuth(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const templates = await listTemplates(false).catch(() => []);
  return NextResponse.json({
    ok: true,
    groups: GROUP_LABEL,
    modules: MODULES.map((m) => ({
      key: m.key,
      group: m.group,
      title: m.title,
      subtitle: m.subtitle,
      price: m.price,
      price_text: m.price === null ? "цената я дава Ивайло" : `${fmtEur(m.price)} ${m.unit}${m.setup_price ? ` + ${fmtEur(m.setup_price)} ${m.setup_label ?? "внедряване"}` : ""}`,
      unit: m.unit,
      setup_price: m.setup_price ?? null,
      needs_price: Boolean(m.needs_price),
      bullets: m.bullets,
      outcome: m.outcome ?? null,
      not_included: m.not_included ?? [],
      installments: m.installments ?? [],
      za_prodavacha: m.za_prodavacha ?? null,
      /** има факти за таблицата „за сравнение“ (нивата на програмата) */
      compare: m.compare ?? null,
    })),
    templates: templates.map((t) => ({
      key: t.key,
      name: t.name,
      description: t.description,
      items: t.items.map((i) => ({ key: i.key, title: i.title, price: i.price, unit: i.unit, setup_price: i.setup_price ?? null })),
      vat_mode: t.vat_mode,
    })),
    sellers: Object.values(SELLERS).map((s) => ({ key: s.key, name: s.name, phone: s.phone })),
    /** „Кой е Ивайло Петев“ — стандартният раздел за доверие (about: true); това са фактите, друго не се твърди */
    about: ABOUT,
    limits: { intro: 1200, pain: 1200, outcome: 600, ps: 400, step: 300, steps: 8, term: 300, terms: 10, alternatives: 4, sections: 4, section_text: 1500, section_bullets: 12 },
    vat_modes: VAT_MODE_LABEL,
    pravila: [
      "Един човек — един пакет: избира се нивото според човека, не се изреждат три цени.",
      "Човекът иска да види и другите нива → препоръчаното е редът на офертата, останалите влизат като „за сравнение“ (alternatives): таблица + разбивка, с цените си, но извън сумата.",
      "Човекът пита кой е Ивайло / кои сме / има ли отзиви и видеа → about: true (стандартният раздел с пътя му, числата от CRM-а и линковете). Нещо друго по негова молба → свободен раздел (sections), само с верни факти.",
      "Цените на обученията и пакетите са от стълбата (06.11.2026) и са с ДДС. Минимуми (Ивайло, 24.12.2026): услуга за фирма от 2 500 € без ДДС; маркетинг 2 500 € инсталация и 1 800 € на месец, без ДДС; Ниво 0 2 500 € с ДДС; „Пари с AI“ 3 900 € с ДДС. Под тях оферта не се прави. Оферта само с услуги за фирма (маркетинг, автоматизация, сайт, по мярка) излиза без ДДС сама; vat_mode не се подава. Обученията и пакетите с обучение излизат с ДДС. Ели (внедряване 2 500 € и 300 € на месец) сама или с обучение е с ДДС; в оферта с услуга за фирма цената ѝ се чете без ДДС, както на останалите редове. Оферта само с Ели е с ДДС и остава такава: за услуга за фирма към нея направи нова оферта с двете, там цените са без ДДС (добавянето към старата системата отказва). Услуга за фирма и обучение не се слагат в една оферта, нито едното като „за сравнение“ при другото: прави две, защото режимът е един за цялата оферта; системата отказва ред с цена или инсталация от каталога в другия режим, както и обучение или пакет в оферта без ДДС, и с договорена цена. Цена, равна на каталожната, се брои за каталожна. Услуга с договорена от теб цена и инсталация (сайт, автоматизация по мярка, „друго“) до обучение системата НЕ спира и я чете с ДДС: под минимума не слизай. Стара оферта пази своите цени, единица, брой, инсталация и режим: при промяна кажи само това, което се сменя. Свободният ред се познава по заглавието си: при няколко свободни реда казвай заглавието на този, който поправяш или махаш; с друго заглавие е нов ред и иска цена. Шаблон без редове върху стара оферта сменя редовете и цените ѝ с тези на шаблона, а текстовете, условията, отстъпката и срокът остават старите: подай ги наново (в API-то intro, pain, outcome, next_steps, terms, ps; в инструмента на асистента uvod, bolka, rezultat, stapki, uslovia, ps) или направи нова оферта. Поправки по редовете (items_mode „merge“, в инструмента само redove) не вървят заедно с шаблон. При маркетинга от кога тръгва таксата го казва Ивайло и се вписва в условията. Сайт, автоматизация по мярка и „друго“ влизат с точната цена от Ивайло.",
      "Отстъпка — само срещу размяна (плащане накуп, видеоотзив, две препоръки) и само с „да“ от Ивайло; иначе се сваля обхватът, не цената.",
      "Офертата се прави като чернова, показва се на продавача (линк + PDF) и тръгва по имейл чак след изричното му „да“.",
    ],
  });
}
