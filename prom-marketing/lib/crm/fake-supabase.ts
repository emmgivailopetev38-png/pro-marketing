/**
 * Minimal in-memory stand-in for the supabase-js query builder — just enough
 * of the surface that lib/crm/repository.ts uses, so idempotency and matching
 * can be tested without a database. NOT a general Supabase mock.
 *
 * Supported chains:
 *   from(t).select(cols).eq(c,v)[.eq()...][.contains(c,obj)].maybeSingle()/.single()
 *   from(t).insert(row).select(cols).single()      (also bare: await insert(row))
 *   from(t).update(patch).eq(c,v)                  (awaited)
 *   from(t).delete().eq(c,v)                       (awaited)
 *   .gte(c,v) / .lte(c,v) / .lt(c,v) — сравнение като низове (ISO дати, uuid-и)
 *   .range(a,b)           — без страниране: връща всичко наведнъж
 *   .eq("metadata->>x", v) — поле в JSON колона (26.11.2026)
 *   insert([rows]) / upsert(rows, { onConflict: "a,b" }) — и масиви (26.11.2026)
 *   .order(c, { ascending }) и .limit(n) — както в Postgres: празното е най-голямо (24.12.2026)
 *   select(cols, { count: "exact", head: true }) — count е броят съвпаднали, без limit (24.12.2026)
 */

type Row = Record<string, unknown>;

/** „metadata->>date_iso“ → полето в JSON колоната; иначе обикновена колона. */
function colOf(r: Row, col: string): unknown {
  const i = col.indexOf("->>");
  if (i < 0) return r[col];
  const obj = r[col.slice(0, i)];
  if (!obj || typeof obj !== "object") return undefined;
  const v = (obj as Row)[col.slice(i + 3)];
  return v === undefined || v === null ? v : String(v);
}

/** Числата като числа, другото като низ (ISO дати, uuid-и). Липсващото е най-голямо, като в Postgres. */
function sravni(a: unknown, b: unknown): number {
  const pa = a === null || a === undefined;
  const pb = b === null || b === undefined;
  if (pa || pb) return Number(pa) - Number(pb);
  if (typeof a === "number" && typeof b === "number") return a - b;
  const [x, y] = [String(a), String(b)];
  return x < y ? -1 : x > y ? 1 : 0;
}

interface Otgovor {
  data: unknown;
  error: unknown;
  count?: number | null;
}

let idCounter = 0;
function genId(): string {
  idCounter += 1;
  return `id_${idCounter}`;
}

class Query implements PromiseLike<Otgovor> {
  private filters: Array<(r: Row) => boolean> = [];
  private mode: "select" | "update" | "insert" | "delete" | "none" = "none";
  private patch?: Row;
  private inserted?: Row;
  private returning = false;
  private broi = false;
  private samoBroi = false;
  private podredba: Array<{ col: string; posoka: 1 | -1 }> = [];
  private nai?: number;

  constructor(
    private store: Record<string, Row[]>,
    private table: string
  ) {}

  private rows(): Row[] {
    if (!this.store[this.table]) this.store[this.table] = [];
    return this.store[this.table];
  }

  private matched(): Row[] {
    return this.rows().filter((r) => this.filters.every((f) => f(r)));
  }

  /** Съвпадналите, подредени и отрязани както е поискано. */
  private izbrani(): Row[] {
    const redove = this.matched();
    if (this.podredba.length) {
      redove.sort((a, b) => {
        for (const { col, posoka } of this.podredba) {
          const r = sravni(colOf(a, col), colOf(b, col));
          if (r !== 0) return r * posoka;
        }
        return 0;
      });
    }
    return this.nai === undefined ? redove : redove.slice(0, this.nai);
  }

  select(_cols?: string, opts?: { count?: string; head?: boolean }): this {
    this.broi = Boolean(opts?.count);
    this.samoBroi = Boolean(opts?.head);
    if (this.mode === "none") this.mode = "select";
    else if (this.mode === "update") this.returning = true;
    return this;
  }

  eq(col: string, val: unknown): this {
    this.filters.push((r) => colOf(r, col) === val);
    return this;
  }

  in(col: string, vals: unknown[]): this {
    this.filters.push((r) => vals.includes(colOf(r, col)));
    return this;
  }

  is(col: string, val: unknown): this {
    this.filters.push((r) =>
      val === null ? r[col] === null || r[col] === undefined : r[col] === val
    );
    return this;
  }

  contains(col: string, obj: Row): this {
    this.filters.push((r) => {
      const v = r[col];
      if (!v || typeof v !== "object") return false;
      return Object.entries(obj).every(([k, val]) => (v as Row)[k] === val);
    });
    return this;
  }

  gte(col: string, val: string): this {
    this.filters.push((r) => String(r[col] ?? "") >= val);
    return this;
  }

  lte(col: string, val: string): this {
    this.filters.push((r) => String(r[col] ?? "") <= val);
    return this;
  }

  lt(col: string, val: string): this {
    this.filters.push((r) => String(r[col] ?? "") < val);
    return this;
  }

  gt(col: string, val: string): this {
    this.filters.push((r) => String(r[col] ?? "") > val);
    return this;
  }

  neq(col: string, val: unknown): this {
    this.filters.push((r) => colOf(r, col) !== val);
    return this;
  }

  /** ilike (15.12.2026): без значение главни/малки, % = всичко, _ = един знак, \\x = буквално x. */
  ilike(col: string, pattern: string): this {
    let src = "";
    for (let i = 0; i < pattern.length; i++) {
      const ch = pattern[i];
      if (ch === "\\" && i + 1 < pattern.length) src += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      else if (ch === "%") src += ".*";
      else if (ch === "_") src += ".";
      else src += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    const re = new RegExp(`^${src}$`, "is");
    this.filters.push((r) => re.test(String(colOf(r, col) ?? "")));
    return this;
  }

  /** not(col, "in", "(a,b)") и not(col, "is", null). */
  not(col: string, op: string, val: unknown): this {
    if (op === "in") {
      const list = String(val).replace(/^\(|\)$/g, "").split(",").map((s) => s.trim());
      this.filters.push((r) => !list.includes(String(colOf(r, col))));
    } else if (op === "is") {
      this.filters.push((r) => !(val === null ? r[col] === null || r[col] === undefined : r[col] === val));
    }
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }): this {
    this.podredba.push({ col, posoka: opts?.ascending === false ? -1 : 1 });
    return this;
  }
  range(): this {
    return this;
  }
  limit(n: number): this {
    this.nai = n;
    return this;
  }

  insert(row: Row | Row[]): this {
    const list = Array.isArray(row) ? row : [row];
    for (const one of list) {
      const r: Row = { id: one.id ?? genId(), ...one };
      this.rows().push(r);
      this.inserted = r;
    }
    this.mode = "insert";
    return this;
  }

  upsert(row: Row | Row[], opts?: { onConflict?: string }): this {
    const keys = (opts?.onConflict ?? "id").split(",").map((k) => k.trim());
    for (const one of Array.isArray(row) ? row : [row]) {
      const hit = this.rows().find((r) => keys.every((k) => r[k] === one[k]));
      if (hit) Object.assign(hit, one);
      else this.rows().push({ id: one.id ?? genId(), ...one });
    }
    this.mode = "insert";
    return this;
  }

  update(patch: Row): this {
    this.mode = "update";
    this.patch = patch;
    return this;
  }

  delete(): this {
    this.mode = "delete";
    return this;
  }

  async maybeSingle(): Promise<{ data: Row | null; error: null }> {
    if (this.mode === "insert") return { data: this.inserted ?? null, error: null };
    return { data: this.izbrani()[0] ?? null, error: null };
  }

  async single(): Promise<{ data: Row | null; error: { code: string; message: string } | null }> {
    if (this.mode === "insert") return { data: this.inserted ?? null, error: null };
    const m = this.izbrani()[0] ?? null;
    return { data: m, error: m ? null : { code: "PGRST116", message: "no rows" } };
  }

  then<TResult1 = Otgovor, TResult2 = never>(
    onfulfilled?: ((value: Otgovor) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    let result: Otgovor;
    if (this.mode === "update") {
      const hit = this.matched();
      for (const r of hit) Object.assign(r, this.patch);
      result = { data: this.returning ? hit.map((r) => ({ id: r.id })) : null, error: null };
    } else if (this.mode === "delete") {
      const keep = this.rows().filter((r) => !this.filters.every((f) => f(r)));
      this.store[this.table] = keep;
      result = { data: null, error: null };
    } else if (this.mode === "insert") {
      result = { data: this.inserted, error: null };
    } else {
      result = {
        data: this.samoBroi ? null : this.izbrani(),
        error: null,
        ...(this.broi ? { count: this.matched().length } : {}),
      };
    }
    return Promise.resolve(result).then(onfulfilled, onrejected);
  }
}

export interface FakeSupabase {
  store: Record<string, Row[]>;
  from(table: string): Query;
}

export function createFakeSupabase(seed?: Record<string, Row[]>): FakeSupabase {
  const store: Record<string, Row[]> = {};
  if (seed) {
    for (const [k, v] of Object.entries(seed)) store[k] = v.map((x) => ({ ...x }));
  }
  return {
    store,
    from(table: string) {
      return new Query(store, table);
    },
  };
}

/** Reset the shared id counter so test ids are deterministic per file. */
export function resetFakeIds(): void {
  idCounter = 0;
}
