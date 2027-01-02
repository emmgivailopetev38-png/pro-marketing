import { describe, expect, it } from "vitest";
import { canSee, defaultModules, homeFor, modulesFromForm, navFor, permissionsFromForm, visibleModules } from "./roles";
import { TEAM_MODULES, type TeamModule } from "./types";

/** Формата от /admin/ekip такава, каквато я праща браузърът: скрито „0“, после „1“ за отметнатите. */
function adminForm(checked: TeamModule[]): FormData {
  const fd = new FormData();
  for (const m of TEAM_MODULES) {
    fd.append(`mod_${m}`, "0");
    if (checked.includes(m)) fd.append(`mod_${m}`, "1");
  }
  return fd;
}

describe("roles: кой какво вижда", () => {
  it("сетърът вижда опашката, задачите, съобщенията и материалите — не цените", () => {
    const m = { role: "setter" as const, permissions: null };
    expect(canSee(m, "zvanene")).toBe(true);
    expect(canSee(m, "ceni")).toBe(false);
    expect(canSee(m, "komisioni")).toBe(false);
    expect(homeFor(m)).toBe("/ekip");
  });

  it("продавачът влиза на продажбите, вижда цени и комисионни, но не опашката", () => {
    const m = { role: "sales" as const, permissions: {} };
    expect(homeFor(m)).toBe("/ekip/prodazhbi");
    expect(canSee(m, "zvanene")).toBe(false);
    expect(canSee(m, "ceni")).toBe(true);
    expect(canSee(m, "komisioni")).toBe(true);
  });

  it("изпълнението и маркетингът влизат на проектите", () => {
    expect(homeFor({ role: "delivery", permissions: null })).toBe("/ekip/proekti");
    expect(homeFor({ role: "marketing", permissions: null })).toBe("/ekip/proekti");
    // Маркетинг партньор само с „Маркетинг“ и „Календар“: влиза на „Маркетинг“, не на „Задачи“, които не вижда.
    const samoMarketing = { proekti: false, asistent: false, zadachi: false, saobshtenia: false, materiali: false, avtomatizacii: false, napredak: false, belezhki: false, kalendar: true };
    const partnyor = { role: "marketing" as const, permissions: { modules: samoMarketing } };
    expect(visibleModules(partnyor).sort()).toEqual(["kalendar", "marketing"]);
    expect(homeFor(partnyor)).toBe("/ekip/marketing");
    expect(canSee(partnyor, "zadachi")).toBe(false);
    // Само един модул извън обичайния ред: отива на него.
    expect(homeFor({ role: "marketing", permissions: { modules: { ...samoMarketing, marketing: false } } })).toBe("/ekip/kalendar");
  });

  it("правата по човек надделяват над ролята и в двете посоки", () => {
    const sales = { role: "sales" as const, permissions: { modules: { zvanene: true, ceni: false } } };
    expect(canSee(sales, "zvanene")).toBe(true);
    expect(canSee(sales, "ceni")).toBe(false);
    expect(visibleModules(sales)).toEqual(["dashboard", "otchet", "kalendar", "liidove", "klasacia", "asistent", "uebinar", "zvanene", "prodazhbi", "zadachi", "saobshtenia", "materiali", "demota", "avtomatizacii", "oferti", "dogovori", "komisioni", "napredak", "marketing", "belezhki", "razgovori", "operativki", "trenirovka", "tablo", "napomnyaniya"]);
  });

  it("собственикът вижда всичко, каквото и да пише в правата", () => {
    const o = { role: "owner" as const, permissions: { modules: { ceni: false } } };
    expect(canSee(o, "ceni")).toBe(true);
    expect(navFor(o)).toHaveLength(defaultModules("owner").length);
  });

  it("формата пази само разликата спрямо ролята", () => {
    const p = permissionsFromForm({ zvanene: "1", prodazhbi: "1", ceni: "0", zadachi: undefined }, "sales");
    expect(p).toEqual({ modules: { zvanene: true, ceni: false } });
    expect(permissionsFromForm({ prodazhbi: "1" }, "sales")).toEqual({});
  });

  it("човек без права, дошъл от старата схема, не пада", () => {
    expect(canSee({ role: "delivery", permissions: undefined }, "proekti")).toBe(true);
    expect(homeFor(null)).toBe("/ekip");
  });

  it("продавач с отметнато „Звънене“ влиза в правата — не всичко изключено (Елена, 26.09)", () => {
    const fd = adminForm(["zvanene", ...defaultModules("sales")]);
    expect(permissionsFromForm(modulesFromForm(fd), "sales")).toEqual({ modules: { zvanene: true } });
  });

  it("формата, оставена както е по ролята, не записва нищо", () => {
    expect(permissionsFromForm(modulesFromForm(adminForm(defaultModules("setter"))), "setter")).toEqual({});
  });

  it("махнатата отметка по роля се пази като изрично „не“", () => {
    const fd = adminForm(defaultModules("sales").filter((m) => m !== "ceni"));
    expect(permissionsFromForm(modulesFromForm(fd), "sales")).toEqual({ modules: { ceni: false } });
  });
});

describe("roles: „Табло“ (10.12.2026)", () => {
  it("вижда го екипът по продажбите — мениджър, сетър, клоузър — и собственикът", () => {
    for (const role of ["manager", "setter", "sales", "owner"] as const) {
      expect(canSee({ role, permissions: null }, "dashboard")).toBe(true);
    }
  });
  it("първо е в менюто", () => {
    expect(visibleModules({ role: "setter", permissions: null })[0]).toBe("dashboard");
    expect(navFor({ role: "manager", permissions: null })[0].href).toBe("/ekip/dashboard");
  });
  it("мениджърът влиза направо на него; сетърът и клоузърът остават на работата си", () => {
    expect(homeFor({ role: "manager", permissions: null })).toBe("/ekip/dashboard");
    expect(homeFor({ role: "setter", permissions: null })).toBe("/ekip");
    expect(homeFor({ role: "sales", permissions: null })).toBe("/ekip/prodazhbi");
  });
  it("мениджър без отметката се връща на „Екипът“", () => {
    expect(homeFor({ role: "manager", permissions: { modules: { dashboard: false } } })).toBe("/ekip/ekipat");
  });
  it("изпълнение и маркетинг — само с отметка; напомнянията и консултантът — никога", () => {
    expect(canSee({ role: "delivery", permissions: null }, "dashboard")).toBe(false);
    expect(canSee({ role: "marketing", permissions: { modules: { dashboard: true } } }, "dashboard")).toBe(true);
    expect(canSee({ role: "napomnyane", permissions: { modules: { dashboard: true } } }, "dashboard")).toBe(false);
    const konsultant = { role: "manager" as const, permissions: { modules: { dashboard: true } }, org: "konsultant" };
    expect(canSee(konsultant, "dashboard")).toBe(false);
    expect(homeFor(konsultant)).toBe("/ekip/ekipat");
  });
});

describe("roles: консултантът (org konsultant, 30.11.2026)", () => {
  const k = { role: "manager" as const, permissions: null, org: "konsultant" };
  it("вижда само екипа, таблото, разговорите, календара, лийдовете и тренировката", () => {
    expect(visibleModules(k).sort()).toEqual(["avtomatizacii", "ekipat", "kalendar", "liidove", "razgovori", "tablo", "trenirovka"].sort());
  });
  it("никога пари, цени, оферти, бизнес — дори с отметка", () => {
    const withTicks = { ...k, permissions: { modules: { ceni: true, oferti: true, komisioni: true, biznes: true, materiali: true, zvanene: true } } };
    for (const m of ["ceni", "oferti", "komisioni", "biznes", "materiali", "saobshtenia", "demo", "proekti", "zvanene", "klasacia"] as TeamModule[]) {
      expect(canSee(withTicks, m)).toBe(false);
    }
  });
  it("таблото на уебинара вижда целият екип по продажбите: мениджър, клоузър, сетър (30.11.2026)", () => {
    expect(canSee({ role: "manager", permissions: null }, "tablo")).toBe(true);
    expect(canSee({ role: "sales", permissions: null }, "tablo")).toBe(true);
    expect(canSee({ role: "setter", permissions: null }, "tablo")).toBe(true);
    expect(canSee({ role: "owner", permissions: null }, "tablo")).toBe(true);
  });
  it("таблото: изпълнение, маркетинг и напомнянията — не, дори с отметка", () => {
    for (const role of ["delivery", "marketing", "napomnyane"] as const) {
      expect(canSee({ role, permissions: { modules: { tablo: true } } }, "tablo")).toBe(false);
    }
  });
  it("таблото може да се махне на отделен продавач с отметка", () => {
    expect(canSee({ role: "sales", permissions: { modules: { tablo: false } } }, "tablo")).toBe(false);
  });
});

describe("roles: напомнянията (Росенка, 30.11.2026)", () => {
  const m = { role: "napomnyane" as const, permissions: null };
  it("вижда единствено /ekip/napomnyaniya — и влиза направо там", () => {
    expect(visibleModules(m)).toEqual(["napomnyaniya"]);
    expect(homeFor(m)).toBe("/ekip/napomnyaniya");
    expect(navFor(m).map((n) => n.href)).toEqual(["/ekip/napomnyaniya"]);
  });
  it("отметка в правата не ѝ дава друг модул", () => {
    const withExtra = { role: "napomnyane" as const, permissions: { modules: { zvanene: true, ceni: true, liidove: true, oferti: true } } };
    for (const mod of ["zvanene", "ceni", "liidove", "oferti", "prodazhbi", "asistent"] as const) expect(canSee(withExtra, mod)).toBe(false);
  });
  it("сетър, продавач и мениджър също виждат напомнянията", () => {
    expect(canSee({ role: "setter", permissions: null }, "napomnyaniya")).toBe(true);
    expect(canSee({ role: "sales", permissions: null }, "napomnyaniya")).toBe(true);
    expect(canSee({ role: "manager", permissions: null }, "napomnyaniya")).toBe(true);
    expect(defaultModules("napomnyane")).toEqual(["napomnyaniya"]);
  });
});

describe("roles: „Маркетинг“ (10.12.2026)", () => {
  it("вижда го екипът по продажбите и маркетингът — мениджър, сетър, клоузър, маркетинг, собственик", () => {
    for (const role of ["owner", "manager", "setter", "sales", "marketing"] as const) {
      expect(canSee({ role, permissions: null }, "marketing")).toBe(true);
    }
    expect(navFor({ role: "setter", permissions: null }).map((n) => n.href)).toContain("/ekip/marketing");
  });
  it("изпълнението и напомнянията — не; напомнянията дори с отметка", () => {
    expect(canSee({ role: "delivery", permissions: null }, "marketing")).toBe(false);
    expect(canSee({ role: "napomnyane", permissions: { modules: { marketing: true } } }, "marketing")).toBe(false);
  });
  it("консултантът — никога, дори с отметка (рекламният разход са пари)", () => {
    expect(canSee({ role: "manager", permissions: { modules: { marketing: true } }, org: "konsultant" }, "marketing")).toBe(false);
  });
});

describe("roles: „Оперативки“ (11.12.2026)", () => {
  it("вижда ги екипът по продажбите — мениджър, сетър, клоузър — и собственикът", () => {
    for (const role of ["owner", "manager", "setter", "sales"] as const) {
      expect(canSee({ role, permissions: null }, "operativki")).toBe(true);
    }
    expect(navFor({ role: "sales", permissions: null }).map((n) => n.href)).toContain("/ekip/operativki");
  });
  it("изпълнението и маркетингът — само с отметка", () => {
    for (const role of ["delivery", "marketing"] as const) {
      expect(canSee({ role, permissions: null }, "operativki")).toBe(false);
      expect(canSee({ role, permissions: { modules: { operativki: true } } }, "operativki")).toBe(true);
    }
  });
  it("напомнянията и консултантът — никога, дори с отметка", () => {
    expect(canSee({ role: "napomnyane", permissions: { modules: { operativki: true } } }, "operativki")).toBe(false);
    expect(canSee({ role: "manager", permissions: { modules: { operativki: true } }, org: "konsultant" }, "operativki")).toBe(false);
  });
  it("може да се махне на отделен човек", () => {
    expect(canSee({ role: "setter", permissions: { modules: { operativki: false } } }, "operativki")).toBe(false);
  });
  it("формата по ролята не записва нищо за модула", () => {
    expect(permissionsFromForm(modulesFromForm(adminForm(defaultModules("manager"))), "manager")).toEqual({});
  });
});

describe("roles: „Отчет EOD“ (11.12.2026)", () => {
  it("вижда го екипът по продажбите — мениджър, сетър, клоузър — и собственикът; в менюто е веднага след „Табло“", () => {
    for (const role of ["owner", "manager", "setter", "sales"] as const) {
      expect(canSee({ role, permissions: null }, "otchet")).toBe(true);
    }
    expect(navFor({ role: "setter", permissions: null }).slice(0, 2).map((n) => n.href)).toEqual(["/ekip/dashboard", "/ekip/otchet"]);
  });
  it("изпълнението и маркетингът — само с отметка", () => {
    for (const role of ["delivery", "marketing"] as const) {
      expect(canSee({ role, permissions: null }, "otchet")).toBe(false);
      expect(canSee({ role, permissions: { modules: { otchet: true } } }, "otchet")).toBe(true);
    }
  });
  it("напомнянията и консултантът — никога, дори с отметка", () => {
    expect(canSee({ role: "napomnyane", permissions: { modules: { otchet: true } } }, "otchet")).toBe(false);
    expect(canSee({ role: "manager", permissions: { modules: { otchet: true } }, org: "konsultant" }, "otchet")).toBe(false);
  });
  it("началната страница не се мени", () => {
    expect(homeFor({ role: "manager", permissions: null })).toBe("/ekip/dashboard");
    expect(homeFor({ role: "setter", permissions: null })).toBe("/ekip");
  });
});
