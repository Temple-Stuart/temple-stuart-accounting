/**
 * TYPING-01 (2026-12-02) — A ZONE'S DATE FORMATTER IS BUILT ONCE.
 *
 * No answer changes. lib/time.ts keeps each zone's formatter — one map for the offset's options (with seconds, zoneOffsetMs) and one for the
 * wall clock's (without, instantToZoned) — and rruleHelpers.ts keeps its own offset formatters (getTimezoneOffsetMs), each built on first use
 * with exactly the options it always had, and kept under the name Intl gives the zone, so a map never holds more than Intl's own zone names.
 * A zone Intl refuses throws its RangeError on every call, and nothing is kept; '' is refused in assertZone's words before any formatter.
 *
 * The answers are held against a REFERENCE in this file that builds a formatter per call with today's options — what both files did before
 * this rule. The formatters built are counted by wrapping the global Intl.DateTimeFormat (restored after every count). Each test names its
 * own zones: a count of 1 or 0 is read in a zone no earlier test of this file has kept. Made-up names and amounts only, 2027 days.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { instantToZoned, zonedToInstant } from '../time';
import { expandBetween, expandForward } from '../operations/rruleHelpers';
import { EMPTY_EXPENSE, expenseInput, type ExpenseDraft } from '../operations/ledger';

const TIME = 'src/lib/time.ts';
const HELPERS = 'src/lib/operations/rruleHelpers.ts';

// ── THE REFERENCE — a formatter per call, with today's options ───────────────

const RealFormat = Intl.DateTimeFormat;
const OFFSET_OPTIONS = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false } as const;
const WALL_CLOCK_OPTIONS = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false } as const;
/** The zone's offset at `instant`, as lib/time.ts zoneOffsetMs and rruleHelpers.ts getTimezoneOffsetMs read it — a new formatter each call. */
const refOffsetMs = (instant: Date, zone: string): number => {
  const parts = new RealFormat('en-US', { timeZone: zone, ...OFFSET_OPTIONS }).formatToParts(instant);
  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? '0');
  const h = get('hour');
  return instant.getTime() - Date.UTC(get('year'), get('month') - 1, get('day'), h === 24 ? 0 : h, get('minute'), get('second'));
};
/** zonedToInstant's answer — the wall clock placed in UTC, shifted by the offset there. */
const refZonedToInstant = (date: string, time: string, zone: string): string => {
  const [y, mo, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const floating = Date.UTC(y, mo - 1, d, hh, mm, 0);
  return new Date(floating + refOffsetMs(new Date(floating), zone)).toISOString();
};
/** instantToZoned's answer — a new formatter each call. */
const refInstantToZoned = (instant: Date, zone: string): { date: string; time: string } => {
  const parts = new RealFormat('en-US', { timeZone: zone, ...WALL_CLOCK_OPTIONS }).formatToParts(instant);
  const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${hour}:${get('minute')}` };
};

// ── THE COUNT — every formatter built while `run` runs ───────────────────────

const setFormat = (to: typeof Intl.DateTimeFormat): void => { (Intl as unknown as { DateTimeFormat: typeof Intl.DateTimeFormat }).DateTimeFormat = to; };
const builds = (run: () => void): number => {
  let built = 0;
  const counting = new Proxy(RealFormat, {
    construct(target, args, newTarget) { built += 1; return Reflect.construct(target, args, newTarget) as object; },
    apply(target, self, args) { built += 1; return Reflect.apply(target, self, args) as unknown; },
  });
  setFormat(counting);
  try { run(); } finally { setFormat(RealFormat); }
  assert.equal(Intl.DateTimeFormat, RealFormat, 'the global formatter is restored');
  return built;
};

const DAY_MS = 86_400_000;
const shiftDay = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00.000Z`) + n * DAY_MS).toISOString().slice(0, 10);
const aroundEach = (days: readonly string[]): string[] => days.flatMap((d) => [shiftDay(d, -1), d, shiftDay(d, 1)]);
const halfHours = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`);
const iso = (instants: readonly Date[]): string[] => instants.map((d) => d.toISOString());

// ── T1 · THE SAME ANSWERS ────────────────────────────────────────────────────

/** Each zone's 2027 clock changes, as local days (America/Los_Angeles 14 March and 7 November; Australia/Lord_Howe's half hour on 4 April and 3 October). */
const CHANGE_DAYS: Readonly<Record<string, readonly string[]>> = {
  'America/Los_Angeles': ['2027-03-14', '2027-11-07'],
  'Europe/London': ['2027-03-28', '2027-10-31'],
  'Australia/Lord_Howe': ['2027-04-04', '2027-10-03'],
  'America/St_Johns': ['2027-03-14', '2027-11-07'],
};
/** The zones with no change in 2027 — odd offsets and UTC — read on the days either side of the American and European changes. */
const STEADY = ['Asia/Kathmandu', 'Pacific/Kiritimati', 'UTC'];
const STEADY_DAYS = ['2027-03-14', '2027-03-28', '2027-10-31', '2027-11-07'];

test('T1 the same answers: zonedToInstant and instantToZoned in zones with DST, odd offsets and UTC, on the days either side of each 2027 clock change, each called twice in a row — equal to the reference, a formatter per call with today’s options; the three builds hold exactly today’s options', () => {
  // The change days are real: the offset differs across each.
  for (const [zone, days] of Object.entries(CHANGE_DAYS)) {
    for (const day of days) assert.notEqual(refOffsetMs(new Date(`${shiftDay(day, -1)}T12:00:00.000Z`), zone), refOffsetMs(new Date(`${shiftDay(day, 1)}T12:00:00.000Z`), zone), `${zone} changes its clock on ${day}`);
  }
  const plan = [...Object.entries(CHANGE_DAYS).map(([zone, days]): [string, string[]] => [zone, aroundEach(days)]), ...STEADY.map((zone): [string, string[]] => [zone, aroundEach(STEADY_DAYS)])];
  const wrong: string[] = [];
  let read = 0;
  for (const [zone, days] of plan) {
    for (const day of days) {
      for (const clock of halfHours) {
        const want = refZonedToInstant(day, clock, zone);
        const first = zonedToInstant(day, clock, zone).toISOString();
        const second = zonedToInstant(day, clock, zone).toISOString();
        read += 2;
        if (first !== want || second !== want) wrong.push(`zonedToInstant(${day}, ${clock}, ${zone}): ${first} then ${second}, the reference ${want}`);
      }
      for (let k = -24; k < 72; k += 1) {
        const instant = new Date(Date.parse(`${day}T00:00:00.000Z`) + k * 1_800_000);
        const want = refInstantToZoned(instant, zone);
        const first = instantToZoned(instant, zone);
        const second = instantToZoned(instant, zone);
        read += 2;
        if (first.date !== want.date || first.time !== want.time || second.date !== want.date || second.time !== want.time) wrong.push(`instantToZoned(${instant.toISOString()}, ${zone}): ${JSON.stringify(first)} then ${JSON.stringify(second)}, the reference ${JSON.stringify(want)}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
  assert.equal(read, 17_280, 'sixty days (four zones of six, three of twelve) × 48 wall clocks and 96 instants, each read twice');
  // The three builds, in the source: exactly the options each always had.
  const time = code(TIME);
  assert.ok(time.includes("keptFormatter(OFFSET_FORMATTERS, ianaZone, () => new Intl.DateTimeFormat('en-US', {\n    timeZone: ianaZone,\n    year: 'numeric', month: '2-digit', day: '2-digit',\n    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,\n  })).formatToParts(instant);"), 'the offset’s, with seconds');
  assert.ok(time.includes("keptFormatter(WALL_CLOCK_FORMATTERS, targetZone, () => new Intl.DateTimeFormat('en-US', {\n    timeZone: targetZone,\n    year: 'numeric', month: '2-digit', day: '2-digit',\n    hour: '2-digit', minute: '2-digit', hour12: false,\n  })).formatToParts(instant);"), 'the wall clock’s, without');
  assert.ok(code(HELPERS).includes("const formatter = keptFormatter(OFFSET_FORMATTERS, timezone, () => new Intl.DateTimeFormat('en-US', {\n    timeZone: timezone,\n    year: 'numeric',\n    month: '2-digit',\n    day: '2-digit',\n    hour: '2-digit',\n    minute: '2-digit',\n    second: '2-digit',\n    hour12: false,\n  }));"), 'rruleHelpers’ own, with seconds');
});

// ── T2 · THE EXPANSIONS ──────────────────────────────────────────────────────

test('T2 expandBetween and expandForward across a clock change — a made-up daily rule at 01:30 in America/Los_Angeles, March 2027 — give the same instants twice in a row, equal to the reference’s', () => {
  const ZONE = 'America/Los_Angeles';
  const RULE = 'FREQ=DAILY;BYHOUR=1;BYMINUTE=30;BYSECOND=0';
  const FROM = new Date('2027-03-10T00:00:00.000Z');
  const TO = new Date('2027-03-18T23:59:59.000Z');
  const days = Array.from({ length: 10 }, (_, i) => shiftDay('2027-03-10', i));
  const at = (list: readonly string[]): string[] => list.map((d) => refZonedToInstant(d, '01:30', ZONE));
  // The change is crossed: 01:30 PST is 09:30 UTC, 01:30 PDT 08:30 UTC.
  assert.deepEqual([at(['2027-03-13'])[0], at(['2027-03-15'])[0]], ['2027-03-13T09:30:00.000Z', '2027-03-15T08:30:00.000Z']);
  const runs: ReadonlyArray<readonly [string, () => Date[], string[]]> = [
    ['expandBetween', () => expandBetween(RULE, ZONE, FROM, TO, []), at(days.slice(0, 9))],
    ['expandBetween — a removed day and an end', () => expandBetween(RULE, ZONE, FROM, TO, ['2027-03-16'], undefined, '2027-03-17'), at(days.slice(0, 8).filter((d) => d !== '2027-03-16'))],
    ['expandForward', () => expandForward(RULE, ZONE, FROM, 9, []), at(days.slice(0, 9))],
    ['expandForward — a removed day', () => expandForward(RULE, ZONE, FROM, 9, ['2027-03-16']), at(days.filter((d) => d !== '2027-03-16'))],
  ];
  for (const [name, run, want] of runs) {
    const first = iso(run());
    const second = iso(run());
    assert.deepEqual(first, want, `${name}: the reference’s instants`);
    assert.deepEqual(second, first, `${name}: the same, twice in a row`);
  }
});

// ── T3 · BUILT ONCE ──────────────────────────────────────────────────────────

test('T3 built once: 50 instantToZoned calls in a zone no other test of this file reads build 1; 50 zonedToInstant calls there build 1 — its own map; a 400-day daily expandBetween in a fresh zone builds one a map it reads, and the same expansion again builds 0', () => {
  const ZONE = 'America/Cuiaba'; // T3's alone
  const start = Date.parse('2027-05-03T15:45:00.000Z');
  assert.equal(builds(() => { for (let i = 0; i < 50; i += 1) instantToZoned(new Date(start + i * 3_600_000), ZONE); }), 1, 'the wall clock’s map: the first call builds, the other 49 take it');
  assert.equal(builds(() => { for (let i = 0; i < 50; i += 1) zonedToInstant('2027-05-03', halfHours[i % 48], ZONE); }), 1, 'the offset’s own map — the wall clock’s formatter is not the offset’s');
  assert.equal(builds(() => { instantToZoned(new Date(start), ZONE); zonedToInstant('2027-05-04', '06:00', ZONE); }), 0, 'both kept');
  // A year and five weeks, every day at 09:00 — a removed day and an end, so both maps are read.
  const FRESH = 'Atlantic/Azores'; // T3's alone
  const year = (): Date[] => expandBetween('FREQ=DAILY;BYHOUR=9;BYMINUTE=0;BYSECOND=0', FRESH, new Date('2027-01-01T00:00:00.000Z'), new Date('2028-02-04T23:59:59.000Z'), ['2027-06-15'], undefined, '2028-02-04');
  let first: Date[] = [];
  let again: Date[] = [];
  assert.equal(builds(() => { first = year(); }), 2, 'one a map: rruleHelpers’ offset map and lib/time’s wall clock (the removed day and the end are read in the zone)');
  assert.equal(first.length, 400 - 1, '400 days, one removed');
  assert.equal(builds(() => { again = year(); }), 0, 'the same expansion again builds none');
  assert.deepEqual(iso(again), iso(first));
});

// ── T4 · A RECURRING "+ EXPENSE" READ ────────────────────────────────────────

test('T4 a recurring daily "+ expense" read (expenseInput, a made-up row with COVERS) builds no formatter once its zone is kept — its first read one a map, every read after none, the answer the same', () => {
  const ZONE = 'Europe/Lisbon'; // T4's alone
  const NOW = new Date('2027-03-29T09:00:00.000Z');
  /** Breakfast at Quay Bakery, 07:30 to 08:00, every day within its COVERS — $70.00 their total, ten days, $7.00 a day. */
  const BAKERY: ExpenseDraft = { ...EMPTY_EXPENSE, day: '2027-04-05', time: '07:30', end: '08:00', name: 'Quay Bakery', amount: '70.00', coa: '6150', book: 'P', recurring: 'recurring', frequency: 'FREQ=DAILY', coversFrom: '2027-04-05', coversTo: '2027-04-14' };
  let first: ReturnType<typeof expenseInput> | null = null;
  let again: ReturnType<typeof expenseInput> | null = null;
  assert.equal(builds(() => { first = expenseInput(BAKERY, ZONE, NOW); }), 3, 'its first read: one a map — lib/time’s offset and wall clock, rruleHelpers’ offset');
  for (let i = 0; i < 3; i += 1) assert.equal(builds(() => { again = expenseInput(BAKERY, ZONE, NOW); }), 0, 'once its zone is kept, a read builds none');
  const said = first as ReturnType<typeof expenseInput> | null;
  if (said === null || !said.ok) return assert.fail('the row was refused');
  assert.deepEqual([said.value.amount, said.value.until, said.value.share, said.value.rule], ['7.00', '2027-04-14', { total: 7000, days: 10, each: 700 }, 'FREQ=DAILY;BYHOUR=7;BYMINUTE=30;BYSECOND=0']);
  assert.deepEqual(again, first, 'the same answer');
});

// ── T5 · ANOTHER SPELLING ────────────────────────────────────────────────────

test('T5 another spelling — another letter case, or a link Intl reads by another name — gives the same answers and is never kept: two calls build two', () => {
  const pairs: ReadonlyArray<readonly [string, string]> = [['europe/london', 'Europe/London'], ['Asia/Ho_Chi_Minh', 'Asia/Saigon']];
  const RULE = 'FREQ=DAILY;BYHOUR=1;BYMINUTE=30;BYSECOND=0';
  const oneDay = (zone: string): Date[] => expandBetween(RULE, zone, new Date('2027-03-28T00:00:00.000Z'), new Date('2027-03-28T23:59:59.000Z'), []);
  for (const [spelled, named] of pairs) {
    assert.notEqual(new RealFormat('en-US', { timeZone: spelled }).resolvedOptions().timeZone, spelled, `Intl names ${spelled} another way`);
    assert.equal(new RealFormat('en-US', { timeZone: named }).resolvedOptions().timeZone, named, `${named} is Intl's own name`);
    // The same answers as Intl's own name and the reference, on either side of the European change.
    for (const day of ['2027-03-27', '2027-03-29']) {
      for (const clock of ['00:30', '12:00', '23:30']) {
        assert.equal(zonedToInstant(day, clock, spelled).toISOString(), refZonedToInstant(day, clock, named), `zonedToInstant ${day} ${clock} ${spelled}`);
        assert.equal(zonedToInstant(day, clock, spelled).toISOString(), zonedToInstant(day, clock, named).toISOString());
        const instant = new Date(`${day}T${clock}:00.000Z`);
        assert.deepEqual(instantToZoned(instant, spelled), refInstantToZoned(instant, named), `instantToZoned ${instant.toISOString()} ${spelled}`);
        assert.deepEqual(instantToZoned(instant, spelled), instantToZoned(instant, named));
      }
    }
    assert.deepEqual(iso(oneDay(spelled)), iso(oneDay(named)), `expandBetween ${spelled}`);
    // Never kept — each call builds, as every call did before this rule.
    const instant = new Date('2027-03-29T12:00:00.000Z');
    assert.equal(builds(() => { instantToZoned(instant, spelled); instantToZoned(instant, spelled); }), 2, `instantToZoned ${spelled}`);
    assert.equal(builds(() => { zonedToInstant('2027-03-29', '12:00', spelled); zonedToInstant('2027-03-29', '12:00', spelled); }), 2, `zonedToInstant ${spelled}`);
    assert.equal(builds(() => { oneDay(spelled); oneDay(spelled); }), 2, `expandBetween ${spelled} — one occurrence a call`);
    // Intl's own name is kept.
    assert.equal(builds(() => { instantToZoned(instant, named); zonedToInstant('2027-03-29', '12:00', named); oneDay(named); }), 0, `${named} kept`);
  }
});

// ── T6 · A ZONE INTL REFUSES ─────────────────────────────────────────────────

test('T6 a zone Intl refuses throws its RangeError on every call and keeps nothing; \'\' is still refused in assertZone’s words, before any formatter is built', () => {
  const NOWHERE = 'Mars/Olympus_Mons';
  const instant = new Date('2027-01-04T10:00:00.000Z');
  const RULE = 'FREQ=DAILY;BYHOUR=10;BYMINUTE=0;BYSECOND=0';
  const window = (zone: string): Date[] => expandBetween(RULE, zone, new Date('2027-01-04T00:00:00.000Z'), new Date('2027-01-05T23:59:59.000Z'), []);
  const refused = { name: 'RangeError', message: /Mars\/Olympus_Mons/ };
  const calls: ReadonlyArray<readonly [string, () => unknown]> = [
    ['instantToZoned', () => instantToZoned(instant, NOWHERE)],
    ['zonedToInstant', () => zonedToInstant('2027-01-04', '10:00', NOWHERE)],
    ['expandBetween', () => window(NOWHERE)],
  ];
  for (const [name, call] of calls) {
    assert.equal(builds(() => { assert.throws(call, refused); assert.throws(call, refused); assert.throws(call, refused); }), 3, `${name}: each call builds again — nothing kept`);
  }
  // '' and a blank: assertZone's words, every call, before any formatter.
  for (const zone of ['', '   ']) {
    const words = { name: 'Error', message: `lib/time: ianaZone must be a non-empty IANA name, got ${JSON.stringify(zone)}` };
    assert.equal(builds(() => {
      assert.throws(() => instantToZoned(instant, zone), words);
      assert.throws(() => zonedToInstant('2027-01-04', '10:00', zone), words);
      assert.throws(() => instantToZoned(instant, zone), words);
    }), 0, `${JSON.stringify(zone)} refused before any formatter`);
  }
  // rruleHelpers reads no zone of its own: '' is Intl's RangeError there, every call, as it was.
  assert.equal(builds(() => { assert.throws(() => window(''), { name: 'RangeError' }); assert.throws(() => window(''), { name: 'RangeError' }); }), 2);
  // After the refusals, a zone Intl names is read and kept as before.
  const PAGO = 'Pacific/Pago_Pago'; // T6's alone
  assert.equal(builds(() => { assert.deepEqual(instantToZoned(instant, PAGO), refInstantToZoned(instant, PAGO)); assert.deepEqual(instantToZoned(instant, PAGO), refInstantToZoned(instant, PAGO)); }), 1);
});
