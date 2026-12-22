export type Row = Record<string, unknown>;

export type DemoData = {
  tables: Record<string, Row[]>;
  trendBase: { d: string; dow: number; hr: number; jobs: number }[];
  stock: { item: string; doses: number }[];
};

let cached: Promise<DemoData> | null = null;

/** Loads the snapshot once. The ticket history is the large file, so it loads on first use. */
export function loadData(): Promise<DemoData> {
  cached ??= (async () => {
    const [tables, tickets, orders, stock] = await Promise.all([
      import("./data/tables.json"),
      import("./data/tickets.json"),
      import("./data/orders.json"),
      import("./data/stock.json"),
    ]);
    const { trend_base, ...rest } = tables.default as unknown as Record<string, Row[]>;
    return {
      tables: {
        ...rest,
        tickets: tickets.default as unknown as Row[],
        orders: orders.default as unknown as Row[],
      },
      trendBase: trend_base as unknown as DemoData["trendBase"],
      stock: stock.default as unknown as DemoData["stock"],
    };
  })();
  return cached;
}
