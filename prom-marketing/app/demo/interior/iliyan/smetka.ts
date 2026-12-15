// Количествената сметка и бюджетът от–до, смятани от геометрията на проекта.
// Цените са примерни (каталогът в danni.ts); бюджетът е сборът по ниските и по високите.

import { NORMI, TAVAN, VISOCHINA_PLOCHKI, produkt, type StaiaId } from "./danni";
import { chislo, kvm, sm } from "./format";
import { izberi, vzemi } from "./proekt-materiali";
import { banyaPlosti, kuhnyaPlosti, mebeliPlosti, staiSteni } from "./smetka-pomosht";
import { kr, r2, redBroi, redOpakovka, redTrud, sbor, type Osnova } from "./smetka-redove";
import type { BrokerRed, Proekt, Smetka, SmetkaGrupa, SmetkaRed } from "./tipove";

// Разходни норми за плочките (кг на кв. м).
const LEPILO_KG = 5;
const FUGA_KG = 0.4;
const HIDRO_KG = 1.5;
const HIDRO_SLOEVE = 2;
const DUSH_HIDRO_V = 2.0; // стените около душа се изолират до 2,00 м
const TAPET_SH = 0.53; // ролка 0,53 × 10,05 м
const TAPET_DALZH = 10.05;
const TAPET_ZAPAS = 0.1;

const KRATKO: Record<StaiaId, string> = {
  dnevna: "дневна",
  spalnya: "спалня",
  detska: "детска",
  koridor: "коридор",
  banya: "баня",
  kiler: "мокро помещение",
};

const GRUPI: { id: SmetkaGrupa; ime: string }[] = [
  { id: "podove", ime: "Подове" },
  { id: "steni", ime: "Стени и тавани" },
  { id: "banya", ime: "Баня" },
  { id: "kuhnya", ime: "Кухня" },
  { id: "mebeli", ime: "Мебели по поръчка" },
  { id: "vrati", ime: "Интериорни врати" },
  { id: "izpalnenie", ime: "Изпълнение" },
];

const BROKER: { id: BrokerRed; ime: string }[] = [
  { id: "materiali", ime: "Подове, стени и врати" },
  { id: "kuhnyaMebeli", ime: "Кухня и мебели, с изработката" },
  { id: "banya", ime: "Баня, с монтажа" },
  { id: "izpalnenie", ime: "Ремонтни работи" },
];

const pct = (x: number) => `${chislo(x * 100, 0)} %`;
const spisak = (ids: StaiaId[]) => {
  const s = ids.map((id) => KRATKO[id]).join(", ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function sametni(p: Proekt): Smetka {
  const { izbor } = izberi(p.vhod);
  const redove: SmetkaRed[] = [];
  const O = (id: string, grupa: SmetkaGrupa, broker: BrokerRed, kade: string, linii: string[]): Osnova => ({ id, grupa, broker, kade, linii });
  const ss = staiSteni(p);
  const suhiId = p.stai.filter((s) => s.pod === "darvo").map((s) => s.id);
  const suhi = ss.filter((s) => suhiId.includes(s.id));
  const mokri = ss.filter((s) => !suhiId.includes(s.id));
  const kadeSuhi = spisak(suhiId);
  const kadeMokri = spisak(mokri.map((s) => s.id));
  const kp = kuhnyaPlosti(p.mebeli);
  const mp = mebeliPlosti(p.mebeli);
  const bp = banyaPlosti(p);
  const plosht = p.plosht;

  // ───────── подове ─────────
  const podSuh = r2(suhi.reduce((a, s) => a + s.plosht, 0));
  const podNuzhno = r2(podSuh * (1 + NORMI.firaLaminat));
  const vinil = p.vhod.kuche === "da";
  redove.push(
    redOpakovka(O("pod", "podove", "materiali", kadeSuhi, [`Под: ${sbor(suhi.map((s) => s.plosht))} = ${kvm(podSuh)}`, `+ ${pct(NORMI.firaLaminat)} фира = ${kvm(podNuzhno)}`]), izbor.pod, podNuzhno),
  );
  if (!vinil) redove.push(redOpakovka(O("podlozhka", "podove", "materiali", kadeSuhi, [`Под ламината: ${kvm(podSuh)}`, `+ ${pct(NORMI.firaLaminat)} застъпване = ${kvm(podNuzhno)}`]), izbor.podlozhka, podNuzhno));
  const podMokar = r2(mokri.reduce((a, s) => a + s.plosht, 0));
  const podMokarN = r2(podMokar * (1 + NORMI.firaPlochki));
  redove.push(
    redOpakovka(
      O("pod-plochki", "podove", "banya", kadeMokri, [`Под: ${mokri.map((s) => `${KRATKO[s.id]} ${chislo(s.plosht)}`).join(" + ")} = ${kvm(podMokar)}`, `+ ${pct(NORMI.firaPlochki)} фира = ${kvm(podMokarN)}`]),
      izbor.podBanya,
      podMokarN,
    ),
  );
  const obikSuhi = r2(suhi.reduce((a, s) => a + s.obik, 0));
  const vratiSuhi = r2(suhi.reduce((a, s) => a + s.vrati, 0));
  const pervazNet = r2(obikSuhi - vratiSuhi - kp.dalzhina);
  const pervazN = r2(pervazNet * (1 + NORMI.pervazFira));
  redove.push(
    redOpakovka(
      O("pervaz", "podove", "materiali", kadeSuhi, [
        `Обиколка: ${sbor(suhi.map((s) => s.obik))} = ${chislo(obikSuhi)} м`,
        `− врати ${chislo(vratiSuhi)} м − зад кухнята ${chislo(kp.dalzhina)} м = ${chislo(pervazNet)} м`,
        `+ ${pct(NORMI.pervazFira)} фира = ${chislo(pervazN)} м`,
      ]),
      izbor.pervaz,
      pervazN,
    ),
  );

  // ───────── стени и тавани ─────────
  const otvSuhi = r2(suhi.reduce((a, s) => a + s.otvori, 0));
  const steniSuhi = r2(obikSuhi * TAVAN - otvSuhi);
  const akcentS = p.akcentStena ? p.steni.find((s) => s.id === p.akcentStena?.stenaId) : undefined;
  const akcentL = akcentS ? r2(akcentS.os === "v" ? akcentS.r.y1 - akcentS.r.y0 : akcentS.r.x1 - akcentS.r.x0) : 0;
  const akcentPl = r2(akcentL * TAVAN);
  const kiler = ss.find((s) => s.id === "kiler");
  const kilerSt = kiler ? r2(kiler.obik * TAVAN - kiler.otvori) : 0;
  const boyaPl = r2(steniSuhi - akcentPl + bp.nadPlochki + kilerSt);
  const litri = (a: number) => r2((a * NORMI.sloeveBoya) / NORMI.boyaKvMNaLitarZaSloi);
  const sloi = `× ${NORMI.sloeveBoya} слоя ÷ ${NORMI.boyaKvMNaLitarZaSloi} кв. м/л`;
  redove.push(
    redOpakovka(
      O("boya-steni", "steni", "materiali", `${kadeSuhi}, баня над плочките, мокро помещение`, [
        `Сухи стаи: ${chislo(obikSuhi)} м × ${chislo(TAVAN)} м − отвори ${chislo(otvSuhi)} кв. м = ${kvm(steniSuhi)}`,
        `− зад леглото ${chislo(akcentPl)} + баня над плочките ${chislo(bp.nadPlochki)} + мокро помещение ${chislo(kilerSt)} = ${kvm(boyaPl)}`,
        `${sloi} = ${chislo(litri(boyaPl))} л`,
      ]),
      izbor.boyaStena,
      litri(boyaPl),
    ),
  );
  const akcentLamperia = izbor.akcent.vid?.tip === "lamperia";
  const akcentTapet = izbor.akcent.cenaZa === "ролка";
  const naStena = `Стена зад леглото: ${chislo(akcentL)} м`;
  if (akcentTapet) {
    const pasi = Math.ceil(akcentL / TAPET_SH - 1e-6);
    const naRolka = Math.floor(TAPET_DALZH / (TAVAN + TAPET_ZAPAS));
    const rolki = Math.ceil(pasi / naRolka - 1e-9);
    redove.push(
      redBroi(
        O("akcent", "steni", "materiali", "Спалня, стената зад леглото", [
          `${naStena} ÷ ${chislo(TAPET_SH)} м = ${pasi} пана`,
          `Пано ${chislo(TAVAN)} м + ${chislo(TAPET_ZAPAS)} м за шарката → ${naRolka} пана на ролка от ${chislo(TAPET_DALZH)} м`,
          `${pasi} ÷ ${naRolka} = ${rolki} ролки`,
        ]),
        izbor.akcent,
        rolki,
      ),
    );
  } else if (akcentLamperia && izbor.akcent.vid?.tip === "lamperia") {
    const dask = izbor.akcent.vid.sh;
    const del = akcentL / dask;
    const n = Math.ceil(del - 1e-6);
    redove.push(
      redBroi(O("akcent", "steni", "materiali", "Спалня, стената зад леглото", [`${naStena} ÷ ${chislo(dask)} м = ${chislo(del, 1)} → ${n} дъски`, `Дъска ${chislo(dask)} × ${chislo(TAVAN)} м, колкото е таванът`]), izbor.akcent, n),
    );
  } else {
    redove.push(
      redOpakovka(O("akcent", "steni", "materiali", "Спалня, стената зад леглото", [`${naStena} × ${chislo(TAVAN)} м = ${kvm(akcentPl)}`, `${sloi} = ${chislo(litri(akcentPl))} л`]), izbor.akcent, litri(akcentPl)),
    );
  }
  const tavani = r2(p.stai.reduce((a, s) => a + s.plosht, 0));
  redove.push(
    redOpakovka(
      O("boya-tavan", "steni", "materiali", "Всички стаи", [`Тавани: ${p.stai.map((s) => `${KRATKO[s.id]} ${chislo(s.plosht)}`).join(" + ")} = ${kvm(tavani)}`, `${sloi} = ${chislo(litri(tavani))} л`]),
      izbor.boyaTavan,
      litri(tavani),
    ),
  );
  const akcentBezBoya = akcentLamperia || akcentTapet;
  const boyaVsichko = r2(boyaPl + (akcentBezBoya ? 0 : akcentPl));
  const grundPl = r2(boyaVsichko + tavani);
  const grundL = r2(grundPl / NORMI.grundKvMNaLitar);
  redove.push(
    redOpakovka(O("grund", "steni", "materiali", "Стени и тавани", [`Стени ${chislo(boyaVsichko)} + тавани ${chislo(tavani)} = ${kvm(grundPl)}`, `÷ ${NORMI.grundKvMNaLitar} кв. м/л = ${chislo(grundL)} л`]), izbor.grund, grundL),
  );

  // ───────── баня ─────────
  const plSteniN = r2(bp.plochkiSteni * (1 + NORMI.firaPlochki));
  redove.push(
    redOpakovka(
      O("plochki-steni", "banya", "banya", "Баня, стените до 2,40 м", [
        `Баня: ${chislo(bp.obik)} м обиколка × ${chislo(VISOCHINA_PLOCHKI)} м − врата ${chislo(bp.vrataPl)} кв. м = ${kvm(bp.plochkiSteni)}`,
        `+ ${pct(NORMI.firaPlochki)} фира = ${kvm(plSteniN)}`,
      ]),
      izbor.plochkiStena,
      plSteniN,
    ),
  );
  const plochki = r2(bp.plochkiSteni + podMokar);
  const naPlochki = `Плочки: стени ${chislo(bp.plochkiSteni)} + под ${chislo(podMokar)} = ${kvm(plochki)}`;
  redove.push(redOpakovka(O("lepilo", "banya", "banya", kadeMokri, [naPlochki, `× ${LEPILO_KG} кг/кв. м = ${chislo(plochki * LEPILO_KG)} кг`]), izbor.lepilo, plochki * LEPILO_KG));
  redove.push(redOpakovka(O("fuga", "banya", "banya", kadeMokri, [naPlochki, `× ${kr(FUGA_KG)} кг/кв. м = ${chislo(plochki * FUGA_KG)} кг`]), izbor.fuga, plochki * FUGA_KG));
  const hidroPl = r2(bp.hidroPod + bp.dushSteni * DUSH_HIDRO_V);
  const hidroKg = r2(hidroPl * HIDRO_KG * HIDRO_SLOEVE);
  redove.push(
    redOpakovka(
      O("hidro", "banya", "banya", "Баня: под и стените около душа", [
        `Под ${chislo(bp.hidroPod)} + около душа ${chislo(bp.dushSteni)} м × ${chislo(DUSH_HIDRO_V)} м = ${kvm(hidroPl)}`,
        `× ${kr(HIDRO_KG)} кг/кв. м × ${HIDRO_SLOEVE} слоя = ${chislo(hidroKg)} кг`,
      ]),
      izbor.hidro,
      hidroKg,
    ),
  );
  const mivka = p.mebeli.find((m) => m.vid === "mivkaBanya");
  const dush = p.mebeli.find((m) => m.vid === "dush");
  const mivkaSm = mivka ? Math.round(mivka.sh * 100) : 60;
  const dushSm = dush ? Math.round(dush.sh * 100) : 90;
  const pr_ = (ids: string[]) => vzemi(ids.find((id) => produktIma(id)) ?? ids[ids.length - 1], p.vhod);
  const sanitaria: [string, ReturnType<typeof produkt>, string][] = [
    ["wc", izbor.wc, "Тоалетна 36 × 54 см, на дясната стена"],
    ["ramka", izbor.ramkaWc, "Една за тоалетната"],
    ["mivka-banya", pr_([`bs-mivka-${mivkaSm}`, "bs-mivka-60"]), `Мивка ${mivkaSm} см, проверена до вратата`],
    ["ogledalo", pr_([`bs-ogledalo-${mivkaSm}`, "bs-ogledalo-60"]), `Над мивката, ${sm(mivka ? mivka.sh : 0.6)}`],
    ["korito", pr_([`bs-korito-${dushSm}`, "bs-korito-90"]), `Душ ${dush ? `${Math.round(dush.sh * 100)} × ${Math.round(dush.d * 100)}` : ""} см`],
    ["staklo", vzemi(dushSm >= 120 ? "bs-staklo-90" : "bs-staklo-70", p.vhod), "Стъклен параван към душа"],
    ["smesitel-mivka", izbor.smesitelMivka, "Смесител за мивката"],
    ["smesitel-dush", izbor.smesitelDush, "Душ система"],
  ];
  for (const [id, pd, kak] of sanitaria) redove.push(redBroi(O(id, "banya", "banya", "Баня", [`${kak} · 1 бр.`]), pd, 1));

  // ───────── кухня ─────────
  const br = (n: number, ed: string, mn: string) => `${n} ${n === 1 ? ed : mn}`;
  const kuhnyaOpis = [br(kp.opis.dolni, "долен", "долни"), br(kp.opis.gorni, "горен", "горни"), ...(kp.opis.koloni ? [br(kp.opis.koloni, "колона", "колони")] : []), ...(kp.ostrov ? ["остров"] : [])].join(", ");
  const fira = NORMI.firaPloskosti;
  const korpusN = r2(kp.korpus * (1 + fira));
  redove.push(redOpakovka(O("korpusi", "kuhnya", "kuhnyaMebeli", "Кухня", [`Корпуси: ${kuhnyaOpis} = ${kvm(kp.korpus)}`, `+ ${pct(fira)} фира = ${kvm(korpusN)}`]), izbor.korpus, korpusN));
  if (izbor.frontDolen.id === izbor.frontGoren.id) {
    const f = r2(kp.frontDolen + kp.frontGoren);
    redove.push(redOpakovka(O("frontove", "kuhnya", "kuhnyaMebeli", "Кухня", [`Фронтове: долни ${chislo(kp.frontDolen)} + горни и колони ${chislo(kp.frontGoren)} = ${kvm(f)}`, `+ ${pct(fira)} фира = ${kvm(f * (1 + fira))}`]), izbor.frontDolen, f * (1 + fira)));
  } else {
    redove.push(redOpakovka(O("front-dolen", "kuhnya", "kuhnyaMebeli", "Кухня, долни модули", [`Фронтове долни и цокъл = ${kvm(kp.frontDolen)}`, `+ ${pct(fira)} фира = ${kvm(kp.frontDolen * (1 + fira))}`]), izbor.frontDolen, kp.frontDolen * (1 + fira)));
    redove.push(redOpakovka(O("front-goren", "kuhnya", "kuhnyaMebeli", "Кухня, горни и колони", [`Фронтове горни и колони = ${kvm(kp.frontGoren)}`, `+ ${pct(fira)} фира = ${kvm(kp.frontGoren * (1 + fira))}`]), izbor.frontGoren, kp.frontGoren * (1 + fira)));
  }
  const plotStena = r2(kp.plot - kp.ostrov);
  redove.push(redBroi(O("plot", "kuhnya", "kuhnyaMebeli", "Кухня", [`По стената ${chislo(plotStena)} л. м${kp.ostrov ? ` + остров ${chislo(kp.ostrov)} л. м = ${chislo(kp.plot)} л. м` : ""}`]), izbor.plot, kp.plot));
  redove.push(redBroi(O("mivka-kuhnya", "kuhnya", "kuhnyaMebeli", "Кухня", ["В модула с мивката · 1 бр."]), izbor.kuhnyaMivka, 1));
  redove.push(redBroi(O("smesitel-kuhnya", "kuhnya", "kuhnyaMebeli", "Кухня", ["За кухненската мивка · 1 бр."]), izbor.smesitelKuhnya, 1));
  redove.push(redBroi(O("panti-kuhnya", "kuhnya", "kuhnyaMebeli", "Кухня", [`${kp.vrati} врати × 2 панти = ${kp.vrati * 2} бр.`]), izbor.panta, kp.vrati * 2));
  redove.push(redBroi(O("chekmedzheta", "kuhnya", "kuhnyaMebeli", "Кухня", [`Чекмеджета: ${kp.chekmedzheta} комплекта`]), izbor.chekmedzhe, kp.chekmedzheta));

  // ───────── мебели по поръчка ─────────
  const mN = r2(mp.plosht * (1 + fira));
  redove.push(redOpakovka(O("dekor", "mebeli", "kuhnyaMebeli", "Спалня, детска, коридор, дневна", [`${mp.spisak.join(", ")} = ${kvm(mp.plosht)}`, `+ ${pct(fira)} фира = ${kvm(mN)}`]), izbor.dekor, mN));
  if (mp.panti) redove.push(redBroi(O("panti-mebeli", "mebeli", "kuhnyaMebeli", "Гардероби и шкаф в коридора", [`Врати на гардеробите и шкафа: ${mp.panti} панти`]), izbor.panta, mp.panti));

  // ───────── интериорни врати ─────────
  const vrati = p.otvori.filter((o) => o.vid === "vrata");
  const poShirina = [...new Set(vrati.map((o) => o.sh))].sort((a, b) => b - a).map((w) => `${vrati.filter((o) => o.sh === w).length} × ${sm(w)}`);
  redove.push(redBroi(O("vrati", "vrati", "materiali", spisak(vrati.map((o) => o.kam ?? o.mezhdu[0])), [`${vrati.length} врати: ${poShirina.join(" + ")}`]), izbor.vrata, vrati.length));

  // ───────── изпълнение ─────────
  sametniTrud(p, redove, { podSuh, vinil, pervazNet, boyaVsichko, tavani, plochki, podMokar, steniPl: bp.plochkiSteni, kuhnya: kp, mebeli: mp, akcentPl: akcentBezBoya ? akcentPl : 0, akcentTapet, vrati: vrati.length, sanitaria: sanitaria.length });

  // ───────── сборове ─────────
  const suma = (rs: SmetkaRed[]) => ({ ot: Math.round(rs.reduce((a, r) => a + r.ot, 0)), do: Math.round(rs.reduce((a, r) => a + r.do, 0)) });
  const grupi = GRUPI.map((g) => ({ ...g, ...suma(redove.filter((r) => r.grupa === g.id)) }));
  const broker = BROKER.map((b) => ({ ...b, ...suma(redove.filter((r) => r.broker === b.id)) }));
  return {
    variant: p.vhod.variant,
    klas: p.vhod.klas,
    redove,
    grupi,
    broker,
    materiali: suma(redove.filter((r) => r.grupa !== "izpalnenie")),
    izpalnenie: suma(redove.filter((r) => r.grupa === "izpalnenie")),
    obshto: suma(redove),
    plosht,
    ploshti: {
      steni: boyaVsichko,
      tavani,
      podove: plosht,
      plochki,
      ploskostiKuhnya: r2(kp.korpus + kp.frontDolen + kp.frontGoren),
    },
  };
}

function produktIma(id: string): boolean {
  try {
    produkt(id);
    return true;
  } catch {
    return false;
  }
}

type ZaTrud = {
  podSuh: number;
  vinil: boolean;
  pervazNet: number;
  boyaVsichko: number;
  tavani: number;
  plochki: number;
  podMokar: number;
  steniPl: number;
  kuhnya: ReturnType<typeof kuhnyaPlosti>;
  mebeli: ReturnType<typeof mebeliPlosti>;
  akcentPl: number;
  akcentTapet: boolean;
  vrati: number;
  sanitaria: number;
};

function sametniTrud(p: Proekt, redove: SmetkaRed[], t: ZaTrud): void {
  const O = (id: string, broker: BrokerRed, kade: string, linii: string[]): Osnova => ({ id: `trud-${id}`, grupa: "izpalnenie", broker, kade, linii });
  const pl = p.plosht;
  const vsichki = [`Всички стаи: ${kvm(pl)}`];
  redove.push(redTrud(O("demontazh", "izpalnenie", "Всички стаи", vsichki), "demontazh", pl));
  redove.push(redTrud(O("zamazka", "izpalnenie", "Всички стаи", vsichki), "zamazka", pl));
  const tPl = Math.ceil(pl / NORMI.elektroKvMNaTochka - 1e-9);
  const tSt = p.stai.length * NORMI.elektroNaStaia;
  const tochki = tPl + tSt + NORMI.elektroKuhnya;
  redove.push(
    redTrud(
      O("elektro", "izpalnenie", "Всички стаи", [
        `${kvm(pl)} ÷ ${kr(NORMI.elektroKvMNaTochka)} кв. м = ${tPl} точки`,
        `+ ${p.stai.length} стаи × ${NORMI.elektroNaStaia} = ${tSt}`,
        `+ кухня ${NORMI.elektroKuhnya} = ${tochki} точки`,
      ]),
      "elektro",
      tochki,
    ),
  );
  const vikBanya = ["тоалетна", "мивка", "душ", "бойлер"];
  const vikKuhnya = ["мивка", ...(p.mebeli.some((m) => m.podvid === "sadomiyalna") ? ["съдомиялна"] : [])];
  const vik = vikBanya.length + vikKuhnya.length + 1;
  redove.push(
    redTrud(
      O("vik", "izpalnenie", "Баня, кухня, пералня", [`Баня: ${vikBanya.join(", ")} = ${vikBanya.length}`, `Кухня: ${vikKuhnya.join(", ")} = ${vikKuhnya.length}`, `Пералня = 1 → ${vik} точки`]),
      "vik",
      vik,
    ),
  );
  const boyaTrud = t.boyaVsichko + t.tavani;
  redove.push(redTrud(O("boya", "izpalnenie", "Стени и тавани", [`Стени ${chislo(t.boyaVsichko)} + тавани ${chislo(t.tavani)} = ${kvm(boyaTrud)}`]), "shpaklovka", boyaTrud));
  redove.push(redTrud(O("pod", "izpalnenie", "Сухите стаи", [`Под: ${kvm(t.podSuh)}`]), t.vinil ? "podVinil" : "pod", t.podSuh));
  redove.push(redTrud(O("pervaz", "izpalnenie", "Сухите стаи", [`Перваз: ${chislo(t.pervazNet)} м`]), "pervaz", t.pervazNet));
  redove.push(redTrud(O("plochki", "banya", "Баня и мокро помещение", [`Стени ${chislo(t.steniPl)} + под ${chislo(t.podMokar)} = ${kvm(t.plochki)}`]), "plochki", t.plochki, "Полагане на плочки"));
  redove.push(redTrud(O("sanitaria", "banya", "Баня", [`Тоалетна, рамка, мивка, огледало, корито, параван, 2 смесителя = ${t.sanitaria} бр.`]), "sanitaria", t.sanitaria));
  redove.push(redTrud(O("vrati", "izpalnenie", "Всички врати", [`${t.vrati} врати`]), "vrati", t.vrati));
  const k = t.kuhnya;
  const kLm = Math.round((k.dalzhina + k.ostrov) * 100) / 100;
  redove.push(redTrud(O("kuhnya", "kuhnyaMebeli", "Кухня", [`По стената ${chislo(k.dalzhina)} л. м${k.ostrov ? ` + остров ${chislo(k.ostrov)} л. м = ${chislo(kLm)} л. м` : ""}`]), "kuhnya", kLm));
  redove.push(redTrud(O("mebeli", "kuhnyaMebeli", "Спалня, детска, коридор, дневна", [`${t.mebeli.spisak.join(", ")} = ${chislo(t.mebeli.lm)} л. м`]), "mebeli", t.mebeli.lm));
  if (t.akcentPl > 0) redove.push(redTrud(O(t.akcentTapet ? "tapet" : "lamperia", "izpalnenie", "Спалня", [`Стената зад леглото: ${kvm(t.akcentPl)}`]), t.akcentTapet ? "tapet" : "lamperia", t.akcentPl));
  redove.push(redTrud(O("pochistvane", "izpalnenie", "Всички стаи", vsichki), "pochistvane", pl));
}
