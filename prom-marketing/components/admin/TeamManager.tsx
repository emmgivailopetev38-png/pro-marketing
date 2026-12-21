"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  createMemberAction,
  issueLichenLinkAction,
  resetPasswordAction,
  stopLichenLinkAction,
  toggleMemberAction,
  updateProfileAction,
  type LichenLinkResult,
  type TeamAdminResult,
} from "@/app/admin/(protected)/ekip/actions";
import { canSee, defaultModules } from "@/lib/team/roles";
import { TEAM_MODULES, TEAM_MODULE_LABEL, TEAM_ORGS, TEAM_ORG_LABEL, TEAM_ROLE_LABEL, TEAM_ROLES, type TeamMember, type TeamModule, type TeamRole } from "@/lib/team/types";

function PasswordBox({ r }: { r: TeamAdminResult | null }) {
  if (!r) return null;
  if (!r.ok) {
    return <p className="mt-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{r.error}</p>;
  }
  if (r.message) return <p className="mt-3 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{r.name ? `${r.name}: ` : ""}{r.message}</p>;
  if (!r.password) return null;
  return (
    <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
      <p className="font-semibold text-emerald-200">Паролата за {r.name ?? r.email} — показва се само сега:</p>
      <p className="mt-2 select-all font-mono text-2xl tracking-wider text-[var(--color-text-primary)]">{r.password}</p>
      <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
        Вход: <span className="font-mono">promarketing.pw/ekip</span> · имейл <span className="font-mono">{r.email}</span>.
        Прати му я по Viber. Ако се загуби — „Нова парола“ прави друга.
      </p>
    </div>
  );
}

function Pending({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-bold transition-all disabled:opacity-60"
      style={{ background: "var(--color-accent-cyan)", color: "var(--color-bg-void)" }}
    >
      {pending ? "…" : children}
    </button>
  );
}

const field =
  "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent-cyan)]/60";

/**
 * Модулите като отметки. Липсваща отметка = по ролята; сложената разлика се
 * пази в permissions. Така „вариант на профил“ е роля + няколко отметки.
 */
function ModuleToggles({ role, permissions }: { role: TeamRole; permissions: TeamMember["permissions"] }) {
  const [r, setR] = useState<TeamRole>(role);
  const select = useRef<HTMLSelectElement>(null);
  // React чисти формата след всяко изпращане. Контролирано меню (value=) няма
  // стойност по подразбиране и скачаше на първата опция — „Срещи“ — а следващият
  // запис сменяше ролята наистина. Затова менюто е с defaultValue, а изборът тук
  // се връща на записаната роля заедно с формата, за да тръгнат и отметките от нея.
  useEffect(() => {
    const form = select.current?.form;
    if (!form) return;
    const back = () => setR(role);
    form.addEventListener("reset", back);
    return () => form.removeEventListener("reset", back);
  }, [role]);
  const def = new Set(defaultModules(r));
  return (
    <div>
      <label className="block text-xs text-[var(--color-text-tertiary)]">
        Роля
        <select ref={select} name="role" defaultValue={role} onChange={(e) => setR(e.target.value as TeamRole)} className={field}>
          {TEAM_ROLES.filter((x) => x !== "owner").map((x) => (
            <option key={x} value={x}>
              {TEAM_ROLE_LABEL[x]}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-2 text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">Какво вижда в /ekip</p>
      <div className="mt-1 grid grid-cols-2 gap-1">
        {/* „Екипът“ е ниво (мениджър), не отметка — затова не е в списъка. */}
        {TEAM_MODULES.filter((m) => m !== "ekipat" && m !== "biznes").map((m: TeamModule) => {
          const initial = canSee({ role: r, permissions: r === role ? permissions : null }, m);
          return (
            <label key={`${r}-${m}`} className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
              <input type="hidden" name={`mod_${m}`} value="0" />
              <input type="checkbox" name={`mod_${m}`} value="1" defaultChecked={initial} className="accent-cyan-400" />
              {TEAM_MODULE_LABEL[m]}
              {def.has(m) && <span className="text-[10px] text-[var(--color-text-tertiary)]">(по роля)</span>}
            </label>
          );
        })}
      </div>
    </div>
  );
}

const fmtDen = (iso: string) => new Date(iso).toLocaleString("bg-BG", { timeZone: "Europe/Sofia", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/**
 * Личният линк (01.12.2026) — само за ролята „Напомняния“: тя влиза с едно
 * докосване, без имейл и парола. Линкът се показва ЕДИН път; новият спира стария.
 */
function LichenLink({ m }: { m: TeamMember }) {
  const [state, action, pending] = useActionState<LichenLinkResult | null, FormData>(issueLichenLinkAction, null);
  const [copied, setCopied] = useState(false);
  const exp = m.login_token_expires_at;
  const aktiven = !!exp && Date.parse(exp) > Date.now();
  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }
  return (
    <div className="mt-2 rounded-lg border border-cyan-500/20 bg-cyan-500/[0.04] p-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[var(--color-text-secondary)]">
          🔗 Личен линк: {aktiven ? <b className="text-emerald-300">важи до {fmtDen(exp!)}</b> : <span className="text-[var(--color-text-tertiary)]">няма активен</span>}
        </span>
        <form action={action}>
          <input type="hidden" name="id" value={m.id} />
          <button type="submit" disabled={pending} className="rounded-md border border-cyan-500/40 px-2.5 py-1 text-xs text-cyan-300 disabled:opacity-60">
            {pending ? "…" : "🔗 Нов личен линк"}
          </button>
        </form>
        {aktiven && (
          <form action={stopLichenLinkAction}>
            <input type="hidden" name="id" value={m.id} />
            <button type="submit" className="rounded-md border border-white/10 px-2.5 py-1 text-xs text-[var(--color-text-tertiary)]">
              Спри линка
            </button>
          </form>
        )}
      </div>
      {state && !state.ok && <p className="mt-2 text-red-300">{state.error}</p>}
      {state?.ok && state.link && (
        <div className="mt-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
          <p className="font-semibold text-emerald-200">Линкът за {m.full_name} — показва се само сега (важи 21 дни):</p>
          <p className="mt-1 break-all select-all font-mono text-[13px] text-[var(--color-text-primary)]">{state.link}</p>
          <button type="button" onClick={() => copy(state.link!)} className="mt-2 rounded-md border border-emerald-500/50 px-3 py-1.5 text-xs font-semibold text-emerald-200">
            {copied ? "✓ Копирано" : "📋 Копирай"}
          </button>
          <p className="mt-1 text-[var(--color-text-tertiary)]">Новият линк спира стария. Отваря само „🔔 Напомняния“.</p>
        </div>
      )}
    </div>
  );
}

function MemberRow({ m, onReset }: { m: TeamMember; onReset: (fd: FormData) => void }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<TeamAdminResult | null, FormData>(updateProfileAction, null);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-[200px] flex-1">
          <p className="font-semibold">
            {m.full_name}{" "}
            <span className="ml-1 rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-text-tertiary)]">
              {TEAM_ROLE_LABEL[m.role] ?? m.role}
            </span>
            {m.title && <span className="ml-2 text-xs text-[var(--color-text-secondary)]">{m.title}</span>}
            {!m.active && <span className="ml-2 text-xs text-red-300">спрян</span>}
          </p>
          <p className="text-xs text-[var(--color-text-tertiary)]">
            <span className="font-mono">{m.email}</span>
            {m.phone ? ` · ${m.phone}` : ""}
            {m.last_login_at
              ? ` · последен вход ${new Date(m.last_login_at).toLocaleString("bg-BG", { timeZone: "Europe/Sofia", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`
              : " · още не е влизал"}
          </p>
          {m.notes && <p className="mt-1 whitespace-pre-line text-xs text-[var(--color-text-secondary)]">{m.notes}</p>}
          {m.role === "napomnyane" && <LichenLink m={m} />}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setOpen((v) => !v)} className="rounded-md border border-white/10 px-2.5 py-1 text-xs text-[var(--color-text-secondary)]">
            ⚙️ Профил
          </button>
          <form action={toggleMemberAction}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="field" value="notify_new_leads" />
            <input type="hidden" name="value" value={m.notify_new_leads ? "0" : "1"} />
            <button
              type="submit"
              className={`rounded-md border px-2.5 py-1 text-xs ${m.notify_new_leads ? "border-cyan-500/40 text-cyan-300" : "border-white/10 text-[var(--color-text-tertiary)]"}`}
            >
              {m.notify_new_leads ? "✉️ Получава новите лийдове" : "✉️ Без известия"}
            </button>
          </form>
          <form action={onReset}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="email" value={m.email} />
            <input type="hidden" name="name" value={m.full_name} />
            <button type="submit" className="rounded-md border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300">
              🔑 Нова парола
            </button>
          </form>
          <form action={toggleMemberAction}>
            <input type="hidden" name="id" value={m.id} />
            <input type="hidden" name="field" value="active" />
            <input type="hidden" name="value" value={m.active ? "0" : "1"} />
            <button
              type="submit"
              className={`rounded-md border px-2.5 py-1 text-xs ${m.active ? "border-white/10 text-[var(--color-text-tertiary)]" : "border-emerald-500/40 text-emerald-300"}`}
            >
              {m.active ? "⏸ Спри достъпа" : "▶ Пусни достъпа"}
            </button>
          </form>
        </div>
      </div>
      {open && (
        <form action={action} className="mt-3 grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={m.id} />
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Име
            <input name="full_name" defaultValue={m.full_name} className={field} />
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Длъжност (както се показва)
            <input name="title" defaultValue={m.title ?? ""} placeholder="appointment setter · маркетинг · продавач" className={field} />
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Телефон
            <input name="phone" defaultValue={m.phone ?? ""} className={field} />
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Чий човек е (мениджърът вижда парите само на своите)
            <select name="org" defaultValue={m.org ?? "promarketing"} className={field}>
              {TEAM_ORGS.map((o) => (
                <option key={o} value={o}>
                  {TEAM_ORG_LABEL[o]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)] sm:col-span-2">
            Постоянен Meet линк (за клоузър — той е домакин на срещите си)
            <input name="meet_url" defaultValue={m.meet_url ?? ""} placeholder="https://meet.google.com/…" className={field} />
          </label>
          <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] sm:col-span-2">
            <input type="hidden" name="intake" value="0" />
            <input type="checkbox" name="intake" value="1" defaultChecked={m.intake !== false} className="accent-cyan-400" />
            Поема НОВИТЕ лийдове от рекламата и неразпределените стари (за сетъра; клоузър само със срещи — без отметка)
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)] sm:col-span-2">
            Уговорката (комисиона, срок, кога започва)
            <textarea name="notes" rows={2} defaultValue={m.notes ?? ""} className={field} />
          </label>
          <div className="sm:col-span-2">
            {/* Нов ключ при записани нови права → менюто и отметките тръгват от тях, не от старите. */}
            <ModuleToggles key={`${m.role}:${JSON.stringify(m.permissions ?? {})}`} role={m.role} permissions={m.permissions} />
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Pending>Запази профила</Pending>
            {state && <span className={`text-xs ${state.ok ? "text-emerald-300" : "text-red-300"}`}>{state.ok ? "Записано." : state.error}</span>}
          </div>
        </form>
      )}
    </li>
  );
}

export function TeamManager({ members }: { members: TeamMember[] }) {
  const [created, createAction] = useActionState<TeamAdminResult | null, FormData>(createMemberAction, null);
  const [reset, resetAction] = useActionState<TeamAdminResult | null, FormData>(resetPasswordAction, null);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
      <section className="cc-panel p-5">
        <h2 className="font-display text-lg font-bold">Екипът · {members.length}</h2>
        <PasswordBox r={reset} />
        <ul className="mt-4 divide-y divide-white/5">
          {members.length === 0 && (
            <li className="py-6 text-center text-sm text-[var(--color-text-secondary)]">Още никой. Добави първия отдясно.</li>
          )}
          {members.map((m) => (
            <MemberRow key={m.id} m={m} onReset={resetAction} />
          ))}
        </ul>
      </section>

      <section className="cc-panel p-5">
        <h2 className="font-display text-lg font-bold">Нов човек</h2>
        <form action={createAction} className="mt-3 space-y-3">
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Име
            <input name="full_name" required placeholder="Име Фамилия" className={field} />
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Имейл (с него влиза; за „Напомняния“ не е нужен — тя влиза с личен линк)
            <input name="email" type="email" placeholder="ime@gmail.com" className={field} />
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Телефон
            <input name="phone" placeholder="0888 …" className={field} />
          </label>
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Длъжност (както се показва)
            <input name="title" placeholder="продавач" className={field} />
          </label>
          <ModuleToggles role="setter" permissions={null} />
          <label className="block text-xs text-[var(--color-text-tertiary)]">
            Уговорката (комисиона, срок, кога започва)
            <textarea name="notes" rows={3} className={field} />
          </label>
          <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
            <input type="hidden" name="notify_new_leads" value="0" />
            <input type="checkbox" name="notify_new_leads" value="1" /> Получава писмо при всеки нов лийд (за сетъра)
          </label>
          <Pending>Създай и покажи паролата</Pending>
        </form>
        <PasswordBox r={created} />
      </section>
    </div>
  );
}
