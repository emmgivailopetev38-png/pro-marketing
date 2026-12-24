// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { evro } from "@/lib/viz/format";
import { narediModel } from "./model";
import { PRIMERNO_SEGA, primerniDanni, SCENI } from "./primer.fixture";
import { staroTablo } from "./staro.fixture";

/** Доказателството, че нито едно старо число не се е променило: старият код срещу новия модел. */
describe.each(SCENI)("старите числа, сцена „%s“", (scena) => {
  beforeEach(() => void vi.useFakeTimers({ now: PRIMERNO_SEGA }));
  afterEach(() => void vi.useRealTimers());
  const dvete = () => {
    const v = primerniDanni(scena);
    return { v, s: staroTablo(v), n: narediModel(v) };
  };

  it("продажбите", () => {
    const { v, s, n } = dvete();
    const p = n.prodazhbi!;
    expect(Object.fromEntries(p.etapi.map((e) => [e.kluch, e.broi]))).toEqual(Object.fromEntries(s.pipelineSegments.map((e) => [e.stage, e.count])));
    expect(p.vsichki).toBe(v.kontakti.length);
    expect([p.aktivni, p.novi7, p.aktivniDelta]).toEqual([v.kontakti.filter((c) => c.stage !== "lost").length, s.createdLast7, s.activeDelta]);
    expect([p.kontaktuvani, p.specheleni, p.konversiaPct]).toEqual([s.reachedContacted, s.wonCount, s.conversionPct]);
    expect([p.vPregovoriEur, p.specheleniEur, p.dyalPregovori]).toEqual([s.pipelineEur, s.wonEur, s.pipelineShare]);
    expect([p.predstoyashti, p.sreshtiMesec, p.sreshtiDelta]).toEqual([s.upcomingBookings.length, s.completedThisMonth, s.bookingsDelta]);
    expect([p.imeili7, p.imeiliDelta, p.imeiliHod]).toEqual([s.emailsLast7, s.emailsDelta, s.emailsTrend]);
    expect([p.oferti, p.prezentacii]).toEqual([s.offerSentCount, s.presentationSentCount]);
    expect([p.aktivnost30, p.aktivnostHod]).toEqual([s.last30.length, s.activityTrend]);
    expect([p.noviKontakti30, p.noviHod, p.novi72]).toEqual([s.newContacts30.length, s.newContactsTrend, s.newLeads72h]);
    expect(p.funia.map((f) => f.broi)).toEqual(s.funnelSteps.map((f) => f.value));
    expect(p.naiBlizo.map((c) => c.id)).toEqual(s.topOpportunities.map((c) => c.id));
    expect(p.izvoriVsichki.map((z) => z.broi)).toEqual(s.sourceSlices.map((z) => z.value));
  });

  it("днес", () => {
    const { s, n } = dvete();
    const d = n.dnes!;
    expect([d.zaChuvane, d.zaChuvaneDni.length, d.prosrocheni]).toEqual([s.needToHearToday, s.needToHearToday, s.overdueFollowups.length]);
    expect(d.prosrocheniSpisak.map((c) => c.id)).toEqual(s.overdueFollowups.slice(0, 5).map((c) => c.id));
    expect(d.sreshtiSpisak.map((b) => b.id)).toEqual(s.todayTomorrowBookings.map((b) => b.id));
    expect(d.obazhdaniyaBroi).toBe(s.todayTomorrowFollowups.length);
    expect(d.angazhimenti).toBe(s.todayTomorrowBookings.length + s.todayTomorrowFollowups.length);
    expect(d.netarseniMeta).toBe(s.netarseniMeta);
    expect(n.rachnaProverka).toBe(s.manualReviewOpen);
  });

  it("парите", () => {
    const { v, s, n } = dvete();
    const p = n.pari!;
    expect([p.prihod, p.polucheni, p.razhodi, p.pechalba, p.marzhPct]).toEqual([s.revenueYtd, s.receivedYtd, s.expensesYtd, s.profitYtd, s.marginPct]);
    expect([p.neplateni, p.neplateniBroi]).toEqual([s.unpaidInvoicesTotal, s.awaitingPaymentCount]);
    expect([p.gpsPrihod, p.gpsFakturi, p.gpsChakat]).toEqual([s.gpsRevenueYtd, s.gpsInvoicesYtd.length, s.gpsOpenYtd]);
    expect(p.metaLiidove).toBe(s.metaLeadsYtd);
    const eur = s.metaSpendByCurrency.EUR;
    expect(p.metaRazhod).toBe(eur === undefined ? "—" : evro(eur, 2));
    const m = n.povtaryashto!;
    expect([m.gps, m.gpsBroi, m.abonamenti, m.abonamentiBroi, m.obshto]).toEqual([s.gpsMrr, s.gpsActive.length, s.subsMrr, s.subsActive.length, s.totalMrr]);
    if (!v.pari) return expect(n.zadalzheniya).toBeNull();
    const z = n.zadalzheniya!;
    expect(z.do7Suma).toBe(s.pariSoon);
    expect(z.do7Broi).toBe(v.pari.upcoming.filter((u) => u.daysLeft <= 7).length);
    expect(z.dalg).toBe(v.pari.totals.payableCompany + v.pari.totals.payablePersonal);
    expect([z.tegleni, z.tegleniMesec, z.tegleniOtKlienti]).toEqual([s.pariFocus?.cashWithdrawn ?? 0, s.pariFocus?.month ?? null, s.pariFocus?.clientIncome ?? 0]);
    expect(z.cherveni).toEqual(s.redSignals.map((x) => x.title));
  });

  it("доставката и гласовият агент", () => {
    const { v, s, n } = dvete();
    const d = n.dostavka!;
    expect([d.oferti, d.ofertiSuma, d.aktivni, d.aktivniSuma, d.zakasneli]).toEqual([s.openOffers.length, s.openOffersSum, s.activeProjects.length, s.activeProjectsSum, s.lateProjects]);
    expect(d.prieti).toBe(v.oferti.filter((o) => o.status === "accepted").length);
    expect(n.eli).toEqual({ nabirania: s.eliDials, razgovori: s.eliTalks, vdigat: s.eliPickupPct });
  });

  it("новите сборове стъпват на старите числа и няма NaN", () => {
    const { s, n } = dvete();
    expect(n.pari!.meseci.reduce((a, m) => a + m.polucheni, 0)).toBeCloseTo(s.receivedYtd, 6);
    expect(n.pari!.meseci.reduce((a, m) => a + m.razhodi, 0)).toBeCloseTo(s.expensesYtd, 6);
    expect(n.pari!.kofi.reduce((a, k) => a + k.stoinost, 0)).toBeCloseTo(s.unpaidInvoicesTotal, 6);
    expect(n.reka!.broi[0]).toBe(s.funnelSteps[0].value);
    expect(n.poDni!.dni.reduce((a, d) => a + d.obshto, 0) + n.poDni!.lichni).toBe(s.funnelSteps[0].value);
    expect(JSON.stringify(n, (_, x) => (typeof x === "number" && !Number.isFinite(x) ? "СЧУПЕНО" : x))).not.toContain("СЧУПЕНО");
  });
});
