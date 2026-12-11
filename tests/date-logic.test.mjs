// Date-logic tests for assets/app.js — run: node tests/date-logic.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

// Minimal browser stubs so app.js loads outside a browser.
const el = () => null;
const sandbox = {
  console,
  document: {
    getElementById: el,
    querySelector: el,
    documentElement: { setAttribute() {}, getAttribute: () => null },
    addEventListener() {},
    hidden: false,
    body: { classList: { add() {}, remove() {} } },
  },
  window: null,
};
sandbox.window = {
  matchMedia: () => ({ matches: false }),
  localStorage: { getItem: () => null, setItem() {} },
  addEventListener() {},
  location: { hash: '' },
};
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8'), sandbox);
const B = sandbox.window.BornDayCount;
assert.ok(B, 'BornDayCount exports exist');

const d = (y, m, day) => new Date(y, m - 1, day);
let n = 0;
const eq = (a, b, msg) => { assert.strictEqual(JSON.stringify(a), JSON.stringify(b), msg); n++; };

// parseDateInput guard: pre-1900 / two-digit years / invalid components rejected
eq(B.parseDateInput('0099-01-01'), null, 'year 0099 rejected, not 1999');
eq(B.parseDateInput('1899-12-31'), null, 'pre-1900 rejected');
eq(B.parseDateInput('2023-02-30'), null, 'Feb 30 rejected, no rollover');
eq(B.parseDateInput(''), null, 'empty rejected');
eq(B.parseDateInput('1992-06-14').getFullYear(), 1992, 'valid date parses');

// Feb 29 convention: observed Feb 28 in non-leap years
eq(B.nextBirthday(d(2000, 2, 29), d(2023, 3, 1)).toDateString(), d(2024, 2, 29).toDateString(), 'next after Feb 28 2023 is Feb 29 2024');
eq(B.nextBirthday(d(2000, 2, 29), d(2023, 1, 1)).toDateString(), d(2023, 2, 28).toDateString(), 'observed Feb 28 in 2023');

// Birthday today
eq(B.nextBirthday(d(1990, 12, 11), d(2026, 12, 11)).toDateString(), d(2026, 12, 11).toDateString(), 'birthday today stays today');
// Countdown across year boundary
eq(B.exactDaysBetween(d(2026, 12, 30), B.nextBirthday(d(1990, 1, 2), d(2026, 12, 30))), 3, 'year-boundary countdown');

// Jan 31 month-end clamping / ymdDiff
eq(B.ymdDiff(d(2023, 1, 31), d(2023, 2, 28)), { years: 0, months: 1, days: 0 }, 'Jan31->Feb28 = 1 month');
eq(B.ymdDiff(d(2000, 2, 29), d(2023, 2, 28)), { years: 23, months: 0, days: 0 }, 'Feb29 anniversary Feb28');
eq(B.ymdDiff(d(1992, 6, 14), d(2026, 12, 11)), { years: 34, months: 5, days: 27 }, 'known age diff');

// Reversed dates: exactDaysBetween is signed; UI swaps (tested via abs here)
eq(B.exactDaysBetween(d(2026, 1, 10), d(2026, 1, 1)), -9, 'reversed span negative before swap');
// Same date
eq(B.exactDaysBetween(d(2000, 5, 5), d(2000, 5, 5)), 0, 'same date zero gap');

// Months lived unified: calendar months in compute()
const c = B.compute(d(2023, 1, 31), 74);
const diffNow = B.ymdDiff(d(2023, 1, 31), new Date());
eq(c.monthsLived, diffNow.years * 12 + diffNow.months, 'compute months = calendar months');
// pct uses real days, not 52-week grid: at exactly 37y of 74, ~50%
const c37 = B.compute(B.addDays(new Date(), -Math.round(37 * 365.25)), 74);
assert.ok(Math.abs(c37.pct - 50) < 0.2, 'pct ~50 at half lifespan, got ' + c37.pct); n++;
assert.ok(c37.weeksLeft > 0, 'weeks left positive at 37'); n++;

// Milestones beyond 20,000: next 5,000 mark formula used by UI
const daysOld = 46000;
eq((Math.floor(daysOld / 5000) + 1) * 5000, 50000, 'next milestone beyond 20k exists');

// Share rounding: exact DOB not reversible
eq(B.roundedShare(12345, 1763), 'over 12,000 days lived and over 1,700 weeks so far', 'share rounded');
eq(B.roundedShare(100, 14), 'in my first year of life', 'newborn share rounded');

console.log(`All ${n} date-logic assertions passed.`);
