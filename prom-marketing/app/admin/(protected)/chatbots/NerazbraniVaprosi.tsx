import Link from "next/link";
import { PAT_S_DUMI } from "@/lib/admin/chat-dumi";
import { NAI_MNOGO_VAPROSI, type NerazbranVapros } from "@/lib/admin/chat-vaprosi";

/** Въпросите, за които чатът на сайта няма отговор: оттук знаем какво да допишем в базата. */
export function NerazbraniVaprosi({ vaprosi, greshka }: { vaprosi: NerazbranVapros[]; greshka: boolean }) {
  return (
    <section className="cc-panel p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-semibold">Въпроси без готов отговор (30 дни)</h2>
        <span className="font-mono text-xs text-[var(--color-text-tertiary)]">
          {vaprosi.length === NAI_MNOGO_VAPROSI ? `последните ${NAI_MNOGO_VAPROSI}` : vaprosi.length}
        </span>
      </div>
      {greshka ? (
        <p className="text-sm text-amber-300">Въпросите не се заредиха. Презареди страницата.</p>
      ) : vaprosi.length === 0 ? (
        <p className="text-sm text-[var(--color-text-secondary)]">
          Няма записани въпроси без отговор за последните 30 дни.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {vaprosi.map((v) => (
            <li key={v.id}>
              <Link
                href={`/admin/chatbots/${v.conversation_id}`}
                className="flex items-start justify-between gap-3 rounded-lg border border-[var(--color-border-default)] px-3 py-2 transition hover:border-[var(--color-accent-cyan)]/40"
              >
                <span className="min-w-0">
                  <span className="line-clamp-2 break-words text-sm">{v.content}</span>
                  {v.pat && (
                    <span className="mt-0.5 line-clamp-1 break-words text-xs text-[var(--color-text-tertiary)]">
                      {PAT_S_DUMI[v.pat]}
                      {v.popravka && `, после написа: „${v.popravka}“`}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--color-text-tertiary)]">
                  {new Date(v.created_at).toLocaleString("bg-BG", {
                    timeZone: "Europe/Sofia",
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
