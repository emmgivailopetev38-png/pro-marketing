/**
 * Само за тестовете: малка база в паметта, която говори като supabase-js, и RPC функциите от
 * миграцията 20261224180000, преразказани на JS. Истинският SQL се пробва отделно върху Postgres.
 */
type Red = Record<string, unknown>;
type Filtar = (r: Red) => boolean;

export function falshivaBaza() {
  const t: Record<string, Red[]> = { dogovori: [], dogovor_sabitia: [], dogovor_kodove: [], dogovor_odobrenia: [], contacts: [], offers: [], automation_events: [] };
  const failove = new Map<string, Buffer>();
  const padat = new Set<string>();
  let n = 0;

  function zayavka(ime: string) {
    const red = (t[ime] ??= []);
    const f: Filtar[] = [];
    let vid: "select" | "insert" | "update" | "delete" = "select";
    let polya: Red = {};
    let kray = Infinity;
    const izpalni = () => {
      if (padat.has(`${vid}:${ime}`)) return { data: null, error: { message: "базата не отговаря" } };
      if (vid === "insert") {
        n++;
        const sega = new Date().toISOString();
        const nov: Red =
          ime === "dogovori"
            ? { id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, nomer: n, status: "chernova", created_at: sega, updated_at: sega, tekst_gotov: null, ...polya }
            : { id: n, at: sega, ...polya };
        red.push(nov);
        return { data: [nov], error: null };
      }
      const hit = red.filter((r) => f.every((x) => x(r)));
      if (vid === "update") hit.forEach((r) => Object.assign(r, polya, ime === "dogovori" ? { updated_at: `${new Date().toISOString()}#${++n}` } : {}));
      if (vid === "delete") t[ime] = red.filter((r) => !hit.includes(r));
      return { data: hit.slice(0, kray).map((r) => ({ ...r })), error: null };
    };
    const q = {
      select: () => q,
      insert: (r: Red) => ((vid = "insert"), (polya = r), q),
      update: (r: Red) => ((vid = "update"), (polya = r), q),
      delete: () => ((vid = "delete"), q),
      eq: (k: string, v: unknown) => (f.push((r) => r[k] === v), q),
      gte: (k: string, v: string) => (f.push((r) => String(r[k] ?? "") >= v), q),
      lte: (k: string, v: string) => (f.push((r) => r[k] != null && String(r[k]) <= v), q),
      in: (k: string, v: unknown[]) => (f.push((r) => v.includes(r[k])), q),
      is: (k: string, v: unknown) => (f.push((r) => (r[k] ?? null) === v), q),
      not: (k: string) => (f.push((r) => (r[k] ?? null) !== null), q),
      or: (s: string) => (f.push((r) => s.split(",").some((x) => (r[x.split(".")[0]] ?? null) === null)), q),
      order: () => q,
      limit: (x: number) => ((kray = x), q),
      maybeSingle: async () => {
        const r = izpalni();
        return { data: r.data?.[0] ?? null, error: r.error };
      },
      single: async () => q.maybeSingle(),
      then: (ok: (v: unknown) => unknown, ne?: (e: unknown) => unknown) => Promise.resolve(izpalni()).then(ok, ne),
    };
    return q;
  }

  const sab = (p: Red, vid: string, danni: Red = {}) => {
    const s: Red = { id: ++n, at: new Date().toISOString(), dogovor_id: p.p_dogovor, vid, koi: "klient", ip: p.p_ip, user_agent: p.p_ua, danni };
    t.dogovor_sabitia.push(s);
    return s;
  };

  const dnes = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia" }).format(new Date());
  const odobren = (d: Red) => {
    const s = t.dogovor_odobrenia.find((o) => o.id === d.odobrenie_id);
    return !!s && t.dogovor_odobrenia.some((o) => !o.spryan_at && o.obrazec_vid === s.obrazec_vid && o.obrazec_sha256 === s.obrazec_sha256);
  };
  const greshni = (d: Red) => {
    const moi = t.dogovor_sabitia.filter((x) => x.dogovor_id === d.id);
    return moi.slice(moi.findLastIndex((x) => x.vid === "udalzhen") + 1).filter((x) => x.vid === "kod_greshen").length;
  };

  const rpc: Record<string, (p: Red) => unknown> = {
    dogovor_nov_kod(p) {
      const vh = p.p_saglasie as Red | undefined;
      if (!vh?.ime || !Array.isArray(vh.saglasia)) return "nevaliden";
      const d = t.dogovori.find((x) => x.id === p.p_dogovor);
      if (!d || !["izpraten", "otvoren"].includes(String(d.status)) || d.tekst_sha256 !== p.p_tekst_sha256 || !odobren(d)) return "nevaliden";
      if (greshni(d) >= 15) return "spryan";
      const moi = t.dogovor_kodove.filter((k) => k.dogovor_id === d.id);
      if (moi.some((k) => Number(k.kogato) > Date.now() - 60_000)) return "izchakai";
      if (moi.filter((k) => Number(k.kogato) > Date.now() - 3_600_000).length >= 5) return "limit";
      moi.forEach((k) => (k.otmenen = true));
      const s = sab(p, "saglasie_dadeno", { ...vh, tekst_sha256: d.tekst_sha256, imeil: d.klient_imeil });
      const kod_id = `kod-${++n}`;
      t.dogovor_kodove.push({ id: kod_id, dogovor_id: d.id, kod_hash: p.p_kod_hash, saglasie_id: s.id, kogato: Date.now(), opiti: 0 });
      sab(p, "kod_iskan", { kod_id });
      return "ok";
    },
    dogovor_podpishi(p) {
      const d = t.dogovori.find((x) => x.id === p.p_dogovor);
      if (!d) return "nevaliden";
      if (d.status === "podpisan") return "veche";
      if (d.tekst_sha256 !== p.p_tekst_sha256) return "drug_tekst";
      if (!odobren(d)) return "nevaliden";
      if (greshni(d) >= 15) return "spryan";
      const k = t.dogovor_kodove.filter((x) => x.dogovor_id === d.id && !x.otmenen && !x.izpolzvan).at(-1);
      if (!k || Number(k.kogato) < Date.now() - 600_000) return "nyama_kod";
      if (Number(k.opiti) >= 5) return "blokiran";
      const s = t.dogovor_sabitia.find((x) => x.id === k.saglasie_id && x.vid === "saglasie_dadeno");
      const sd = s?.danni as Red | undefined;
      if (!s || !sd || sd.tekst_sha256 !== d.tekst_sha256 || sd.ime !== p.p_ime || (sd.dlazhnost ?? "") !== (p.p_dlazhnost ?? "") || JSON.stringify(sd.saglasia) !== JSON.stringify(p.p_saglasia)) return "nyama_saglasie";
      if (k.kod_hash !== p.p_kod_hash) {
        k.opiti = Number(k.opiti) + 1;
        sab(p, "kod_greshen", { opit: k.opiti });
        if (greshni(d) >= 15) return "spryan_sega";
        return Number(k.opiti) >= 5 ? "blokiran" : "greshen";
      }
      k.izpolzvan = true;
      Object.assign(d, { status: "podpisan", podpisan_at: new Date().toISOString(), podpisal_ime: p.p_ime, podpisal_dlazhnost: p.p_dlazhnost || null, saglasia: p.p_saglasia, podpis_ip: p.p_ip, podpis_ua: p.p_ua });
      sab(p, "podpisan", { kod_id: k.id, kod_izpraten_at: new Date(Number(k.kogato)).toISOString(), saglasie_id: s.id, saglasie_at: s.at, saglasie_ip: s.ip, kachestvo: sd.kachestvo });
      return "ok";
    },
    dogovor_otkaz_potrebitel(p) {
      const d = t.dogovori.find((x) => x.id === p.p_dogovor);
      if (!d) return "nevaliden";
      if (d.status === "otkaz_potrebitel") return "veche";
      if (d.obrazec_vid !== "akademia_fl" || !["izpraten", "otvoren", "podpisan", "podpisan_harti"].includes(String(d.status))) return "nevaliden";
      const s = String(d.status);
      const chaka = s === "izpraten" || s === "otvoren";
      if (chaka && Date.parse(String(d.valid_until)) < Date.parse(dnes()) - 30 * 86_400_000) return "nevaliden";
      const kasno = !chaka && (!p.p_posleden_den || dnes() > String(p.p_posleden_den));
      if (kasno && !(s === "podpisan_harti" && !d.harti_potvardena_at)) return "kasno";
      if (kasno || p.p_savpada !== true || chaka) {
        if (t.dogovor_sabitia.filter((x) => x.dogovor_id === d.id && x.vid === "zayaven_otkaz").length < 20) sab(p, "zayaven_otkaz", { ime: p.p_ime, imeil: p.p_imeil, ime_savpada: p.p_savpada === true, status: s });
        if (d.otkaz_zayaven_at) return "veche";
        Object.assign(d, { otkaz_zayaven_at: new Date().toISOString(), otkaz_zayaven_ime: p.p_ime, otkaz_zayaven_imeil: p.p_imeil });
        return "zayaven";
      }
      Object.assign(d, { status: "otkaz_potrebitel", otkaz_potrebitel_at: new Date().toISOString(), otkaz_potrebitel_ime: p.p_ime });
      sab(p, "otkaz_potrebitel", { imeil: p.p_imeil, na_hartia: s !== "podpisan" });
      return "ok";
    },
    dogovor_otkaz_reshi(p) {
      const d = t.dogovori.find((x) => x.id === p.p_dogovor);
      if (!d) return "nevaliden";
      const prazno = { otkaz_zayaven_at: null, otkaz_zayaven_ime: null, otkaz_zayaven_imeil: null, otkaz_potvarden_at: null };
      if (p.p_priema) {
        if (!d.otkaz_zayaven_at || !["izpraten", "otvoren", "podpisan", "podpisan_harti"].includes(String(d.status))) return "nevaliden";
        sab(p, "otkaz_potrebitel", { imeil: d.otkaz_zayaven_imeil, zayaven_at: d.otkaz_zayaven_at, na_hartia: d.status !== "podpisan" }).koi = p.p_koi;
        Object.assign(d, { status: "otkaz_potrebitel", otkaz_potrebitel_at: d.otkaz_zayaven_at, otkaz_potrebitel_ime: d.otkaz_zayaven_ime, otkaz_potvarden_at: null });
        return "ok";
      }
      if (d.status === "otkaz_potrebitel") Object.assign(d, { status: d.podpisal_ime ? "podpisan" : d.harti_data ? "podpisan_harti" : d.otvoren_at ? "otvoren" : "izpraten", otkaz_potrebitel_at: null, otkaz_potrebitel_ime: null }, prazno);
      else if (d.otkaz_zayaven_at) Object.assign(d, prazno);
      else return "nevaliden";
      sab(p, "otkaz_varnat").koi = p.p_koi;
      return "ok";
    },
    dogovor_odobri(p) {
      t.dogovor_odobrenia.forEach((x) => (x.spryan_at ??= new Date().toISOString()));
      for (const o of p.p_obrazci as Red[])
        t.dogovor_odobrenia.push({ id: `od-${++n}`, partida: "partida-1", obrazec_vid: o.vid, obrazec_versia: o.versia, obrazec_sha256: o.sha256, hora: p.p_hora, odobren_at: new Date().toISOString(), spryan_at: null });
      return "partida-1";
    },
  };

  return {
    t,
    failove,
    /** „insert:dogovori“, „download“… — следващите такива заявки падат */
    padat,
    klient: {
      from: zayavka,
      rpc: async (ime: string, p: Red) => ({ data: rpc[ime]?.(p) ?? null, error: null }),
      storage: {
        from: () => ({
          download: async (k: string) => {
            const b = failove.get(k);
            return b ? { data: new Blob([new Uint8Array(b)]), error: null } : { data: null, error: { message: "няма" } };
          },
        }),
      },
    },
  };
}
