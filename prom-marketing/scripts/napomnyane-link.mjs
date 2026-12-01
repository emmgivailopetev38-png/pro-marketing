#!/usr/bin/env node
/**
 * Член с роля „napomnyane“ + личен линк за вход (01.12.2026, Росенка).
 *
 * Скриптът НЕ пипа базата и НЕ печата тайни. Прави нов случаен токен и записва
 * във ФАЙЛ (права 600):
 *   (а) SQL, който вмъква члена (или обновява съществуващия със същия служебен
 *       имейл) с sha256 хеша на токена и срок 21 дни;
 *   (б) линка https://<сайт>/ekip/v/<токен>.
 * В терминала излиза само пътят на файла.
 *
 * Пускане (от prom-marketing/):
 *   node scripts/napomnyane-link.mjs --ime "Росенка Симеонова" --telefon "0888 123 456" \
 *     --org promarketing --izhod /път/до/rosenka-link.txt [--sait https://promarketing.pw] [--dni 21]
 *
 * После: SQL-ът от файла се пуска в Supabase (SQL Editor), а линкът се праща на човека.
 * Ако човекът вече е създаден от /admin/ekip, по-лесно е бутонът „🔗 Нов личен линк“ там.
 */
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const CYR = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh",
  щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya",
};

/** Същото като slugify в lib/team/repository.ts. */
export function slugify(name) {
  const latin = String(name)
    .toLowerCase()
    .split("")
    .map((ch) => CYR[ch] ?? ch)
    .join("");
  return latin.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "chlen";
}

const sqlStr = (v) => (v == null || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);

const ORGS = ["promarketing", "revstream", "konsultant"];

/**
 * Чистата част (за теста): от входа и токена → SQL и линк.
 * Задължителни колони на team_members: slug, full_name, email (уникален; тук
 * служебен <slug>@napomnyane.invalid), role = 'napomnyane'. Останалите имат
 * подразбиране, но се задават изрично: permissions '{}' (ролята сама решава —
 * вижда само „🔔 Напомняния“, отметка не добавя нищо), org, intake = false,
 * notify_new_leads = false, active = true, password_hash = null (вход с парола
 * невъзможен, докато Ивайло не натисне „🔑 Нова парола“).
 */
export function napraviZapis({ ime, telefon, org = "promarketing", sait = "https://promarketing.pw", dni = 21, token, now = new Date() }) {
  const fullName = String(ime ?? "").trim();
  if (!fullName) throw new Error("Липсва --ime");
  if (!ORGS.includes(org)) throw new Error(`--org трябва да е едно от: ${ORGS.join(", ")}`);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error("невалиден токен");
  const slug = slugify(fullName);
  const email = `${slug}@napomnyane.invalid`;
  const hash = createHash("sha256").update(token, "utf8").digest("hex");
  const expires = new Date(now.getTime() + Number(dni) * 86_400_000).toISOString();
  const tel = String(telefon ?? "").trim() || null;
  const sql = `-- Член „${fullName}“ · роля napomnyane · личен линк до ${expires}
insert into public.team_members
  (slug, full_name, email, phone, role, title, permissions, org, intake, notify_new_leads, active, password_hash, login_token_hash, login_token_expires_at)
values
  (${sqlStr(slug)}, ${sqlStr(fullName)}, ${sqlStr(email)}, ${sqlStr(tel)}, 'napomnyane', 'напомняния преди уебинара', '{}'::jsonb, ${sqlStr(org)}, false, false, true, null, ${sqlStr(hash)}, ${sqlStr(expires)})
on conflict (email) do update set
  login_token_hash = excluded.login_token_hash,
  login_token_expires_at = excluded.login_token_expires_at,
  phone = coalesce(excluded.phone, public.team_members.phone),
  active = true,
  updated_at = now()
where public.team_members.role = 'napomnyane';
`;
  const link = `${String(sait).replace(/\/+$/, "")}/ekip/v/${token}`;
  return { slug, email, sql, link, expires };
}

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) out[a.slice(2)] = argv[i + 1] ?? "";
  }
  return out;
}

const isMain = import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("napomnyane-link.mjs");
if (isMain && !process.env.VITEST) {
  const a = args(process.argv.slice(2));
  if (!a.izhod) {
    console.error('Нужно е --izhod <файл>. Пример: node scripts/napomnyane-link.mjs --ime "Росенка Симеонова" --telefon "0888…" --org promarketing --izhod ./rosenka-link.txt');
    process.exit(1);
  }
  const token = randomBytes(32).toString("base64url");
  const z = napraviZapis({ ime: a.ime, telefon: a.telefon, org: a.org || "promarketing", sait: a.sait || "https://promarketing.pw", dni: a.dni || 21, token });
  const file = resolve(a.izhod);
  writeFileSync(
    file,
    `${z.sql}\n-- Линкът (показва се само тук; в базата стои само хешът):\n-- ${z.link}\n`,
    { mode: 0o600 }
  );
  console.log(`Записано в ${file} (SQL + линк). Член: ${z.slug} · роля napomnyane · важи до ${z.expires}.`);
}
