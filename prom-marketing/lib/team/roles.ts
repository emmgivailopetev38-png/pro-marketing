/**
 * Кой какво вижда в /ekip — чисти правила, без база.
 *
 * Ролята дава подразбирането; `permissions.modules` на човека го променя
 * (включва или изключва модул). Така „вариантите на профили“ са комбинации,
 * не нови роли: продавач, който вижда и опашката за звънене; изпълнение без
 * цени; маркетинг с комисионни.
 */
import { checkboxValue } from "@/lib/form-data";
import {
  KONSULTANT_MODULES,
  NAPOMNYANE_MODULE,
  TEAM_MODULES,
  isKonsultant,
  TEAM_MODULE_HREF,
  TEAM_MODULE_LABEL,
  type TeamMember,
  type TeamModule,
  type TeamPermissions,
  type TeamRole,
} from "./types";

const DEFAULTS: Record<TeamRole, TeamModule[]> = {
  owner: [...TEAM_MODULES],
  // Мениджърът на продажбите (от 24.11.2026, RevStream): хората, срещите и числата на екипа,
  // всички лийдове, бизнесът (реклами, цена на лийд), материалите и цените. Не звъни —
  // затова няма „Звънене“ и никога не влиза в разпределението на лийдовете.
  manager: ["dashboard", "otchet", "ekipat", "tablo", "biznes", "kalendar", "liidove", "klasacia", "napredak", "marketing", "uebinar", "materiali", "demota", "avtomatizacii", "ceni", "dogovori", "demo", "asistent", "zadachi", "saobshtenia", "belezhki", "razgovori", "operativki", "trenirovka", "napomnyaniya"],
  setter: ["dashboard", "otchet", "zvanene", "tablo", "kalendar", "liidove", "klasacia", "uebinar", "asistent", "zadachi", "saobshtenia", "materiali", "demota", "avtomatizacii", "napredak", "marketing", "belezhki", "razgovori", "operativki", "trenirovka", "napomnyaniya"],
  sales: ["dashboard", "otchet", "prodazhbi", "tablo", "kalendar", "liidove", "klasacia", "uebinar", "asistent", "zadachi", "saobshtenia", "materiali", "demota", "avtomatizacii", "ceni", "oferti", "dogovori", "komisioni", "napredak", "marketing", "belezhki", "razgovori", "operativki", "trenirovka", "napomnyaniya"],
  delivery: ["proekti", "asistent", "zadachi", "saobshtenia", "materiali", "avtomatizacii", "napredak", "belezhki"],
  marketing: ["proekti", "asistent", "zadachi", "saobshtenia", "materiali", "avtomatizacii", "napredak", "marketing", "belezhki"],
  // Напомнянията (30.11.2026, Росенка): звъни САМО на записаните за уебинара преди него.
  // Един модул и нищо друго — без лийдове, звънене, продажби, цени, оферти, клиенти.
  napomnyane: [NAPOMNYANE_MODULE],
};
// „Отчет EOD“ (11.12.2026): като „Табло“ — мениджърът, сетърът и клоузърът; изпълнението и маркетингът —
// само с отметка; напомнянията и консултантът — никога (консултантът го няма в KONSULTANT_MODULES).
// „Оперативки“ (11.12.2026): мениджърът, сетърът и клоузърът по подразбиране; изпълнението и маркетингът —
// само с отметка; напомнянията и консултантът — никога (консултантът го няма в KONSULTANT_MODULES).
// „Договори“ (24.12.2026): клоузърът и мениджърът; останалите — само с отметка; напомнянията и
// консултантът — никога.
// „Маркетинг“ (10.12.2026): вижда се от мениджъра, сетъра, клоузъра и маркетинга — не от
// изпълнението и напомнянията. Консултантът го няма в KONSULTANT_MODULES, затова canSee го спира сам.

/** Модулите по подразбиране за роля. */
export function defaultModules(role: TeamRole): TeamModule[] {
  return [...(DEFAULTS[role] ?? DEFAULTS.setter)];
}

/** Вижда ли този човек модула — ролята, поправена от неговите права. */
type Who = Pick<TeamMember, "role" | "permissions"> & { org?: string | null };

export function canSee(member: Who | null | undefined, module: TeamModule): boolean {
  if (!member) return false;
  if (member.role === "owner") return true;
  // Напомнянията: единствено своя модул; отметка в правата не може да добави друг.
  if (member.role === "napomnyane") return module === NAPOMNYANE_MODULE;
  // Консултантът: само неговите модули — никакви пари, цени, оферти, бизнес; отметка не ги добавя.
  if (isKonsultant(member) && !KONSULTANT_MODULES.includes(module)) return false;
  // Таблото на екипа е ниво, не отметка: само мениджър (и собственикът). Отметка не го дава на сетър или клоузър.
  if (module === "ekipat") return member.role === "manager";
  // „Бизнесът“ (рекламите, цената на лийд, парите на бизнеса) — същото ниво: мениджър и собственик.
  if (module === "biznes") return member.role === "manager";
  // Таблото на уебинара — целият екип по продажбите (30.11.2026, Ивайло): мениджър (вкл. консултантът),
  // клоузър (sales) и сетър. Изпълнение, маркетинг, напомняния — не, дори с отметка.
  // Парите в таблото (разход, цени, приход) пак вижда само собственикът (bezPari в /ekip/tablo).
  if (module === "tablo" && member.role !== "manager" && member.role !== "sales" && member.role !== "setter") return false;
  const override = member.permissions?.modules?.[module];
  if (typeof override === "boolean") return override;
  return DEFAULTS[member.role]?.includes(module) ?? false;
}

/** Всички модули, които човекът вижда, в реда на менюто. */
export function visibleModules(member: Who | null | undefined): TeamModule[] {
  return TEAM_MODULES.filter((m) => canSee(member, m));
}

/**
 * Къде го праща /ekip при вход: първият модул с „работа“ (опашка, продажби,
 * проекти, задачи). Продавач без опашка отива на продажбите, а не на чужд екран.
 */
export function homeFor(member: Who | null | undefined): string {
  if (!member || member.role === "owner") return "/ekip";
  // Мениджърът влиза на „Табло“ (10.12.2026, Рей: свикнал е с Go High Level — първо числата, после хората).
  // Сетърът и клоузърът остават на работата си (опашката, продажбите); таблото им е първо в менюто.
  if (member.role === "manager" && canSee(member, "dashboard")) return TEAM_MODULE_HREF.dashboard;
  const order: TeamModule[] = ["ekipat", "zvanene", "prodazhbi", "liidove", "proekti", "zadachi", "saobshtenia", "materiali", NAPOMNYANE_MODULE];
  // Човек без нито един от тези модули (02.01.2027: маркетинг партньор само с „Маркетинг“ и „Календар“)
  // отива на първия, който вижда. Иначе /ekip/zadachi го връщаше пак тук и входът се въртеше в кръг.
  const first = order.find((m) => canSee(member, m)) ?? (canSee(member, "marketing") ? "marketing" : visibleModules(member)[0]);
  return first ? TEAM_MODULE_HREF[first] : "/ekip/zadachi";
}

export interface NavItem {
  module: TeamModule;
  href: string;
  label: string;
  /** „⚠️ N“ до модула — напр. висящи срещи без изход до „📅 Календар“ */
  warn?: number;
}

export function navFor(member: Who | null | undefined): NavItem[] {
  return visibleModules(member).map((m) => ({ module: m, href: TEAM_MODULE_HREF[m], label: TEAM_MODULE_LABEL[m] }));
}

/**
 * Отметките на модулите от /admin/ekip. Всяка е скрито „0“ + отметка „1“ със
 * същото име, затова се четат всички стойности — `FormData.get` вижда само „0“
 * и така всеки нов човек излизаше без нито един модул (26.09.2026, Елена).
 */
export function modulesFromForm(fd: FormData): Partial<Record<TeamModule, string | null>> {
  const out: Partial<Record<TeamModule, string | null>> = {};
  for (const m of TEAM_MODULES) {
    const v = checkboxValue(fd, `mod_${m}`);
    if (v) out[m] = v;
  }
  return out;
}

/** Формата от /admin/ekip: "1" = вижда, "0" = не вижда, липсва = по ролята. */
export function permissionsFromForm(
  values: Partial<Record<TeamModule, string | null | undefined>>,
  role: TeamRole
): TeamPermissions {
  const modules: Partial<Record<TeamModule, boolean>> = {};
  const def = new Set(defaultModules(role));
  for (const m of TEAM_MODULES) {
    const v = values[m];
    if (v !== "0" && v !== "1") continue;
    const want = v === "1";
    // Пази се само разликата спрямо ролята — така смяна на ролята после дава
    // новото подразбиране, вместо стара снимка на старата роля.
    if (want !== def.has(m)) modules[m] = want;
  }
  return Object.keys(modules).length ? { modules } : {};
}

/** Ключът на участника в съобщенията: собственикът е „owner“, човекът — id-то му. */
export function participantKey(member: { id: string } | null): string {
  return member ? member.id : "owner";
}
