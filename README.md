# Laundromat Management System: demo

A read-only demo of the full Laundromat Management System, running without a database.

Everything you see is real app code reading from a snapshot of one demo shop (63 trading days, about
4,900 tickets, 14 machines) kept in `src/demo/data/`. Nothing is written anywhere: every action that
would save something opens as normal and then says it is a demo.

- **Frozen clock.** The app thinks it is 8:50 pm on 19 Nov 2026, ten minutes before closing, with
  three machines running. Countdowns, "today" and the floor board all agree with the data.
- **Owner or attendant.** The bar at the top switches between the two roles. Any email and password
  work on the sign-in page; an email containing "staff" signs in as the attendant.
- **Tooltips.** The small (i) icons explain what each part is for.
- **Sample data only.** Customers and phone numbers are made up; phone numbers are masked.

## How it works

`src/lib/supabase.ts` exports a file-backed stand-in for the Supabase client (`src/demo/client.ts`,
`src/demo/query.ts`). It supports the filters, ordering, ranges and counts the app uses, answers the
four read functions (`todays_tickets`, `todays_orders`, `stock_levels`, `trend_hours`) from the
snapshot, and refuses every insert, update and write function. `src/demo/clock.ts` freezes the date.

## Run it

```sh
bun install   # or: npm install
bun run dev
bun run build # static files in dist/
```

Deploy `dist/` to any static host. For a single-page app the host needs one rewrite rule sending every
path to `index.html` (see `render.yaml`).

The full app, with its Postgres schema, migrations and tests, lives in the main repository.
