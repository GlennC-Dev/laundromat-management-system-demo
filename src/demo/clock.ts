/**
 * The demo is a snapshot: the shop is frozen at 8:50 pm on 19 Nov 2026 (Manila time), ten
 * minutes before closing, with two machines still running. Every `new Date()` and `Date.now()`
 * in the app returns that instant, so "today", countdowns and the floor board all agree with
 * the data. Import this module before anything else.
 */
export const FROZEN_AT = Date.parse("2026-11-19T12:50:00Z");

const RealDate = Date;

class FrozenDate extends RealDate {
  constructor(...args: unknown[]) {
    if (args.length === 0) super(FROZEN_AT);
    else super(...(args as [string | number | Date]));
  }
  static override now() {
    return FROZEN_AT;
  }
}

globalThis.Date = FrozenDate as unknown as DateConstructor;
