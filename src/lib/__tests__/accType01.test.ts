/**
 * ACCTYPE-01 (2026-12-08) — A LIVE STOP'S HOURS, ITS PLACES AND ITS COSTS BY ACCOUNT AND TYPE; A MEAL OR AN ACTIVITY BOOKED FOR ITS OWN DAY ALONE
 * IS A PLACE ON THAT DAY.
 *
 *   THE ORDER       LIVE_STOP_ACCOUNT_ORDER — the five (LIVE_STOP_ACCOUNTS' until SHOWALL-01, 2026-12-09; any other account after them), each once, in the order the hours, the places and the ledger draw
 *                   them; an account's place in it is its slot.
 *   THE HOURS       from the day rows: a TYPE's minutes a day are its rows' minutes ÷ the days that hold hours, half up, once.
 *   THE TITLE       an average day's hours to the nearest whole hour, half up; under 30 minutes, the minutes; the parts' count with none — MYTIME-01 (2026-12-08): "How I spend my time." whenever a day holds hours; the count with none.
 *   THE PICKS       from the day rows that hold a vendor: each vendor once, on its first day. BLOG-01 (2026-12-20): the places I've been took the picks' place —
 *                   from the rows that went, which none of these did (blog01.test.ts holds the places).
 *   THE LEDGER      from every row: each account by its slot, each TYPE with its budget and its actual.
 *   THE ONE-DAY RULE  a meal or an activity booked for its own day alone is a day row; any other booking stays a cost row.
 *   THE WORDS, THE PAGE, THE KEY and GONE.
 *
 * Made-up everything, through ./liveStopFixture.ts — the sheet the Time sheet's own answer function builds over a stand-in client: Port Lark,
 * its made-up kinds, vendors, days and amounts. Sources read through code() and comments() alone; files found with readdirSync and statSync.
 * No database, no request, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code, comments } from '../sourceText';
import { FLIGHT, FROM, STAY, TYPED, liveOf, onlyStop, type Plan } from './liveStopFixture';
import { LIVE_STOP_ACCOUNT_ORDER, liveDayItemsOf, type LiveStopsAnswer } from '../liveStops'; // SHOWALL-01 (2026-12-09): LIVE_STOP_ACCOUNTS left — the list went from the reader
import {
  LIVE_NO_AMOUNT_MARK, liveHoursBarWords, liveHoursKeyWords, liveHoursWords, liveLedgerWords, liveSectionWords, // MYTIME-01 (2026-12-08): LIVE_ROUTINE_TITLE_TAIL and liveDayMinutes went
  liveShareWords, liveSpentOfWords, liveStopsAround,
} from '../liveStopWords';
import { LIVE_COST_HEADS, LIVE_WHOLE_STOP_LABEL } from '../wasHereWords';
import LiveStopView, { LIVE_STOP_ACCOUNT_INKS, LIVE_STOP_PART_INKS } from '@/components/trip/LiveStopView';

Object.assign(globalThis, { React });

const LOAD = 'src/lib/liveStopsLoad.ts';
const SELF = 'src/lib/__tests__/accType01.test.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** Every .ts and .tsx file under a directory, tests aside. */
const sourceFiles = (dir: string): string[] => readdirSync(join(process.cwd(), dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(process.cwd(), path)).isDirectory() ? (name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(path)) : /\.tsx?$/.test(name) ? [path] : [];
});
const pageOf = (answer: LiveStopsAnswer): string => renderToStaticMarkup(React.createElement(LiveStopView, { stop: answer.stops[0], readAt: answer.readAt, around: liveStopsAround(TYPED, answer.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] })); // PASTLIVE-01 (2026-12-08): the view's required `own` — a typed stop's own parts; none here // REELS-01 (2026-12-22): `reels: []` — the stop's reel series, none; a required prop of the view
const sectionOf = (page: string, id: string): string => {
  const at = page.indexOf(`<section id="${id}"`);
  assert.ok(at > -1, `the section ${id}`);
  return page.slice(at, page.indexOf('</section>', at) + '</section>'.length);
};
const ink = (name: string): string => `ts-post-ink--${name}`;

// ── THE MADE-UP STOPS ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The stay, six nights: its days 2027-03-04 to 2027-03-09. */
const SIX_NIGHTS: Plan = { ...STAY, covers: [FROM, '2027-03-10'] };
const MEALS = '9500';
const OUTINGS = '9960';
const at = (id: string, kind: string, account: string, day: string, start: string | null, minutes: number | null, more: Partial<Plan> = {}): Plan => ({ id, kind, account, day, start, minutes, dollars: 10, ...more });

/**
 * THE HOURS: four days hold hours (the 4th, 5th, 7th and 8th); the 6th holds a day row with one clock alone, the 9th none. The meals: Breakfast
 * every day that holds hours (60, 45, 30, 45), Tea a minute, Lunch 90, Market one clock, Supper 92, a Picnic 40. The outings: Kayak 120 twice
 * and once with one clock, Stargazing from 21:58 to 23:59, a Picnic 40 — the meals' Picnic and the outings' are one TYPE under two accounts.
 */
const HOURS_PLANS: readonly Plan[] = [
  SIX_NIGHTS,
  at('breakfast-4', 'Breakfast', MEALS, '2027-03-04', '08:00', 60),
  at('tea-4', 'Tea', MEALS, '2027-03-04', '15:00', 1),
  at('kayak-4', 'Kayak', OUTINGS, '2027-03-04', '10:00', 120),
  at('picnic-out-4', 'Picnic', OUTINGS, '2027-03-04', '13:00', 40),
  at('breakfast-5', 'Breakfast', MEALS, '2027-03-05', '08:00', 45),
  at('lunch-5', 'Lunch', MEALS, '2027-03-05', '12:00', 90),
  at('stars-5', 'Stargazing', OUTINGS, '2027-03-05', '21:58', 121),
  at('market-6', 'Market', MEALS, '2027-03-06', '11:00', null),
  at('breakfast-7', 'Breakfast', MEALS, '2027-03-07', '08:00', 30),
  at('supper-7', 'Supper', MEALS, '2027-03-07', '19:00', 92),
  at('kayak-7', 'Kayak', OUTINGS, '2027-03-07', '10:00', 120),
  at('breakfast-8', 'Breakfast', MEALS, '2027-03-08', '08:00', 45),
  at('picnic-meal-8', 'Picnic', MEALS, '2027-03-08', '13:00', 40),
  at('kayak-8', 'Kayak', OUTINGS, '2027-03-08', '16:00', null),
];
const HOURS = liveOf(HOURS_PLANS);
/** What the hours are, by hand: the days that hold hours, four; each type's minutes over them, half up. MYTIME-01 (2026-12-08): and each its percent of the 202, half up — 4500 ÷ 202 is 22.3, 22; 2300 ÷ 202, 11; 1000 ÷ 202 is 4.95, 5; 6000 ÷ 202 is 29.7, 30; 3100 ÷ 202, 15. */
const HOURS_WANT = [
  { category: 'Trip Meals', types: [{ kind: 'Breakfast', minutes: 45, percent: 22 }, { kind: 'Lunch', minutes: 23, percent: 11 }, { kind: 'Supper', minutes: 23, percent: 11 }, { kind: 'Picnic', minutes: 10, percent: 5 }] },
  { category: 'Trip Outings', types: [{ kind: 'Kayak', minutes: 60, percent: 30 }, { kind: 'Stargazing', minutes: 31, percent: 15 }, { kind: 'Picnic', minutes: 10, percent: 5 }] },
];

/** NEVER MORE THAN A DAY HOLDS: one TYPE, three hours a day, at a different clock each of nine days. */
const SWIMS: readonly Plan[] = [STAY, ...['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'].map((start, i): Plan => at(`swim-${i}`, 'Harbor Swim', OUTINGS, `2027-03-${String(4 + i).padStart(2, '0')}`, start, 180))];

/** THE PICKS: Noodles at one place on three days; Coffee at two places on two; Snack at one place on two; a Picnic and the outings' Walk with no place; a pass booked for three days, with a vendor. */
const PICKS_PLANS: readonly Plan[] = [
  SIX_NIGHTS,
  at('coffee-4', 'Coffee', MEALS, '2027-03-04', '07:00', 30, { vendor: { name: 'Bean Barge' } }),
  at('noodles-4', 'Noodles', MEALS, '2027-03-04', '12:00', 60, { vendor: { name: 'Kelp Kitchen' } }),
  at('snack-4', 'Snack', MEALS, '2027-03-04', '16:00', 15, { vendor: { name: 'Shell Shack' } }),
  at('coffee-5', 'Coffee', MEALS, '2027-03-05', '07:00', 30, { vendor: { name: 'Dune Cafe' } }),
  at('pass-5', 'Reef Pass', OUTINGS, '2027-03-05', '08:00', 60, { dollars: 60, covers: ['2027-03-05', '2027-03-08'], vendor: { name: 'Reef Office' } }),
  at('noodles-5', 'Noodles', MEALS, '2027-03-05', '12:00', 60, { vendor: { name: 'Kelp Kitchen' } }),
  at('snack-5', 'Snack', MEALS, '2027-03-05', '16:00', 15, { vendor: { name: 'Shell Shack' } }),
  at('walk-6', 'Walk', OUTINGS, '2027-03-06', '09:00', 60),
  at('noodles-6', 'Noodles', MEALS, '2027-03-06', '12:00', 60, { vendor: { name: 'Kelp Kitchen' } }),
  at('picnic-6', 'Picnic', MEALS, '2027-03-06', '13:00', 40),
];
const PICKS = liveOf(PICKS_PLANS);

/** THE LEDGER, read on the 6th: the flight in and the stay paid; a ride planned; dinners that went with an amount, were skipped with one, and are still to come; water paid $0.00; a snack with no budget, paid; lunch planned; a kayak that went with no amount; a pass booked for three days. */
const READ_ON = '2027-03-06';
const LEDGER_PLANS: readonly Plan[] = [
  { ...FLIGHT, record: { outcome: 'done', cents: 43150 } },
  { ...SIX_NIGHTS, record: { outcome: 'done', cents: 21000 } },
  at('taxi-5', 'Harbor Taxi', '9600', '2027-03-05', '09:00', 20, { dollars: 15 }),
  at('water-4', 'Water', MEALS, '2027-03-04', '10:00', 5, { dollars: 2, record: { outcome: 'done', cents: 0 } }),
  at('lunch-4', 'Lunch', MEALS, '2027-03-04', '12:00', 60, { dollars: 12 }),
  at('snack-4', 'Snack', MEALS, '2027-03-04', '16:00', 15, { dollars: null, record: { outcome: 'done', cents: 300 } }),
  at('dinner-4', 'Dinner', MEALS, '2027-03-04', '19:00', 90, { dollars: 20, record: { outcome: 'done', cents: 2500 } }),
  at('dinner-5', 'Dinner', MEALS, '2027-03-05', '19:00', 90, { dollars: 20, record: { outcome: 'skipped', cents: 900 } }),
  at('dinner-7', 'Dinner', MEALS, '2027-03-07', '19:00', 90, { dollars: 20 }),
  at('kayak-5', 'Kayak', OUTINGS, '2027-03-05', '10:00', 120, { dollars: 45, record: { outcome: 'done' } }),
  at('pass-5', 'Reef Pass', OUTINGS, '2027-03-05', '08:00', 60, { dollars: 60, covers: ['2027-03-05', '2027-03-08'] }),
];
const LEDGER = liveOf(LEDGER_PLANS, READ_ON);

/**
 * THE ONE-DAY RULE: a meal and an activity each booked for its own day alone (COVERS FROM its day, COVERS TO the next); an activity booked for two
 * days from its own; a meal booked for one day that is not its own; a ride booked for its own day alone; and a repeating plan's three days.
 */
const ONE_DAY_PLANS: readonly Plan[] = [
  SIX_NIGHTS,
  at('chef-6', 'Chef Table', MEALS, '2027-03-06', '19:00', 120, { dollars: 80, covers: ['2027-03-06', '2027-03-07'], vendor: { name: 'Galley Nine' } }),
  at('glass-7', 'Glass Boat', OUTINGS, '2027-03-07', '10:00', 60, { dollars: 50, covers: ['2027-03-07', '2027-03-08'], vendor: { name: 'Clearwater' } }),
  at('cliff-5', 'Cliff Tour', OUTINGS, '2027-03-05', '09:00', 180, { dollars: 90, covers: ['2027-03-05', '2027-03-07'], vendor: { name: 'Cliff Hikes' } }),
  at('class-8', 'Cook Class', MEALS, '2027-03-08', '17:00', 120, { dollars: 40, covers: ['2027-03-09', '2027-03-10'] }),
  at('taxi-6', 'Harbor Taxi', '9600', '2027-03-06', '18:00', 20, { dollars: 15, covers: ['2027-03-06', '2027-03-07'] }),
  at('tea', 'Tea', MEALS, '2027-03-04', '16:00', 30, { dollars: 4, endDay: '2027-03-06', rule: 'FREQ=DAILY;BYHOUR=16;BYMINUTE=0' }),
];
const ONE_DAY = liveOf(ONE_DAY_PLANS);

// ── THE ORDER ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('ORDER LIVE_STOP_ACCOUNT_ORDER holds the five, each once, and nothing else — the flight, the stay, ground transport, meals, activities; an account’s ink in "Budget by category" one a slot (SHOWALL-01, 2026-12-09: the five as typed — LIVE_STOP_ACCOUNTS’ five until then; any other account a stop holds stands after them, showAll01.test.ts A3)', () => {
  assert.deepEqual([...LIVE_STOP_ACCOUNT_ORDER], ['9100', '9200', '9600', '9500', '9960']);
  assert.deepEqual([...LIVE_STOP_ACCOUNT_ORDER].sort(), ['9100', '9200', '9500', '9600', '9960'], 'the five, and nothing else'); // SHOWALL-01 (2026-12-09): the five as typed — [...LIVE_STOP_ACCOUNTS].sort() until then
  assert.equal(new Set(LIVE_STOP_ACCOUNT_ORDER).size, LIVE_STOP_ACCOUNT_ORDER.length, 'each once');
  assert.equal(LIVE_STOP_ACCOUNT_INKS.length, LIVE_STOP_ACCOUNT_ORDER.length, 'an ink a slot');
  assert.deepEqual([...LIVE_STOP_ACCOUNT_INKS], ['flight', 'stay', 'entertainment', 'meals', 'sleep']);
});

// ── THE HOURS ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('HOURS each TYPE’s minutes a day are its rows’ minutes ÷ the days that hold hours (four), half up — a day with no hours left out of the division; a type that rounds to 0 left out; an end of 23:59 counted to midnight; a row with one clock adding nothing; the accounts in their order; types most minutes first, a tie first seen; one TYPE under two accounts kept as two', async () => {
  const stop = onlyStop(await HOURS);
  assert.deepEqual(stop.days.map((day) => day.date), ['2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07', '2027-03-08', '2027-03-09'], 'six days; the 6th holds one clock alone, the 9th nothing');
  assert.deepEqual(stop.hours, HOURS_WANT);
  // by hand: Breakfast 180 ÷ 4 = 45; Lunch 90 ÷ 4 = 22.5, half up 23; Supper 92 ÷ 4 = 23, a tie with Lunch — Lunch seen first; the meals' Picnic 40 ÷ 4 = 10;
  // Tea 1 ÷ 4 = 0.25 → 0, left out; Market one clock, 0, left out. Kayak (120 + 120 + one clock's 0) ÷ 4 = 60; Stargazing 21:58 to midnight, 122 ÷ 4 = 30.5 → 31
  // (to 23:59, 121, it would be 30.25 → 30); the outings' Picnic 40 ÷ 4 = 10 — its own, not the meals' summed in
  const kinds = stop.hours.flatMap((account) => account.types.map((type) => type.kind));
  assert.ok(!kinds.includes('Tea') && !kinds.includes('Market'), 'a type at 0 is left out');
  assert.equal(count(kinds.join(','), 'Picnic'), 2, 'one TYPE under two accounts, kept as two');
  assert.deepEqual(onlyStop(await liveOf([STAY, at('market-5', 'Market', MEALS, '2027-03-05', null, null), at('walk-6', 'Walk', OUTINGS, '2027-03-06', '09:00', null)])).hours, [], 'no day that holds hours: none');
});

test('HOURS-ONE-DAY NEVER MORE THAN A DAY HOLDS: nine days of one TYPE at a different clock each day — the old title, its parts’ minutes summed, says 27 hours; the new one the average day’s, 3 hours (MYTIME-01, 2026-12-08: the hours a day are still the average day’s, 3 hours, the whole of the stay’s time; the title says no hours)', async () => {
  const stop = onlyStop(await liveOf(SWIMS));
  assert.equal(stop.parts.length, 9, 'nine parts: one kind, nine clocks');
  const partsSummed = stop.parts.reduce((sum, part) => sum + part.minutes, 0);
  assert.equal(partsSummed, 1620);
  assert.equal(liveHoursWords(partsSummed), '27 hours', 'the old title’s hours: more than any of its days holds — MYTIME-01 (2026-12-08): its tail went with the hours title');
  assert.deepEqual(stop.hours, [{ category: 'Trip Outings', types: [{ kind: 'Harbor Swim', minutes: 180, percent: 100 }] }]);
  assert.equal(liveSectionWords('routine', stop).title, 'How I spend my time.', 'MYTIME-01 (2026-12-08): the title says no hours — the average day’s 3 hours are the whole of the stay’s, 100%');
  assert.ok(stop.days.every((day) => day.rows.reduce((sum, row) => sum + (row.start !== null && row.end !== null ? 180 : 0), 0) <= 180), 'no day holds more than three hours');
});

// ── THE TITLE ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('TITLE an average day’s hours to the nearest whole hour, half up — 7h 30m is "8 hours", 30 minutes "1 hour"; under 30 minutes the minutes, "29 minutes"; the parts’ count when no day holds hours (MYTIME-01, 2026-12-08: whatever the minutes, "How I spend my time."; the count when no day holds hours)', async () => {
  const stop = onlyStop(await HOURS);
  const titled = (minutes: number): string => liveSectionWords('routine', { parts: stop.parts, hours: [{ category: 'Trip Meals', types: [{ kind: 'Swim', minutes, percent: 100 }] }], state: 'next' }).title;
  assert.deepEqual([450, 30, 29, 89, 90, 1].map(titled), Array.from({ length: 6 }, () => 'How I spend my time.'), 'MYTIME-01 (2026-12-08): no hour count in the title, whatever the minutes');
  assert.equal(liveSectionWords('routine', stop).title, 'How I spend my time.', 'the made-up stop: 202 minutes a day — MYTIME-01 (2026-12-08): the title says none of them');
  const none = onlyStop(await liveOf([STAY, at('market-5', 'Market', MEALS, '2027-03-05', null, null), at('walk-6', 'Walk', OUTINGS, '2027-03-06', null, null)]));
  assert.deepEqual([none.hours, none.parts.length], [[], 2]);
  assert.equal(liveSectionWords('routine', none).title, 'Two things a day.', 'no day holds hours: the count of the parts, as it was');
});

// ── THE PICKS ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('PICKS each account, each TYPE, each vendor once with the day of its first row; types by how many of their rows hold a vendor, most first, a tie first seen; a type or an account with none left out; a cost row’s vendor never a pick (BLOG-01, 2026-12-20: the picks went — the places I’ve been are the rows that went, and none of these did: no place; blog01.test.ts holds the places) (BLOG-02, 2026-12-20: every place on the plan is a place, been or not — the stay’s and each day row’s vendor, once in its TYPE, in date order, each with its plan; the pass, a cost row, never; blog02.test.ts holds the places)', async () => {
  const stop = onlyStop(await PICKS);
  const ahead = (vendor: string, first: string, last: string, planCents: number, nights: number | null = null) => ({ vendor, visits: 0, nights, first, last, stars: null, money: null, planCents }); // BLOG-02 (2026-12-20): a place on the plan none of whose rows went — its plan, no money
  assert.deepEqual(stop.places, [
    { category: 'Trip Lodging', kind: 'Harbor Hostel', places: [ahead('Harbor Hostel', '2027-03-04', '2027-03-04', 36000, 6)], money: null },
    { category: 'Trip Meals', kind: 'Coffee', places: [ahead('Bean Barge', '2027-03-04', '2027-03-04', 1000), ahead('Dune Cafe', '2027-03-05', '2027-03-05', 1000)], money: null },
    { category: 'Trip Meals', kind: 'Noodles', places: [ahead('Kelp Kitchen', '2027-03-04', '2027-03-06', 3000)], money: null },
    { category: 'Trip Meals', kind: 'Snack', places: [ahead('Shell Shack', '2027-03-04', '2027-03-05', 2000)], money: null },
  ], 'BLOG-02 (2026-12-20): every place on the plan, none gone — [] until then: a place I’d been was a row that went, and none of these did (BLOG-01, 2026-12-20: until then the picks: Trip Meals, Noodles (Kelp Kitchen, the 4th), Coffee (Bean Barge, the 4th; Dune Cafe, the 5th), Snack (Shell Shack, the 4th))');
  // BLOG-01 (2026-12-20): 'the pass and the stay are cost rows: never a pick', over the picks' vendors, stood here — blog01.test.ts P1 holds that no cost row but the stay is a place
  assert.ok(stop.costs.some((cost) => cost.row.vendor === 'Reef Office'), 'the pass is a cost row, with its vendor');
});

// ── THE LEDGER ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('LEDGER from every row, day and cost: each account in its slot with its budget and what it spent; each TYPE with its budget and its actual, the largest budget first, one with none last; actual none when no row of it went with an amount; a skipped row and a planned row add nothing; the accounts summed are the stop’s', async () => {
  const stop = onlyStop(await LEDGER);
  assert.deepEqual(stop.ledger, [
    { category: 'Trip Flights', slot: 0, budgetCents: 42000, spentCents: 43150, types: [{ kind: 'Flight', budgetCents: 42000, actualCents: 43150 }] },
    { category: 'Trip Lodging', slot: 1, budgetCents: 36000, spentCents: 21000, types: [{ kind: 'Harbor Hostel', budgetCents: 36000, actualCents: 21000 }] },
    { category: 'Trip Rides', slot: 2, budgetCents: 1500, spentCents: null, types: [{ kind: 'Harbor Taxi', budgetCents: 1500, actualCents: null }] },
    { category: 'Trip Meals', slot: 3, budgetCents: 7400, spentCents: 2800, types: [
      { kind: 'Dinner', budgetCents: 6000, actualCents: 2500 },
      { kind: 'Lunch', budgetCents: 1200, actualCents: null },
      { kind: 'Water', budgetCents: 200, actualCents: 0 },
      { kind: 'Snack', budgetCents: null, actualCents: 300 },
    ] },
    { category: 'Trip Outings', slot: 4, budgetCents: 10500, spentCents: null, types: [{ kind: 'Reef Pass', budgetCents: 6000, actualCents: null }, { kind: 'Kayak', budgetCents: 4500, actualCents: null }] },
  ]);
  // Dinner: three rows of $20.00 — one went with $25.00, one skipped holding $9.00, one still to come: its actual $25.00 alone
  const dinners = stop.days.flatMap((day) => day.rows).filter((row) => row.kind === 'Dinner');
  assert.deepEqual(dinners.map((row) => [row.went, row.actualCents]), [['went', 2500], ['skipped', 900], ['planned', null]]);
  assert.equal(stop.ledger.reduce((sum, account) => sum + (account.budgetCents ?? 0), 0), stop.budgetCents, 'the budgets summed are the stop’s');
  assert.equal(stop.ledger.reduce((sum, account) => sum + (account.spentCents ?? 0), 0), stop.spentCents, 'what they spent, summed, the stop’s');
  assert.deepEqual([stop.budgetCents, stop.spentCents], [97400, 66950]);
  assert.ok(stop.costs.length > 0 && stop.ledger.some((account) => account.types.some((type) => type.kind === 'Reef Pass')), 'a cost row is in the ledger');
  // no account code leaves the reader: no field of the three figures is named account, and no text in them is one of the five codes
  const keysAndTexts = (value: unknown): string[] => (Array.isArray(value) ? value.flatMap(keysAndTexts) : value !== null && typeof value === 'object' ? Object.entries(value).flatMap(([key, inner]) => [`key:${key}`, ...keysAndTexts(inner)]) : typeof value === 'string' ? [value] : []);
  const said = keysAndTexts([stop.hours, stop.places, stop.ledger]); // BLOG-01 (2026-12-20): the places I've been — stop.picks until then
  assert.ok(said.length > 20 && !said.includes('key:account') && !said.some((text) => (LIVE_STOP_ACCOUNT_ORDER as readonly string[]).includes(text)), 'no account code leaves the reader'); // SHOWALL-01 (2026-12-09): the five codes as the order holds them — LIVE_STOP_ACCOUNTS until then
});

// ── THE ONE-DAY RULE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('ONE-DAY a meal and an activity booked for their own day alone are day rows — in their day’s rows, the hours, the picks and the day’s items, booking still true, never among the costs or in the fixed bookings; booked for two days, for a day not its own, or a ride for its own day: a cost row with the role it had; a repeating plan’s day as it was (BLOG-01, 2026-12-20: the picks went; none of these rows went, so no place — blog01.test.ts P1 holds a one-day booking that went among the places) (BLOG-02, 2026-12-20: a place whether it went or not — the two one-day bookings’ vendors and the stay’s; the cliff tour’s, a cost row’s, not)', async () => {
  const stop = onlyStop(await ONE_DAY);
  const dayOf = (date: string) => stop.days.find((day) => day.date === date) ?? assert.fail(`no day ${date}`);
  for (const [kind, date] of [['Chef Table', '2027-03-06'], ['Glass Boat', '2027-03-07']] as const) {
    const row = dayOf(date).rows.find((r) => r.kind === kind) ?? assert.fail(`${kind}: in its day's rows`);
    assert.deepEqual([row.inDay, row.booking, row.covers], [true, true, { from: date, to: date === '2027-03-06' ? '2027-03-07' : '2027-03-08', days: 1 }], `${kind}: a day row, booking still true — its booking days its own day alone`);
    assert.ok(liveDayItemsOf(stop, dayOf(date)).some((item) => item.row.kind === kind && item.cost === null), `${kind}: among its day's items, as a day row`);
    assert.ok(!stop.costs.some((cost) => cost.row.kind === kind), `${kind}: not a cost`);
  }
  assert.deepEqual(stop.hours, [
    { category: 'Trip Meals', types: [{ kind: 'Chef Table', minutes: 30, percent: 44 }, { kind: 'Tea', minutes: 23, percent: 34 }] },
    { category: 'Trip Outings', types: [{ kind: 'Glass Boat', minutes: 15, percent: 22 }] },
  ], 'in the hours: four days hold hours — the tea’s three and the boat’s; MYTIME-01 (2026-12-08): each its percent of the 68, half up');
  const ahead = (vendor: string, first: string, last: string, planCents: number, nights: number | null = null) => ({ vendor, visits: 0, nights, first, last, stars: null, money: null, planCents }); // BLOG-02 (2026-12-20): a place on the plan none of whose rows went — its plan, no money
  assert.deepEqual(stop.places, [
    { category: 'Trip Lodging', kind: 'Harbor Hostel', places: [ahead('Harbor Hostel', '2027-03-04', '2027-03-04', 36000, 6)], money: null },
    { category: 'Trip Meals', kind: 'Chef Table', places: [ahead('Galley Nine', '2027-03-06', '2027-03-06', 8000)], money: null },
    { category: 'Trip Outings', kind: 'Glass Boat', places: [ahead('Clearwater', '2027-03-07', '2027-03-07', 5000)], money: null },
  ], 'BLOG-02 (2026-12-20): the one-day bookings and the stay, places though none went; the cliff tour’s vendor, a cost row’s, not — [] until then (BLOG-01, 2026-12-20: none of these rows went — no place; until then among the picks, Galley Nine and Clearwater)');
  assert.deepEqual(stop.costs.map((cost) => [cost.role, cost.row.kind, cost.row.inDay]), [['stay', 'Harbor Hostel', false], ['other', 'Cliff Tour', false], ['ground', 'Harbor Taxi', false], ['other', 'Cook Class', false]], 'two days, a day not its own, a ride for its own day: cost rows, each its role');
  assert.equal(stop.four.fixed.cents, 36000 + 9000 + 1500 + 4000, 'the fixed bookings hold neither one-day booking');
  const teas = stop.days.flatMap((day) => day.rows).filter((row) => row.kind === 'Tea');
  assert.deepEqual(teas.map((row) => [row.day, row.inDay, row.booking, row.covers]), ['2027-03-04', '2027-03-05', '2027-03-06'].map((day) => [day, true, false, { from: day, to: day, days: 1 }]), 'a repeating plan’s day: a day row, no booking, as it was');
});

// ── THE WORDS ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('WORDS the day’s minutes, a key line, the bar’s words (MYTIME-01, 2026-12-08: each TYPE its percent); the ledger’s words — each account’s lines in the ledger’s order, each amount its money words or the mark, none from the cents ($0.00 is words), the whole stop’s line last; spent of; the share by account — the sum alone, the spent line only when spent (STOPPAGE-02, 2026-12-21: its total and its rate — the sum and the spent line went)', async () => {
  const hours = onlyStop(await HOURS).hours;
  assert.equal(hours.flatMap((account) => account.types).reduce((sum, type) => sum + type.minutes, 0), 202, 'MYTIME-01 (2026-12-08): liveDayMinutes went with the hours title; the day’s 202 minutes are what each percent is of');
  assert.deepEqual([liveHoursKeyWords({ kind: 'Kayak', minutes: 60, percent: 30 }), liveHoursKeyWords({ kind: 'Lunch', minutes: 23, percent: 11 }), liveHoursKeyWords({ kind: 'Tea', minutes: 1, percent: 0 })], ['Kayak · 30%', 'Lunch · 11%', 'Tea · under 1%'], 'MYTIME-01 (2026-12-08): a key line is its TYPE and its percent');
  assert.equal(liveHoursBarWords(hours), 'Breakfast · 22%, Lunch · 11%, Supper · 11%, Picnic · 5%, Kayak · 30%, Stargazing · 15%, Picnic · 5%', 'MYTIME-01 (2026-12-08): the bar’s words, its key lines');
  const stop = onlyStop(await LEDGER);
  const line = (name: string, budget: string | null, actual: string | null) => ({ name, budget: budget === null ? { text: LIVE_NO_AMOUNT_MARK, none: true } : { text: budget, none: false }, actual: actual === null ? { text: LIVE_NO_AMOUNT_MARK, none: true } : { text: actual, none: false } });
  assert.deepEqual(liveLedgerWords(stop), {
    heads: LIVE_COST_HEADS,
    accounts: [
      { category: 'Trip Flights', lines: [line('Flight', '$420.00', '$431.50')] },
      { category: 'Trip Lodging', lines: [line('Harbor Hostel', '$360.00', '$210.00')] },
      { category: 'Trip Rides', lines: [line('Harbor Taxi', '$15.00', null)] },
      { category: 'Trip Meals', lines: [line('Dinner', '$60.00', '$25.00'), line('Lunch', '$12.00', null), line('Water', '$2.00', '$0.00'), line('Snack', null, '$3.00')] },
      { category: 'Trip Outings', lines: [line('Reef Pass', '$60.00', null), line('Kayak', '$45.00', null)] },
    ],
    whole: line(LIVE_WHOLE_STOP_LABEL, '$974.00', '$669.50'),
  });
  assert.deepEqual([LIVE_NO_AMOUNT_MARK, LIVE_NO_AMOUNT_MARK.length, LIVE_NO_AMOUNT_MARK.codePointAt(0)], ['–', 1, 0x2013], 'an en dash, never $0 and never a long dash');
  assert.equal(liveSpentOfWords(1527, 4000), 'spent $15.27 of $40.00 so far');
  const share = liveShareWords(stop) ?? assert.fail('the stop has a budget a day');
  assert.deepEqual(share.rows, [
    { slot: 0, name: 'Trip Flights', total: '$420.00', rate: '$70.00', budgetCents: 42000 }, // STOPPAGE-02 (2026-12-21): re-pointed in place — each row its total, where its sum ('$420.00 ÷ 6 days') and its spent line ('spent $431.50 of $420.00 so far', or null) stood until then
    { slot: 1, name: 'Trip Lodging', total: '$360.00', rate: '$60.00', budgetCents: 36000 },
    { slot: 2, name: 'Trip Rides', total: '$15.00', rate: '$2.50', budgetCents: 1500 },
    { slot: 3, name: 'Trip Meals', total: '$74.00', rate: '$12.33', budgetCents: 7400 },
    { slot: 4, name: 'Trip Outings', total: '$105.00', rate: '$17.50', budgetCents: 10500 },
  ]);
  assert.ok(share.rows.every((row) => !('sum' in row) && !('spent' in row)), 'no sum and no spent line'); // STOPPAGE-02 (2026-12-21): re-pointed in place — `!row.sum.includes('spent')`, the sum alone, until then
});

// ── THE PAGE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('PAGE the bar a block a TYPE, in order, in its ink; the key’s account names and lines; the picks’ section not drawn, nothing having gone (BLOG-02, 2026-12-20: the events drawn — every place on the plan is a place, been or not) (BLOG-04, 2026-12-21: that check removed — the events section holds the hosted events alone), and no picks’ list anywhere (BLOG-01, 2026-12-20: the picks went into the events, drawn for a place been or a join — the picks’ account names, type rows and links, each place once, on its first day, until then); the ledger’s head row hidden and holding no empty cell, each amount named by its column, the mark where none, the whole stop’s row; the share by account in its slot’s ink, the sum line and the spent line (STOPPAGE-02, 2026-12-21: its name alone on its line — the sum line and the spent line went); none of the old card’s words', async () => {
  const routine = sectionOf(pageOf(await HOURS), 'live-routine');
  const bar = /<div class="ts-post-bar" role="img" aria-label="([^"]*)">(.*?)<\/div>/.exec(routine) ?? assert.fail('the bar');
  assert.equal(bar[1], liveHoursBarWords(onlyStop(await HOURS).hours));
  const inks = ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto', 'meals'];
  assert.deepEqual([...bar[2].matchAll(/<span class="ts-post-bar__part (ts-post-ink--[a-z]+)" style="flex-grow:(\d+)"><\/span>/g)].map((m) => [m[1], m[2]]), [45, 23, 23, 10, 60, 31, 10].map((width, i) => [ink(inks[i]), String(width)]), 'a block a TYPE, as wide as its minutes a day; the seventh wears the first ink again');
  assert.deepEqual([...LIVE_STOP_PART_INKS], ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto']);
  assert.deepEqual([...routine.matchAll(/<p class="ts-live-key__account">([^<]*)<\/p>/g)].map((m) => m[1]), ['Trip Meals', 'Trip Outings']);
  assert.deepEqual([...routine.matchAll(/<li class="ts-post-key__item"><span class="ts-post-dot (ts-post-ink--[a-z]+)" aria-hidden="true"><\/span>([^<]*)<\/li>/g)].map((m) => [m[1], m[2]]), HOURS_WANT.flatMap((account) => account.types).map((type, i) => [ink(inks[i]), liveHoursKeyWords(type)]));
  assert.equal(count(routine, '<div><p class="ts-live-key__account">'), 2, 'each account in a wrapper that wears no class');
  // the picks — BLOG-01 (2026-12-20): gone into the events, which a stop draws for a place he has been or a join; this one's rows hold vendors, and none went
  const picks = pageOf(await PICKS); // BLOG-01 (2026-12-20): sectionOf(pageOf(await PICKS), 'live-picks') until then
  // BLOG-04 (2026-12-21): the events section holds the hosted events alone — removed
  assert.doesNotMatch(picks, /ts-live-picks?\b|ts-live-pick__|ts-post-pick/, 'no picks’ list, account, type row or link'); // BLOG-01 (2026-12-20): the type rows, ['Noodles', 'Coffee', 'Snack'], under ts-post-pick__heading, until then
  // BLOG-01 (2026-12-20): each place once, a link to its first day — [['Kelp Kitchen', '2027-03-04'], ['Bean Barge', '2027-03-04'], ['Dune Cafe', '2027-03-05'], ['Shell Shack', '2027-03-04']] — stood here until then; the events' cards are blog01.test.ts's
  // the ledger and the share
  const page = pageOf(await LEDGER);
  const costs = sectionOf(page, 'live-costs');
  assert.ok(costs.includes('<div class="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true"><p class="ts-live-ledger__col ts-live-ledger__col--budget">Budget</p><p class="ts-live-ledger__col">Actual</p></div>'), 'the head row: hidden, its two heads alone — no empty cell');
  assert.ok(costs.includes('<p class="ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first">Trip Flights</p><div class="ts-live-ledger__row"><p class="ts-live-ledger__type">Flight</p><p class="ts-live-ledger__amount ts-live-ledger__amount--budget" aria-label="Budget $420.00">$420.00</p><p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="Actual $431.50">$431.50</p></div>'), 'the first account, its TYPE, each amount named by its column');
  assert.ok(costs.includes('<p class="ts-live-ledger__type">Snack</p><p class="ts-live-ledger__amount ts-live-ledger__amount--budget ts-live-ledger__amount--none" aria-label="Budget –">–</p><p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="Actual $3.00">$3.00</p>'), 'the mark where none, wearing --none');
  assert.ok(costs.includes('<p class="ts-live-ledger__type">Water</p><p class="ts-live-ledger__amount ts-live-ledger__amount--budget" aria-label="Budget $2.00">$2.00</p><p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="Actual $0.00">$0.00</p>'), 'an actual of $0.00 is an amount, not none');
  assert.ok(costs.includes('<div class="ts-live-ledger__row ts-live-ledger__row--whole"><p class="ts-live-ledger__type">Whole stop</p><p class="ts-live-ledger__amount ts-live-ledger__amount--budget" aria-label="Budget $974.00">$974.00</p><p class="ts-live-ledger__amount ts-live-ledger__amount--actual" aria-label="Actual $669.50">$669.50</p></div></div>'), 'the whole stop’s row, last in its card');
  const rows = [...costs.matchAll(/<div class="ts-post-split__row ts-live-split__row"><span class="ts-post-dot ts-live-split__dot (ts-post-ink--[a-z]+)" aria-hidden="true"><\/span><p class="ts-post-split__what"><span class="ts-post-split__name">([^<]*)<\/span><\/p>/g)].map((m) => [m[1], m[2]]); // STOPPAGE-02 (2026-12-21): re-pointed in place — the name alone on its line, where ` <span class="ts-post-split__sum ts-live-split__sum">…</span>` and the spent line's span after it stood until then
  assert.deepEqual(rows, [
    [ink('flight'), 'Trip Flights'],
    [ink('stay'), 'Trip Lodging'],
    [ink('entertainment'), 'Trip Rides'],
    [ink('meals'), 'Trip Meals'],
    [ink('sleep'), 'Trip Outings'],
  ], 'an account a row in its slot’s ink: its name alone on its line'); // STOPPAGE-02 (2026-12-21): each its sum ('$420.00 ÷ 6 days') and its spent line ('spent $431.50 of $420.00 so far', or none) beside its name until then
  for (const old of ['Booked for the whole stay', 'Every day', 'Budget for the whole stop', 'ts-post-total']) assert.equal(page.includes(old), false, `no "${old}"`);
  assert.doesNotMatch(page, /ts-post-cost(?!s\b)/, 'no cost line of the old card — the port’s costs wrapper alone');
});

// ── THE KEY ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('KEY the kept answer’s key is live-stops-7 — the answer’s shape changed — and its note says why, dated (MYTIME-01, 2026-12-08: live-stops-8 then; PASTLIVE-01 (2026-12-08): live-stops-9 then; HOST-04 (2026-12-18): live-stops-10 then; HOST-05a (2026-12-19): live-stops-11 then; BLOG-01 (2026-12-20): live-stops-12 then; BLOG-02 (2026-12-20): live-stops-13 then — every place on a stop’s plan, been or still ahead; ITIN-01 (2026-12-20): live-stops-14 then — no row marked Skipped among a stop’s places or in a place’s plan; BLOG-04 (2026-12-21): live-stops-15 then — a row’s hosted event handed past as well as ahead, with `past`; STOPPAGE-01 (2026-12-21): live-stops-16 then — each of a stop’s four figures its budget, what it paid and its difference, and a hosted event its TYPE’s WhatsApp link; REELS-01 (2026-12-22): live-stops-17 now — the owner’s reel series, by stop id; this note stays)', () => {
  const load = code(LOAD);
  assert.equal(count(load, "const LIVE_STOPS_KEY = 'live-stops-17';"), 1, 'REELS-01 (2026-12-22): live-stops-17 — STOPPAGE-01’s live-stops-16 until then'); // REELS-01 (2026-12-22): 'live-stops-17' — the answer carries the owner's reel series, `reels`, by stop id; 'live-stops-16' until then — and its message read 'STOPPAGE-01 (2026-12-21): live-stops-16 — BLOG-04’s live-stops-15 until then' // STOPPAGE-01 (2026-12-21): 'live-stops-16' — each of a stop's four figures holds its budget, what it paid and its difference, and a row's hosted event its TYPE's WhatsApp link; 'live-stops-15' until then — and its message read 'BLOG-04 (2026-12-21): live-stops-15 — ITIN-01’s live-stops-14 until then' // BLOG-04 (2026-12-21): 'live-stops-15' — a row's hosted event is handed past as well as ahead, with `past`; 'live-stops-14' until then — and its message read 'ITIN-01 (2026-12-20): live-stops-14 — BLOG-02’s live-stops-13 until then' // ITIN-01 (2026-12-20): 'live-stops-14' — a stop's places leave out every row marked Skipped, and a place's plan its budget; 'live-stops-13' until then — and its message read 'BLOG-02 (2026-12-20): live-stops-13 — BLOG-01’s live-stops-12 until then' // BLOG-02 (2026-12-20): 'live-stops-13' — a stop's places are every place on its plan, been or still ahead; 'live-stops-12' until then // BLOG-01 (2026-12-20): 'live-stops-12' — a stop carries the places he has been, in the places picked's stead, and its day rows' count as dayRows; 'live-stops-11' until then — and its message read 'HOST-05a (2026-12-19): live-stops-11 — HOST-04’s live-stops-10 until then' // HOST-05a (2026-12-19): 'live-stops-11' — a row's hosted event carries its id and its guests counted; 'live-stops-10' until then — and its message read 'HOST-04 (2026-12-18): live-stops-10 — PASTLIVE-01’s live-stops-9 until then' // HOST-04 (2026-12-18): 'live-stops-10' — a row hands its hosted event while it is still ahead; 'live-stops-9' until then — and its message read 'PASTLIVE-01 (2026-12-08): live-stops-9 — MYTIME-01’s live-stops-8 until then'
  assert.equal(count(load, "'live-stops-"), 1, 'one key');
  assert.ok(comments(LOAD).includes("'live-stops-6' until a stop carried its hours, its places picked and its ledger by account and TYPE (ACCTYPE-01, 2026-12-08); an answer kept under that key holds none."));
});

// ── GONE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const GONE = ['livePartCategories', 'LiveRoutineKeyLine', 'liveRoutineKey', 'liveRoutineKeyWords', 'liveRoutineBarWords', 'LIVE_BOOKED_LABEL', 'LIVE_EVERY_DAY_LABEL', 'LIVE_TOTAL_LABEL', 'LiveCostWords', 'liveCostWords', 'livePartCostWords', 'liveTotalWords', 'LIVE_STOP_COST_INKS'];

/** A file's comments, each a run of lines that hold one: a block, or a line's own comment. */
const commentRuns = (file: string): string[] => {
  const runs: string[] = [];
  let run: string[] = [];
  for (const line of comments(file).split('\n')) {
    if (/\S/.test(line)) run.push(line);
    else if (run.length > 0) { runs.push(run.join('\n')); run = []; }
  }
  if (run.length > 0) runs.push(run.join('\n'));
  return runs;
};

test('GONE the names that went stand nowhere under src or scripts but in dated notes — no code names one, and a comment that names one carries a date (tests aside: they name what they hold gone)', () => {
  const files = [...sourceFiles('src'), ...sourceFiles('scripts')];
  assert.ok(files.length > 1000 && !files.includes(SELF), `the walk found the source (${files.length} files), tests aside`);
  const read = files.map((file) => ({ file, code: code(file), runs: commentRuns(file) })); // each file read once
  for (const name of GONE) {
    const word = new RegExp(`\\b${name}\\b`);
    assert.deepEqual(read.filter((one) => word.test(one.code)).map((one) => one.file), [], `${name}: no code names it`);
    const undated = read.flatMap((one) => one.runs.filter((run) => word.test(run) && !/\d{4}-\d{2}-\d{2}/.test(run)).map(() => one.file));
    assert.deepEqual(undated, [], `${name}: every comment that names it is dated`);
  }
  assert.ok(read.some((one) => one.runs.some((run) => run.includes('ACCTYPE-01 (2026-12-08): livePartCategories'))), 'the reader’s dated note where it stood');
});
