/**
 * EVERYDAYS-01 (2026-12-10): THE TIME TAB'S FREQUENCY BOX GETS "EVERY N DAYS". FREQUENCY's box offers a seventh choice, last — every N
 * days, one box for N (2 to 365). Its text is FREQ=DAILY;INTERVAL=N with no BYSECOND, compiled by the Expenses form's own compiler through
 * its custom path at the row's clock, so the sheet's FREQUENCY reads "every N days · —", as the Expenses tab's custom rule reads. The
 * "+ expense" row sends it on the create route's custom path, and a stored rule of that shape opens in the box as the pick.
 * Made-up everything: the plan, its name, its days, its amount, its account and its book.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // E7 draws FREQUENCY's box — its JSX reads React as a global under tsx (sheet02.test.ts's way)
import { code, comments, rejoin } from '../sourceText';
import { ALL_DAY_CLOCK, clockWords } from '../operations/rruleHelpers';
import {
  EMPTY_EXPENSE, EVERY_DAYS_WORDS, FREQUENCY_FIELD_WORDS, FREQUENCY_KINDS, FREQUENCY_KIND_WORDS, FREQUENCY_PICK_FIELDS, RECURRING_WORDS,
  cellWordsOf, expenseInput, frequencyPickOf, frequencyPickOfRule, frequencyPickRule, frequencyRuleOf, oneOffBody, type FrequencyPick,
} from '../operations/ledger';
import FrequencyBox from '../../components/workbench/operations/ledger/FrequencyBox';
import { sheetOf, type Plan } from './liveStopFixture';

const RULES = 'src/lib/operations/ledger.ts';
const BOX = 'src/components/workbench/operations/ledger/FrequencyBox.tsx';
const whole = (file: string): string => rejoin(code(file), comments(file));
const lineCount = (file: string): number => whole(file).split('\n').length - 1;

// Made up: a day, the zone and the clock "+ expense" is read at, and the text and rule of every 30 days.
const DAY = '2031-05-12';
const ZONE = 'UTC';
const NOW = new Date('2031-05-01T12:00:00.000Z');
const TEXT = 'FREQ=DAILY;INTERVAL=30';
const RULE = 'FREQ=DAILY;INTERVAL=30;BYHOUR=0;BYMINUTE=0';
const EVERY_30: FrequencyPick = { ...FREQUENCY_PICK_FIELDS, kind: 'every_days', every: '30' };

test('E1 THE CHOICE: FREQUENCY offers seven, every N days last — its words, and its one field’s', () => {
  assert.deepEqual([...FREQUENCY_KINDS], ['daily', 'weekly', 'monthly_day', 'monthly_nth', 'every_months', 'yearly', 'every_days']);
  assert.equal(FREQUENCY_KINDS[FREQUENCY_KINDS.length - 1], 'every_days', 'last');
  assert.equal(FREQUENCY_KIND_WORDS.every_days, 'every N days');
  assert.equal(FREQUENCY_FIELD_WORDS.everyDays, 'every how many days');
});

test('E2 PICK AND RULE: every N days, 30, is FREQ=DAILY;INTERVAL=30 — no BYSECOND — read back to itself; FREQ=DAILY alone is still daily; the shape with BYSECOND=0 is no pick', () => {
  assert.equal(frequencyPickRule(EVERY_30), TEXT);
  assert.deepEqual(frequencyPickOf(TEXT), EVERY_30, 'read back to the same pick');
  assert.deepEqual(frequencyPickOf('FREQ=DAILY'), { ...FREQUENCY_PICK_FIELDS, kind: 'daily' }, 'daily as it was');
  assert.equal(frequencyPickOf('FREQ=DAILY;INTERVAL=30;BYSECOND=0'), null, 'a shape the box never writes');
});

test('E3 THE RULE: compiled through the Expenses form’s custom path at the all-day clock — FREQ=DAILY;INTERVAL=30;BYHOUR=0;BYMINUTE=0; N of 2 and of 365 compile; 1, 366, 0, blank, a word and a fraction are refused in the box’s words', () => {
  const allDay = clockWords(ALL_DAY_CLOCK);
  assert.deepEqual(frequencyRuleOf(TEXT, allDay, DAY), { ok: true, rule: RULE });
  assert.deepEqual(frequencyRuleOf('FREQ=DAILY;INTERVAL=2', allDay, DAY), { ok: true, rule: 'FREQ=DAILY;INTERVAL=2;BYHOUR=0;BYMINUTE=0' });
  assert.deepEqual(frequencyRuleOf('FREQ=DAILY;INTERVAL=365', allDay, DAY), { ok: true, rule: 'FREQ=DAILY;INTERVAL=365;BYHOUR=0;BYMINUTE=0' });
  assert.equal(EVERY_DAYS_WORDS, 'every N days takes N, a whole number from 2 to 365');
  for (const n of ['1', '366', '0', '', 'x', '3.5']) assert.deepEqual(frequencyRuleOf(`FREQ=DAILY;INTERVAL=${n}`, allDay, DAY), { ok: false, words: EVERY_DAYS_WORDS }, `N of ${JSON.stringify(n)}`);
});

test('E4 “+ EXPENSE”: a row with START blank, RECURRING recurring and FREQUENCY every 30 days is read — its rule E3’s — and sent on the create route’s custom path, all day', () => {
  const read = expenseInput({ ...EMPTY_EXPENSE, day: DAY, time: '', name: 'Kiln Share', amount: '24.00', coa: '6150', book: 'P', recurring: RECURRING_WORDS, frequency: TEXT }, ZONE, NOW);
  if (!read.ok) return assert.fail(`refused on ${read.field}: ${read.message}`);
  assert.deepEqual([read.value.allDay, read.value.rule], [true, RULE]);
  const body = oneOffBody(read.value);
  assert.deepEqual([body.cadence_mode, body.days, body.custom_rrule, body.start_date, body.byhour, body.byminute, body.role], ['custom', 'custom', RULE, DAY, '', '', 'all_day']);
});

test('E5 THE SHEET: a plan with that rule falls every 30 days from its start — each row START all day, RECURRING recurring, FREQUENCY “every 30 days · —”', async () => {
  const plan: Plan = { id: 'kiln', kind: 'Kiln Share', account: '6150', day: DAY, start: null, dollars: 24, rule: RULE, endDay: '2031-08-31' };
  const sheet = await sheetOf([plan], '2031-05-01');
  assert.deepEqual(sheet.map((row) => cellWordsOf(row, 'date')), ['2031-05-12', '2031-06-11', '2031-07-11', '2031-08-10'], 'every 30 days from its start, through its last day');
  for (const row of sheet) assert.deepEqual([cellWordsOf(row, 'start'), cellWordsOf(row, 'recurring'), cellWordsOf(row, 'frequency')], ['all day', 'recurring', 'every 30 days · —'], row.day);
});

test('E6 A STORED RULE: a plan’s own FREQ=DAILY;INTERVAL=30 at its clock opens in the box as every N days, 30 — all day, and at 09:00', () => {
  assert.deepEqual(frequencyPickOfRule(RULE, DAY), EVERY_30);
  assert.deepEqual(frequencyPickOfRule('FREQ=DAILY;INTERVAL=30;BYHOUR=9;BYMINUTE=0', DAY), EVERY_30);
});

test('E7 THE BOX DRAWN: every N days picked — one number box holding N, three characters at most, named by its field’s words; no day of the month', () => {
  const html = renderToStaticMarkup(createElement(FrequencyBox, { value: TEXT, onChange: () => undefined }));
  assert.deepEqual([...html.matchAll(/<option value="([a-z_]*)" selected="">/g)].map((m) => m[1]), ['every_days'], 'the select holds every N days');
  const inputs = [...html.matchAll(/<input [^>]*\/>/g)].map((m) => m[0]);
  assert.equal(inputs.length, 1, 'one box');
  assert.match(inputs[0], new RegExp(`^<input type="text" inputMode="numeric" maxLength="3" aria-label="${FREQUENCY_FIELD_WORDS.everyDays}" class="[^"]*" data-ledger-frequency-every-days="true" value="30"/>$`));
  assert.ok(!html.includes('data-ledger-frequency-month-day') && !html.includes(`aria-label="${FREQUENCY_FIELD_WORDS.monthDay}"`), 'no day-of-month box');
});

// :3909 as main holds it (ead891af) — its code, then its note.
const MAIN_3909 = "export const matchSplitWords = (match: LedgerMatch | null): string | null => (match === null || match.splitOf.length === 0 || readableMatchCents(match) === null ? null : `· split of ${match.splitOf.map((cents) => planDollars(cents)).join(', ')}`);"
  + ' // SPLIT-04 (2026-12-09): null too when the cell has no figure (readableMatchCents) — its words followed a "—" until then';

test('S1 BY SOURCE: ledger.ts keeps its 3,925 lines and :3909 as main holds it; each change on the line it names, its note re-said in place; the box gains its one line', () => {
  assert.equal(lineCount(RULES), 4117); // SHEETGROUPS-01 (2026-12-21): 4,117 — six lines appended at the file's end (the groups' lines: GROUP_STARTS and withGroupLine), no line above them moved; 4,111 until then // HOST-03 (2026-12-18): 4,111 — the four columns in every list, the row's event, what opens, and the pick and the write's rule at the file's end; 3,925 until then
  assert.equal(whole(RULES).split('\n')[3981], MAIN_3909); // HOST-03 (2026-12-18): :3982 now, the same bytes — 73 lines stand above it that did not; [3908] (:3909) until then
  const at = code(RULES).split('\n');
  const changed: readonly (readonly [number, string])[] = [
    [3171, "export const FREQUENCY_KINDS = ['daily', 'weekly', 'monthly_day', 'monthly_nth', 'every_months', 'yearly', 'every_days'] as const;"], // HOST-03 (2026-12-18): :3171 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3099 until then
    [3173, "export const FREQUENCY_KIND_WORDS: Readonly<Record<FrequencyKind, string>> = { daily: 'daily', weekly: 'weekly — pick days', monthly_day: 'monthly on the Nth', monthly_nth: 'monthly on the nth weekday', every_months: 'every N months on the Nth', yearly: 'yearly on a date', every_days: 'every N days' };"], // HOST-03 (2026-12-18): :3173 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3101 until then
    [3193, "    case 'every_months': return `FREQ=MONTHLY;INTERVAL=${pick.every};BYMONTHDAY=${pick.monthDay};BYSECOND=0`; case 'every_days': return `FREQ=DAILY;INTERVAL=${pick.every}`;"], // HOST-03 (2026-12-18): :3193 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3121 until then
    [3211, "  if (freq === 'DAILY' && keys === 'FREQ') return pick({ kind: 'daily' }); if (freq === 'DAILY' && keys === 'FREQ,INTERVAL') return pick({ kind: 'every_days', every: of('INTERVAL') });"], // HOST-03 (2026-12-18): :3211 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3139 until then
    [3251, "export const EVERY_MONTHS_WORDS = 'every N months takes N, a whole number from 2 to 99'; export const EVERY_DAYS_WORDS = 'every N days takes N, a whole number from 2 to 365';"], // HOST-03 (2026-12-18): :3251 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3179 until then
    [3255, "export const FREQUENCY_FIELD_WORDS = { kind: 'how often', monthDay: 'day of the month', every: 'every how many months', nth: 'which of the month', weekday: 'weekday', month: 'month', everyDays: 'every how many days' } as const;"], // HOST-03 (2026-12-18): :3255 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3183 until then
    [3264, "    case 'every_months': case 'yearly': case 'every_days': return { ...none, cadence_mode: 'custom', custom_rrule: frequencyPickRule(pick) };"], // HOST-03 (2026-12-18): :3264 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3192 until then
    [3278, String.raw`  if (pick.kind === 'every_months' && !/^(?:[2-9]|[1-9]\d)$/.test(pick.every)) return { ok: false, words: EVERY_MONTHS_WORDS }; if (pick.kind === 'every_days' && !/^(?:[2-9]|[1-9]\d|[12]\d\d|3[0-5]\d|36[0-5])$/.test(pick.every)) return { ok: false, words: EVERY_DAYS_WORDS };`], // HOST-03 (2026-12-18): :3278 — 72 lines stand above it that did not (the hosted event's columns, row and cells); :3206 until then
  ];
  for (const [n, line] of changed) assert.equal(at[n - 1], line, `:${n}`);
  // The block's note, :3090–:3098 — seven choices; every N days through the custom path too; the one custom shape with no BYSECOND, and why. // HOST-03 (2026-12-18): :3162–:3170 now — the block moved down 72 lines, its bytes the same
  const notes = comments(RULES).split('\n');
  assert.ok(notes[3161].startsWith('// ── SHEET-02 ') && notes[3162] === '//', 'the note’s head and its blank line, where they stood'); // HOST-03 (2026-12-18): [3161] and [3162] — [3089] and [3090] until then
  const note = notes.slice(3163, 3170).map((line) => line.replace(/^\/\/ /, '')).join(' '); // HOST-03 (2026-12-18): slice(3163, 3170) — (3091, 3098) until then
  for (const said of [
    'offers seven: daily · weekly (its days) · monthly on the Nth · monthly on the nth weekday · every N months on the Nth · yearly on a date · every N days (EVERYDAYS-01, 2026-12-10 — six until then).',
    'the four through their own modes, every N months, yearly and every N days through its custom path, which validates the rule and sets its clock (frequencyRuleOf).',
    'Every N months and yearly carry BYSECOND=0, as every rule that compiler builds does,',
    'Every N days is the one custom shape with none: with it, the sheet\'s words (frequencyWords) would read its days as daily\'s — "every 30 days · Mon–Sun"; without, "every 30 days · —", as the Expenses tab\'s custom rule reads today.',
    'A one-off made a plan is the routines PATCH\'s own path — every rule of that route as it stands; the "+ expense" row\'s recurring row is the create route\'s.',
  ]) assert.ok(note.includes(said), said);
  // The two docs that count or name the custom path's choices, re-said in place.
  assert.equal(notes[3230], " * pick's (frequencyFormOf's inverse); every N months, yearly and every N days — the Custom rule path — are read by the box's own reader (frequencyPickOf)"); // HOST-03 (2026-12-18): [3230] — [3158] until then
  assert.equal(notes[3232], " * rule (frequencyRuleOf — the same parts); else null: none of the box's seven choices is the plan's rule, and it opens with nothing picked."); // HOST-03 (2026-12-18): [3232] — [3160] until then
  assert.equal(notes[3255], "/** The pick as the Expenses form's own fields: the four through their own modes, every N months, yearly and every N days through its custom path. */"); // HOST-03 (2026-12-18): [3255] — [3183] until then
  // The box: one line more, before the yearly branch — its header re-said in place.
  assert.equal(lineCount(BOX), 82);
  const box = code(BOX).split('\n');
  assert.equal(box[70], `      {pick !== null && pick.kind === 'every_days' && <input type="text" inputMode="numeric" value={pick.every} onChange={(e) => set({ ...pick, every: e.target.value })} maxLength={3} aria-label={FREQUENCY_FIELD_WORDS.everyDays} className={numberField} data-ledger-frequency-every-days />}`);
  assert.equal(box[71], "      {pick !== null && pick.kind === 'yearly' && (", 'the yearly branch, one line on');
  assert.equal(comments(BOX).split('\n')[3], ' * Seven choices: daily · weekly (its days) · monthly on the Nth · monthly on the nth weekday · every N months on the Nth · yearly on a date · every N days (EVERYDAYS-01, 2026-12-10 — six until then). The box');
});
