import { ORG, abs } from "@/lib/seo/site";

import { PageSchema } from "@/components/seo/PageSchema";
import { withSocial } from "@/lib/seo/social";
/* Политика за бисквитките.

   Тази страница се сочи от долния колонтитул на целия сайт, но досега
   не съществуваше — тоест всяка страница водеше към 404. Google брои
   счупените вътрешни връзки като сигнал за изоставен сайт, а Search
   Console ги показва първи. Плюс това страницата е и задължителна,
   защото на сайта работят Meta Pixel и PostHog. */

export const metadata = withSocial({
  title: "Политика за бисквитките",
  description:
    "Какви бисквитки ползва promarketing.pw, за какво служат, колко време остават на устройството ти и как да ги изтриеш или блокираш от браузъра.",
  alternates: { canonical: abs("/cookies") },
});

const updatedAt = "22 декември 2026 г.";

const COOKIES = [
  {
    name: "Технически (задължителни)",
    purpose:
      "Пазят сесията, езика и състоянието на формите. Без тях сайтът не работи, затова не подлежат на отказ.",
    life: "До затваряне на браузъра или до 12 месеца",
  },
  {
    name: "Meta Pixel (_fbp, _fbc)",
    purpose:
      "Отчита колко от посетителите идват от реклами във Facebook и Instagram и кои от тях стигат до запитване.",
    life: "До 90 дни",
  },
  {
    name: "PostHog (аналитика)",
    purpose:
      "Брои посещения и показва кои страници се четат. Данните се обобщават — не служат за разпознаване на конкретен човек.",
    life: "До 12 месеца",
  },
  {
    name: "pm_ref (препоръка)",
    purpose:
      "Слага се само ако отвориш сайта през линк на наш партньор (promarketing.pw/r/…). Помни кой те е препоръчал, за да му платим комисионната, ако станеш клиент. Пази само кода на линка.",
    life: "До 90 дни",
  },
  {
    name: "pm_afiliat (вход за партньори)",
    purpose: "Слага се само при вход в профила на партньор (promarketing.pw/afiliat) и го държи влязъл.",
    life: "До 60 дни",
  },
];

export default function CookiesPage() {
  return (
    <>
      <PageSchema path="/cookies" name="Политика за бисквитките" description="Какви бисквитки използва promarketing.pw и как се управляват." crumb="Бисквитки" />
    <article>
      <h1>
        Политика за бисквитките
      </h1>
      <p>В сила от {updatedAt}</p>

      <p>
        Бисквитките са малки текстови файлове, които сайтът оставя в браузъра ти. Тук е описано
        точно какви използва <strong>{ORG.legalName}</strong> на {" "}
        <a className="text-[var(--color-accent-cyan)]" href="https://promarketing.pw">
          promarketing.pw
        </a>
        , за какво служат и как да ги изключиш.
      </p>

      <h2>Какви бисквитки използваме</h2>
      <div className="pmA-tablica">
        <table>
          <thead>
            <tr>
              <th scope="col">Вид</th>
              <th scope="col">За какво служи</th>
              <th scope="col">Срок</th>
            </tr>
          </thead>
          <tbody>
            {COOKIES.map((c) => (
              <tr key={c.name}>
                <td data-et="Вид">{c.name}</td>
                <td data-et="За какво служи">{c.purpose}</td>
                <td data-et="Срок">{c.life}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Как да ги управляваш</h2>
      <p>
        Всеки браузър позволява бисквитките да се изтрият или да се блокират — обикновено в
        „Настройки → Поверителност". Изключиш ли рекламните и аналитичните, сайтът продължава да
        работи напълно нормално; спира само отчитането на това откъде си дошъл.
      </p>
      <p>
        Отказ от проследяването на Meta е достъпен и в настройките за реклами на самия Facebook
        акаунт, независимо от нашия сайт.
      </p>

      <h2>Въпроси</h2>
      <p>
        Пиши ни на{" "}
        <a className="text-[var(--color-accent-cyan)]" href={`mailto:${ORG.email}`}>
          {ORG.email}
        </a>{" "}
        или се обади на {ORG.phoneDisplay}. Отговаряме в рамките на работния ден.
      </p>
      <p>
        {ORG.legalName} · ЕИК {ORG.taxId} · ДДС {ORG.vatId} · {ORG.city}, България
      </p>
    </article>
    </>
  );
}
