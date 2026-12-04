import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { zarediNapomnyaniya } from "@/lib/team/napomnyaniya";
import { denNaIzdanie, izdaniyaZaNapomnyaniya, parvoIme, vizhdaIzpusnali } from "@/lib/team/napomnyaniya-rules";
import { kluchNa } from "@/lib/uebinar/izdaniya";
import { Grupa, KakvoKazvash } from "@/components/ekip/Napomnyaniya";

export const dynamic = "force-dynamic";

/**
 * /ekip/napomnyaniya — напомнянията преди уебинара (30.11.2026, Росенка).
 * Един екран: какво да каже, кого да звънне, бутон „Обади се“ и три изхода.
 * Ролята „napomnyane“ вижда САМО записаните за текущото издание (01.12.2026) —
 * „Изпуснаха миналия“ за нея не се зарежда. Sales екипът и мениджърът виждат и двете.
 */
export default async function NapomnyaniyaPage() {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "napomnyaniya")) redirect(homeFor(actor.member));
  const samoNapomnyane = actor.kind === "member" && !vizhdaIzpusnali(actor.member.role);
  const [nav, s] = await Promise.all([ekipNav(actor), zarediNapomnyaniya({ sIzpusnali: !samoNapomnyane })]);
  // 04.12.2026: изданията не са заковани — новото е предстоящото (или няма), миналото — преди него.
  const { novo, minalo } = izdaniyaZaNapomnyaniya();
  const denNovo = novo ? (novo.slug === NA_ZHIVO.slug ? NA_ZHIVO.dayShort : novo.dateLabel) : null;
  const b = s.broyach;

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="napomnyaniya" unread={nav.unread} />
      <main className="space-y-5 px-4 py-4">
        <div>
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">🔔 Напомняния за уебинара</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {novo ? (
              <>
                Обучението „{novo.name}“ е {novo.dateLabel.charAt(0).toLowerCase() + novo.dateLabel.slice(1)} в {NA_ZHIVO.platform}. Звънни, напомни и натисни какво ти
                каза човекът.
              </>
            ) : (
              <>Следващата дата още не е обявена. Щом я има, записаните за нея излизат тук за напомняне.</>
            )}
          </p>
        </div>

        <KakvoKazvash ime={parvoIme(actor.name)} otvorena={samoNapomnyane} />

        <section className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.05] p-4">
          <p className="text-2xl font-bold">
            Потвърдили: <span className="text-emerald-300">{b.potvardili}</span> от {b.zvanni} звъннати
          </p>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            📵 не вдигнаха {b.nevdignali} · ❌ няма да дойдат {b.otkazali} · 🔔 остават {b.ostavat}
          </p>
        </section>

        <Grupa
          title={novo ? `🆕 Записани за обучението (${novo.label})` : "🆕 Записани за следващото обучение"}
          hint={samoNapomnyane || !novo ? undefined : "Записаха се за новото обучение. Напомни им да влязат."}
          rows={s.novi}
          grupa="novi"
          prazno={novo ? "Още няма записани. Щом някой се запише, излиза тук." : "Следващата дата още не е обявена."}
        />
        {!samoNapomnyane && minalo && (
          <Grupa
            title={`🔁 Изпуснаха миналия (${minalo.label})`}
            hint={
              novo
                ? "Бяха записани за миналото обучение, но не влязоха. Покани ги за новото."
                : "Бяха записани, но не влязоха. Следващата дата още не е обявена — щом я има, ги каниш оттук."
            }
            kazvash={
              novo
                ? `„Здравейте, обаждам се от екипа на Ивайло Петев. Бяхте записани за обучението „${NA_ZHIVO.name}“ ${denNaIzdanie(kluchNa(minalo))}. Правим го отново ${denNovo} в ${NA_ZHIVO.platform}. Записването е безплатно на ivailopetev.com. Ще успеете ли да влезете?“`
                : undefined
            }
            rows={s.izpusnali}
            grupa="izpusnali"
            prazno="Засега няма никого тук."
          />
        )}
      </main>
    </div>
  );
}
