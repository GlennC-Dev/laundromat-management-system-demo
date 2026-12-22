import { FROZEN_AT } from "./clock";
import { loadData, type Row } from "./data";

export const DEMO_MESSAGE = "Demo mode: this is a read-only snapshot, so nothing is saved.";

type Result = { data: unknown; error: { message: string } | null; count?: number | null };

const ISO_TIME = /^\d{4}-\d\d-\d\dT/;

/** Compares two column values; timestamps compare as instants so time zone offsets are honoured. */
function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (typeof a === "string" && typeof b === "string" && ISO_TIME.test(a) && ISO_TIME.test(b)) {
    return Date.parse(a) - Date.parse(b);
  }
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a) < String(b) ? -1 : 1;
}

type Filter = (row: Row) => boolean;

/** A read-only stand-in for the Supabase query builder: filters, ordering, ranges, counts. */
class Query implements PromiseLike<Result> {
  private filters: Filter[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private cols: string[] | null = null;
  private wantCount = false;
  private rangeFrom: number | null = null;
  private rangeTo: number | null = null;
  private max: number | null = null;
  private mode: "one" | "maybe" | null = null;
  private write = false;

  constructor(private table: string) {}

  select(columns = "*", opts?: { count?: string }) {
    this.cols = columns.trim() === "*" ? null : columns.split(",").map((c) => c.trim());
    this.wantCount = opts?.count === "exact";
    return this;
  }
  insert() {
    this.write = true;
    return this;
  }
  update() {
    this.write = true;
    return this;
  }
  upsert() {
    this.write = true;
    return this;
  }
  delete() {
    this.write = true;
    return this;
  }
  eq(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && compare(r[col], v) === 0);
    return this;
  }
  neq(col: string, v: unknown) {
    this.filters.push((r) => compare(r[col], v) !== 0);
    return this;
  }
  gt(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && compare(r[col], v) > 0);
    return this;
  }
  gte(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && compare(r[col], v) >= 0);
    return this;
  }
  lt(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && compare(r[col], v) < 0);
    return this;
  }
  lte(col: string, v: unknown) {
    this.filters.push((r) => r[col] != null && compare(r[col], v) <= 0);
    return this;
  }
  is(col: string, v: null | boolean) {
    this.filters.push((r) => (v === null ? r[col] == null : r[col] === v));
    return this;
  }
  in(col: string, values: unknown[]) {
    this.filters.push((r) => values.some((v) => compare(r[col], v) === 0));
    return this;
  }
  not(col: string, op: string, v: unknown) {
    if (op === "is") this.filters.push((r) => (v === null ? r[col] != null : r[col] !== v));
    else if (op === "eq") this.filters.push((r) => compare(r[col], v) !== 0);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending ?? true });
    return this;
  }
  range(from: number, to: number) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }
  limit(n: number) {
    this.max = n;
    return this;
  }
  maybeSingle() {
    this.mode = "maybe";
    return this;
  }
  /** Like the real client: an error unless exactly one row matches. */
  single() {
    this.mode = "one";
    return this;
  }

  private async run(): Promise<Result> {
    if (this.write) return { data: null, error: { message: DEMO_MESSAGE } };
    const { tables } = await loadData();
    const source = tables[this.table];
    if (!source) return { data: null, error: { message: `Unknown table ${this.table}` } };

    let rows = source.filter((r) => this.filters.every((f) => f(r)));
    for (const { col, asc } of [...this.orders].reverse()) {
      rows = [...rows].sort((a, b) => {
        const av = a[col];
        const bv = b[col];
        // Postgres: nulls sort last when ascending, first when descending.
        if (av == null || bv == null) {
          if (av == null && bv == null) return 0;
          return (av == null) === asc ? 1 : -1;
        }
        return asc ? compare(av, bv) : compare(bv, av);
      });
    }
    const count = this.wantCount ? rows.length : null;
    if (this.rangeFrom !== null && this.rangeTo !== null) {
      rows = rows.slice(this.rangeFrom, this.rangeTo + 1);
    }
    if (this.max !== null) rows = rows.slice(0, this.max);
    const cols = this.cols;
    const out = cols
      ? rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]])))
      : rows.map((r) => ({ ...r }));

    if (this.mode) {
      if (out.length > 1 || (this.mode === "one" && out.length === 0)) {
        return { data: null, error: { message: "Expected a single row" }, count };
      }
      return { data: out[0] ?? null, error: null, count };
    }
    return { data: out, error: null, count };
  }

  then<A = Result, B = never>(
    onfulfilled?: ((v: Result) => A | PromiseLike<A>) | null,
    onrejected?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return this.run().then(onfulfilled, onrejected);
  }
}

export function from(table: string) {
  return new Query(table);
}

/** Manila calendar date of an instant, as YYYY-MM-DD. */
function manilaDate(ms: number): string {
  return new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10);
}

const READS = new Set(["stock_levels", "todays_tickets", "todays_orders", "trend_hours"]);

export async function rpc(name: string, args: Record<string, unknown> = {}): Promise<Result> {
  if (!READS.has(name)) return { data: null, error: { message: DEMO_MESSAGE } };
  const data = await loadData();
  const today = manilaDate(FROZEN_AT);

  if (name === "stock_levels") return { data: data.stock, error: null };

  if (name === "todays_tickets") {
    const rows = data.tables["tickets"]!.filter(
      (t) =>
        manilaDate(Date.parse(t["started_at"] as string)) === today ||
        (t["completed_at"] != null &&
          manilaDate(Date.parse(t["completed_at"] as string)) === today),
    );
    rows.sort((a, b) => compare(b["started_at"], a["started_at"]));
    return { data: rows, error: null };
  }

  if (name === "todays_orders") {
    const rows = data.tables["orders"]!.filter(
      (o) =>
        o["status"] === "open" ||
        manilaDate(Date.parse(o["opened_at"] as string)) === today ||
        (o["closed_at"] != null && manilaDate(Date.parse(o["closed_at"] as string)) === today),
    );
    rows.sort((a, b) => compare(b["opened_at"], a["opened_at"]));
    return { data: rows, error: null };
  }

  // trend_hours: jobs per weekday and hour over a date range, from the pre-counted hourly rows.
  const lo = String(args["p_from"]);
  const hi = String(args["p_to"]);
  const sums = new Map<string, { dow: number; hour: number; jobs: number }>();
  for (const r of data.trendBase) {
    if (r.d < lo || r.d > hi) continue;
    const key = `${r.dow}-${r.hr}`;
    const cur = sums.get(key) ?? { dow: r.dow, hour: r.hr, jobs: 0 };
    cur.jobs += r.jobs;
    sums.set(key, cur);
  }
  return { data: [...sums.values()], error: null };
}
