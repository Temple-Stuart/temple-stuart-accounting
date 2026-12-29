/**
 * EVENTGUESTS-01 (2026-12-24) — WHO IS GOING, A PICTURE AND A NAME: what one account is shown of another at an event, and to whom.
 *
 * What one account is handed of another at an event is said in one pure file (src/lib/operations/eventPeople.ts), filled by one read
 * (eventPeopleRead.ts) and answered by three routes: who is going, to anyone signed in, while a trip page hands the event and it is ahead;
 * who answered, to its host alone; and a guest's picture, fetched by the server and handed as bytes. The card (LivePlaces.tsx) draws who is
 * going under its going line once its join button has held the visitor's own answer; the opened event's box on /calendar (TimeRowBox.tsx)
 * draws who answered under its invite.
 *   G1 THE NAME · G2 THE PICTURE'S ADDRESS · G3 THE HOST'S ORDER AND WORDS · G4 WHO IS GOING · G5 THE HOST'S LIST · G6 WHOSE PICTURE ·
 *   G7 THE THREE ROUTES · G8 NOTHING ELSE LEAVES · G9 THE CARD'S LINE · G10 THE BUTTON SAYS WHEN · G11 THE CARD · G12 THE OPENED EVENT ·
 *   G13 THE PRIVACY LINE, THE LAW AND THE LOOK.
 *
 * The read and the three routes are RUN from their own source over hand-made rows, every module they import handed in and no other
 * (host02.test.ts's way): the client is a stand-in that keeps every query it is asked, hands the columns a select names and no other, and
 * hands a list in no order it was not asked for; the limiter is the app's own, over that client; next's NextResponse and the app's
 * failClosedResponse are the real ones, so a status, a header and a body are read as a browser reads them. The components are run as React
 * runs them, as far as these need (eventRsvp01.test.ts mounted, grown), over a stand-in fetch, and drawn on the server.
 * No database, and no request leaves the process. Every person, address, picture, event, note and id here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { inspect } from 'node:util';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextResponse } from 'next/server';
import ts from 'typescript';
import { code, comments } from '../sourceText';
import { specsOf } from './importReader';
import { FLIGHT, OWNER, STAY, TYPED, standIn, tablesOf, type Plan } from './liveStopFixture';
import { utcDay } from '../budget/reportInputs';
import { failClosedResponse } from '../http/failClosedResponse';
import { timeTileId, timeTileRowOf, type TimeTileRow } from '../hub/mapTimeRows';
import * as joinWords from '../liveJoinWords';
import { liveJoinsOf, liveStopsOf, type LiveStop, type LiveStopsAnswer } from '../liveStops';
import { liveStopsAround } from '../liveStopWords';
import * as people from '../operations/eventPeople';
import {
  GUEST_WORD, PEOPLE_SHOWN, PICTURE_HOSTS, PICTURE_LIMIT, PICTURE_LIMIT_WORDS, PICTURE_MAX_BYTES, PICTURE_ROUTE, PICTURE_TYPES, PICTURE_WAIT_MS, STANDING_WORDS,
  hostListOf, isGoing, personNameOf, personOf, pictureSourceOf, type EventFace, type EventGuest, type EventPerson,
} from '../operations/eventPeople';
import * as guestMoves from '../operations/guestMoves';
import * as hostedRules from '../operations/hostedEvents';
import { GUEST_STATUSES, fullOf, goingOf, hostPersonalWords, spotsLeftOf, type GuestStatus } from '../operations/hostedEvents';
import { BOOK_WORDS, type BookWord } from '../operations/ledger';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import { isValidUuid } from '../operations/parseUuid';
import * as planVendor from '../operations/planVendor';
import { STATE } from '@/components/hub/CalendarDayStory';
import { labelClass } from '@/components/hub/EventDetailPanel';
import TimeGuests, { GUESTS_FAILED_WORDS, TimeGuestsDrawn, guestsReadOf } from '@/components/hub/TimeGuests';
import TimeRowBox from '@/components/hub/TimeRowBox';
import PersonBubble from '@/components/shared/PersonBubble';
import LiveJoinButton, { LiveJoinDrawn } from '@/components/trip/LiveJoinButton';
import LivePeople, { LivePeopleDrawn, PEOPLE_FAILED_WORDS, peopleReadOf, type PeopleAnswer } from '@/components/trip/LivePeople';
import LivePlaces from '@/components/trip/LivePlaces';
import LiveStopView from '@/components/trip/LiveStopView';

Object.assign(globalThis, { React });

const RULES = 'src/lib/operations/eventPeople.ts';
const READ = 'src/lib/operations/eventPeopleRead.ts';
const LIMITER = 'src/lib/rateLimit.ts';
const HOSTED_EVENTS = 'src/app/api/operations/hosted-events';
const ROUTES = { people: `${HOSTED_EVENTS}/people/route.ts`, answers: `${HOSTED_EVENTS}/answers/route.ts`, picture: `${HOSTED_EVENTS}/people/picture/route.ts` } as const;
type Which = keyof typeof ROUTES;
const PLACES = 'src/components/trip/LivePlaces.tsx';
const BOX = 'src/components/hub/TimeRowBox.tsx';
const PRIVACY = 'src/app/privacy/page.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const GLOBALS = 'src/app/globals.css';
/** The three addresses, as a browser asks them — and the guests' route, the button's own. */
const PEOPLE_AT = '/api/operations/hosted-events/people';
const ANSWERS_AT = '/api/operations/hosted-events/answers';
const GUESTS_AT = '/api/operations/hosted-events/guests';

type Row = Record<string, unknown>;
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const one = <T>(items: readonly T[], what: string): T => { assert.equal(items.length, 1, `one ${what}`); return items[0]; };
/** Let every pending answer land — a route's awaits, a stand-in host's body and a component's own. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((go) => setImmediate(go)); };

// ── THE MADE-UP PEOPLE ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** An account: its row of users, and what next-auth's own User holds of it — `image` left out, it never signed in through Google or GitHub. */
interface Account { readonly id: string; readonly name: string; readonly email: string; readonly image?: string | null }
const JUNO: Account = { id: 'account-quince-lane', name: 'Juno Hartwell', email: 'ember.marsh@larkpost.example', image: 'https://lh3.googleusercontent.com/a/kept-one=s96-c' };
const WREN: Account = { id: 'account-fennel-hill', name: 'Wren Abbott', email: 'saffron.tide@larkpost.example', image: 'https://lh5.googleusercontent.com/a/kept-two=s96-c' };
const TOM: Account = { id: 'account-sorrel-yard', name: 'Tom Keller (he/him)', email: 'thistle.quay@reedmail.example' };
const INES: Account = { id: 'account-yarrow-mews', name: 'Inés Duarte Villalobos', email: 'juniper.kiln@reedmail.example', image: 'https://avatars.githubusercontent.com/u/kept-three?v=4' };
const BRAM: Account = { id: 'account-myrtle-close', name: 'Bram Okonkwo', email: 'heather.wharf@reedmail.example', image: null };
const CLEO: Account = { id: 'account-lovage-row', name: 'Cleo Marchetti', email: 'clover.sluice@larkpost.example', image: 'https://pictures.reedmail.example/kept-four.png' };
/** Stored under the front of its address: the sign-in gave no name. */
const NAMELESS: Account = { id: 'account-nettle-walk', name: 'drift.otter', email: 'drift.otter@reedmail.example', image: 'https://lh6.googleusercontent.com/a/kept-five=s96-c' };
/** Whose name is an address. */
const ADDRESSED: Account = { id: 'account-tansy-court', name: 'pebble.fern@reedmail.example', email: 'gorse.mill@reedmail.example' };
const LIOR: Account = { id: 'account-hyssop-end', name: 'Lior Szymborska', email: 'willow.lock@larkpost.example', image: 'https://lh4.googleusercontent.com/a/kept-six=s96-c' };
const PAX: Account = { id: 'account-mullein-rise', name: 'Pax Whitlock', email: 'poplar.weir@larkpost.example' };
const SORA: Account = { id: 'account-borage-view', name: 'Sora Lindqvist', email: 'rowan.jetty@reedmail.example', image: 'https://avatars.githubusercontent.com/u/kept-seven?v=4' };
const UMI: Account = { id: 'account-comfrey-walk', name: 'Umi Castellanos', email: 'bramble.ferry@larkpost.example' };
const ACCOUNTS: readonly Account[] = [JUNO, WREN, TOM, INES, BRAM, CLEO, NAMELESS, ADDRESSED, LIOR, PAX, SORA, UMI];

const eventId = (n: number): string => `0e1e2e3e-0000-4000-8000-${String(n).padStart(12, '0')}`;
const rowId = (n: number): string => `0f1f2f3f-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** An event ahead of the routes' own clock, one that happened, one of another host's — and an id no event holds. */
const EV = { ahead: eventId(11), past: eventId(12), theirs: eventId(13), none: eventId(99) } as const;
/** The read's clock, a made-up one — the routes read their own, so the two instants stand years to either side of it. */
const NOW = new Date('2031-05-01T09:00:00.000Z');
const LATER = '2093-05-06T18:00:00.000Z';
const EARLIER = '2019-05-06T18:00:00.000Z';
const NOTE = 'Made-up note: happy to carry the lanterns';
const INVITE = 'Paper boats at the made-up canal';

/** An event's row, every column the rules read and its host. */
const eventRow = (id: string, host: Account, instant: string, over: Row = {}): Row => ({ id, user_id: host.id, routine_id: null, step_id: `line-of-${id}`, occurrence_at: new Date(instant), mode: 'rsvp', spots: 12, rsvp_by: null, invite: INVITE, ...over });
/** A guest's row: the n-th, answered at the minute handed. */
const guestRow = (n: number, event: string, who: Account, status: string, minute = n): Row => ({ id: rowId(n), event_id: event, user_id: who.id, status, note: status === 'applied' ? NOTE : null, created_at: new Date(Date.UTC(2030, 0, 1, 9, minute)) });

// ── THE STAND-IN CLIENT ──────────────────────────────────────────────────────────────────────────────────────────────────────

interface World {
  /** Who asks: their verified address, or null — signed out. */
  readonly email: string | null;
  readonly accounts: readonly Account[];
  readonly events: readonly Row[];
  readonly guests: readonly Row[];
  /** The events a trip page hands. */
  readonly handed: readonly string[];
  /** The limiter's counts, by key. */
  readonly hits: Map<string, number>;
  /** The query that fails, by table and method. */
  readonly fault: string | null;
  /** Everything asked, in order: the call, and what it asked. */
  readonly asked: { readonly call: string; readonly args: Row }[];
}
const worldOf = (over: Partial<World> = {}): World => ({ email: null, accounts: ACCOUNTS, events: [], guests: [], handed: [], hits: new Map(), fault: null, asked: [], ...over });
const callsOf = (world: World): string[] => world.asked.map(({ call }) => call);
/** The two reads of an account made for somebody else — the caller's own row, by their address, is no such read. */
const accountReads = (world: World): string[] => callsOf(world).filter((call) => call === 'users.findMany' || call.startsWith('user.'));
const FAULT_WORDS = 'made-up fault: the pool at db.reedmail.example dropped saffron.tide@larkpost.example';
/** A query asked: kept — and thrown when it is the one that fails, in words no answer may hold. */
const ask = (world: World, call: string, args: Row = {}): void => {
  world.asked.push({ call, args });
  if (world.fault === call) throw new Error(FAULT_WORDS);
};

/** Does a row hold a `where`: each column it names the row's — a condition handed undefined is none, as the client reads it. */
const holds = (row: Row, where: Row): boolean => Object.entries(where).every(([column, asked]) => {
  if (asked === undefined) return true;
  assert.ok(Object.hasOwn(row, column), `the table has a column ${column}`);
  return typeof asked === 'object' && asked !== null && Array.isArray((asked as Row).in) ? ((asked as { in: unknown[] }).in).includes(row[column]) : row[column] === asked;
});
const before = (a: unknown, b: unknown): number => { const [x, y] = [a, b].map((v) => (v instanceof Date ? v.getTime() : String(v))); return x < y ? -1 : x > y ? 1 : 0; };
/** A list in the order asked — and, asked in none, in the reverse of the table's: a database promises no order it was not asked for. */
const ordered = (rows: readonly Row[], orderBy: readonly Row[] | undefined): Row[] => {
  if (orderBy === undefined) return [...rows].reverse();
  return [...rows].reverse().sort((a, b) => orderBy.reduce((so, by) => { const [column, way] = Object.entries(by)[0]; return so !== 0 ? so : way === 'asc' ? before(a[column], b[column]) : before(b[column], a[column]); }, 0));
};
/** A row as a select hands it: the columns it names, and no other. With no select, every column. */
const shown = (row: Row, select: Row | undefined): Row => (select === undefined ? { ...row } : Object.fromEntries(Object.entries(select).map(([column, asked]) => {
  assert.ok(Object.hasOwn(row, column), `the table has a column ${column}`);
  if (asked === true) return [column, row[column]];
  const { select: inner, orderBy } = asked as { select?: Row; orderBy?: readonly Row[] };
  const held = row[column];
  return [column, Array.isArray(held) ? ordered(held as Row[], orderBy).map((kid) => shown(kid, inner)) : shown(held as Row, inner)];
})));

function clientOver(world: World): Row {
  const table = (name: string, rows: () => readonly Row[]): Row => ({
    findFirst: async (args: { where: Row; select?: Row }) => { ask(world, `${name}.findFirst`, args); const found = rows().find((row) => holds(row, args.where)); return found === undefined ? null : shown(found, args.select); },
    findUnique: async (args: { where: Row; select?: Row }) => { ask(world, `${name}.findUnique`, args); const found = rows().find((row) => holds(row, args.where)); return found === undefined ? null : shown(found, args.select); },
    findMany: async (args: { where: Row; select?: Row; orderBy?: readonly Row[] }) => { ask(world, `${name}.findMany`, args); return ordered(rows().filter((row) => holds(row, args.where)), args.orderBy).map((row) => shown(row, args.select)); },
  });
  return {
    users: table('users', () => world.accounts.map(({ id, name, email }) => ({ id, name, email }))),
    user: table('user', () => world.accounts.filter(({ image }) => image !== undefined).map(({ email, image }) => ({ id: `sign-in-of-${email}`, name: null, email, image }))),
    operations_hosted_events: table('operations_hosted_events', () => world.events.map((event) => ({ ...event, guests: world.guests.filter((guest) => guest.event_id === event.id) }))),
    operations_event_guests: table('operations_event_guests', () => world.guests.map((guest) => ({ ...guest, event: one(world.events.filter((event) => event.id === guest.event_id), 'event of a guest') }))),
    rate_limit_hits: {
      upsert: async (args: { where: { rlKey_windowStart: { rlKey: string } } }) => {
        const { rlKey } = args.where.rlKey_windowStart;
        ask(world, 'rate_limit_hits.upsert', { rlKey });
        const hits = (world.hits.get(rlKey) ?? 0) + 1;
        world.hits.set(rlKey, hits);
        return { count: hits };
      },
    },
  };
}

// ── A FILE, RUN FROM ITS OWN SOURCE ──────────────────────────────────────────────────────────────────────────────────────────

const compiled = new Map<string, string>();
/** A file's exports, built from its own code: every module it imports handed in by name, and no other. */
function built(file: string, handed: Readonly<Record<string, unknown>>, source: string = code(file)): Row {
  const js = compiled.get(source) ?? ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  compiled.set(source, js);
  const exported: Row = {};
  new Function('require', 'exports', js)((name: string): unknown => {
    if (!Object.hasOwn(handed, name)) throw new Error(`eventGuests01: ${file} imports ${name} — not one of the ${Object.keys(handed).length} it is handed`);
    return handed[name];
  }, exported);
  return exported;
}

/** A made-up trip read as the pages read theirs (host05c.test.ts readAt): the sheet's span, the sheet's answer, the pure reader — read at noon on the stay's first day. */
const READ_AT = '2027-03-04T12:00:00.000Z';
const PADDLE: Plan = { id: 'paddle', kind: 'Dawn Paddle', account: '9960', day: '2027-03-04', start: '07:00', minutes: 60, dollars: 15 };
const CANOE: Plan = { id: 'canoe', kind: 'Canoe Trip', account: '9960', day: '2027-03-05', start: '10:00', minutes: 120, dollars: 20 };
const KITES: Plan = { id: 'kites', kind: 'Kite Flying', account: '9960', day: '2027-03-06', start: '11:00', minutes: 60, dollars: 0 };
const onPlan = (plan: Plan, spots: number | null, statuses: readonly GuestStatus[]): Row => ({ id: `ev-${plan.id}`, routine_id: null, step_id: `${plan.id}-line`, occurrence_at: new Date(`${plan.day}T${String(plan.start)}:00.000Z`), mode: 'rsvp', spots, rsvp_by: null, invite: null, guests: statuses.map((status) => ({ status })) });
const TRIP_EVENTS: readonly Row[] = [onPlan(PADDLE, 4, ['in', 'in', 'applied']), { ...onPlan(CANOE, 6, ['in', 'accepted', 'in', 'applied', 'out']), invite: INVITE }, onPlan(KITES, null, ['in'])];
async function tripRead(): Promise<{ readonly sheet: Awaited<ReturnType<typeof taskLedgerAnswerOf>>; readonly live: LiveStopsAnswer }> {
  const db = standIn({ ...tablesOf([FLIGHT, STAY, PADDLE, CANOE, KITES]), operations_hosted_events: TRIP_EVENTS });
  const today = utcDay(new Date(READ_AT));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the made-up sheet's span was refused: ${span.message}`);
  const sheet = await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(READ_AT));
  return { sheet, live: liveStopsOf(sheet.sheet, TYPED, { today, readAt: READ_AT }) };
}
const TRIP = tripRead();
/** The kept read's stops when a page hands these events and no other: the made-up trip's one stop, a row of it an event. */
async function stopsHanding(ids: readonly string[]): Promise<Pick<LiveStop, 'days' | 'costs'>[]> {
  const stop = one((await TRIP).live.stops, 'stop');
  const { day, item } = liveJoinsOf(stop)[0];
  const { host } = item.row;
  if (host === null) return assert.fail('a join holds an event');
  return ids.length === 0 ? [] : [{ costs: [], days: [{ ...day, rows: ids.map((id) => ({ ...item.row, host: { ...host, id } })) }] }];
}

interface TheRead {
  eventFaceOf(id: string, now: Date): Promise<EventFace | null>;
  eventAnswersOf(id: string, hostId: string): Promise<EventGuest[] | null>;
  guestPictureOf(id: string, callerId: string, now: Date): Promise<string | null>;
}
/** The one read, run over a world. */
function readOver(world: World): TheRead {
  const handed = {
    '@/lib/liveJoinWords': joinWords,
    '@/lib/liveStopsLoad': { loadLiveStops: async () => { ask(world, 'loadLiveStops'); return { stops: await stopsHanding(world.handed) }; } },
    '@/lib/prisma': { prisma: clientOver(world) },
    './eventPeople': people,
    './guestMoves': guestMoves,
    './hostedEvents': hostedRules,
  };
  assert.deepEqual(specsOf(code(READ), READ).sort(), ['@prisma/client', ...Object.keys(handed)].sort(), 'the read imports these, and the client’s types alone');
  return built(READ, handed) as unknown as TheRead;
}

// ── G1 · THE NAME ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('G1 THE NAME (RUN personNameOf, personOf): the first word, then the last later word that starts with a letter of any script, as one capital and a full stop; Guest for a blank name, a name that holds an "@" and a name that is exactly the front of its own address — compared as written — and for no fourth; the letter, the shown name’s first character as a capital, by the character', () => {
  const NAMES: readonly (readonly [name: string, email: string, shown: string, letter: string])[] = [
    ['Maya Rivers', 'ember.marsh@larkpost.example', 'Maya R.', 'M'],
    ['Ana Maria Lopez', 'saffron.tide@larkpost.example', 'Ana L.', 'A'],
    ['Tom Keller (he/him)', 'thistle.quay@reedmail.example', 'Tom K.', 'T'],
    ['Maya', 'juniper.kiln@reedmail.example', 'Maya', 'M'],
    // compared as written: Sam at sam@… is Sam; the front of another account's address is a name
    ['Sam', 'sam@reedmail.example', 'Sam', 'S'],
    ['Drift.Otter', 'drift.otter@reedmail.example', 'Drift.Otter', 'D'],
    ['drift.otter', 'ember.marsh@larkpost.example', 'drift.otter', 'D'],
    ['reedmail.example', 'gorse.mill@reedmail.example', 'reedmail.example', 'R'],
    // as many spaces as were typed; small letters: the first word as it is, the last initial and the letter capitals
    ['  Maya \t  Rivers  ', 'ember.marsh@larkpost.example', 'Maya R.', 'M'],
    ['wren abbott', 'saffron.tide@larkpost.example', 'wren A.', 'W'],
    // a later word that starts with no letter is passed over, the one before it read; with none that does, the first word alone
    ['Wren Abbott 3rd', 'saffron.tide@larkpost.example', 'Wren A.', 'W'],
    ['Wren Abbott — (she/her)', 'saffron.tide@larkpost.example', 'Wren A.', 'W'],
    ['Wren 3rd', 'saffron.tide@larkpost.example', 'Wren', 'W'],
    ['Wren (Abbott)', 'saffron.tide@larkpost.example', 'Wren', 'W'],
    ['Wren O’Malley', 'saffron.tide@larkpost.example', 'Wren O.', 'W'],
    // other scripts
    ['Ángel Ñíguez', 'gorse.mill@reedmail.example', 'Ángel Ñ.', 'Á'],
    ['Олег ильин', 'gorse.mill@reedmail.example', 'Олег И.', 'О'],
    ['田中 太郎', 'gorse.mill@reedmail.example', '田中 太.', '田'],
    ['ليلى حداد', 'gorse.mill@reedmail.example', 'ليلى ح.', 'ل'],
    // characters of two units, each whole: small Deseret letters and their capitals, and a picture before a name
    ['\u{10428}\u{10429} \u{1042A}\u{1042B}', 'gorse.mill@reedmail.example', '\u{10428}\u{10429} \u{10402}.', '\u{10400}'],
    ['\u{1F98A} Wren Abbott', 'saffron.tide@larkpost.example', '\u{1F98A} A.', '\u{1F98A}'],
    ['Wren Abbott \u{1F98A}', 'saffron.tide@larkpost.example', 'Wren A.', 'W'],
    // the three that read Guest: blank; an "@" anywhere in it; exactly the front of its own address
    ['', 'ember.marsh@larkpost.example', 'Guest', 'G'],
    ['  \t ', 'ember.marsh@larkpost.example', 'Guest', 'G'],
    ['pebble.fern@reedmail.example', 'gorse.mill@reedmail.example', 'Guest', 'G'],
    ['Wren @ the quay', 'saffron.tide@larkpost.example', 'Guest', 'G'],
    ['drift.otter', 'drift.otter@reedmail.example', 'Guest', 'G'],
  ];
  assert.equal(GUEST_WORD, 'Guest');
  for (const [name, email, shownName, letter] of NAMES) {
    assert.equal(personNameOf({ name, email }), shownName, `${JSON.stringify(name)} at ${email}`);
    assert.deepEqual(personOf(rowId(1), { name, email, image: null }), { id: rowId(1), name: shownName, letter, picture: null }, `${JSON.stringify(name)}: the person handed`);
    assert.equal([...letter].length, 1, 'one character, never half of one');
  }
  // the rules file stands on goingOf and the guest's status alone
  assert.deepEqual(specsOf(code(RULES), RULES), ['./hostedEvents']);
  assert.match(code(RULES), /^import \{ goingOf, type GuestStatus \} from '\.\/hostedEvents';$/m);
  for (const word of ['Date', 'prisma', 'fetch(', 'process.']) assert.equal(count(code(RULES), word), 0, `no ${word} in the rules`);
});

// ── G2 · THE PICTURE'S ADDRESS ───────────────────────────────────────────────────────────────────────────────────────────────

test('G2 THE PICTURE’S ADDRESS (RUN pictureSourceOf, personOf): each of the five hosts taken over https; http, a port, a user, a password, a look-alike host, an address inside a network, data:, javascript: and no address at all each refused; what is handed is this app’s own address, the guest row’s id in it, and only when there is a picture to fetch', () => {
  assert.deepEqual([...PICTURE_HOSTS], ['lh3.googleusercontent.com', 'lh4.googleusercontent.com', 'lh5.googleusercontent.com', 'lh6.googleusercontent.com', 'avatars.githubusercontent.com']);
  assert.deepEqual([...PICTURE_TYPES], ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], 'never a drawing in code');
  assert.deepEqual([PICTURE_ROUTE, PICTURE_MAX_BYTES, PICTURE_WAIT_MS], ['/api/operations/hosted-events/people/picture', 1_000_000, 5_000]);
  assert.deepEqual(PICTURE_LIMIT, { limit: 300, windowSeconds: 3600 });
  assert.equal(PICTURE_LIMIT_WORDS, 'at most 300 pictures in 60 minutes — try again later');
  const own = `${PICTURE_ROUTE}?guest=${rowId(7)}`;
  const handed = (image: string | null): string | null => personOf(rowId(7), { name: 'Maya Rivers', email: 'ember.marsh@larkpost.example', image }).picture;
  for (const host of PICTURE_HOSTS) {
    const kept = `https://${host}/a/kept-one=s96-c?v=4`;
    assert.equal(pictureSourceOf(kept), kept, `${host}: taken`);
    assert.equal(handed(kept), own, `${host}: handed as this app’s own address`);
  }
  const REFUSED: readonly (string | null)[] = [
    null, '', '   ', 'not an address', '/a/kept-one', '//lh3.googleusercontent.com/a/kept-one', 'https://',
    'http://lh3.googleusercontent.com/a/kept-one', 'ftp://lh3.googleusercontent.com/a/kept-one',
    'https://lh3.googleusercontent.com:8443/a/kept-one', 'https://avatars.githubusercontent.com:80/u/kept-three',
    'https://ember@lh3.googleusercontent.com/a/kept-one', 'https://ember:marsh@lh3.googleusercontent.com/a/kept-one', 'https://:marsh@lh3.googleusercontent.com/a/kept-one',
    'https://lh3.googleusercontent.com.reedmail.example/a', 'https://lh3.googleusercontent.com@reedmail.example/a', 'https://lh3-googleusercontent.com/a', 'https://xlh3.googleusercontent.com/a',
    'https://lh7.googleusercontent.com/a', 'https://googleusercontent.com/a', 'https://lh3.googleusercontent.com./a', 'https://raw.githubusercontent.com/a', 'https://pictures.reedmail.example/kept-four.png',
    'https://127.0.0.1/a', 'https://localhost/a', 'https://10.0.0.8/a', 'https://169.254.169.254/latest/meta-data', 'https://[::1]/a',
    'data:image/png;base64,iVBORw0KGgo=', 'javascript:alert(1)', 'file:///etc/hosts', 'blob:https://lh3.googleusercontent.com/kept-one',
  ];
  for (const image of REFUSED) {
    assert.equal(pictureSourceOf(image), null, `${String(image)}: refused`);
    assert.equal(handed(image), null, `${String(image)}: no picture handed`);
  }
  assert.equal(personOf('a row/№ 7&b', { name: 'Maya', email: 'ember.marsh@larkpost.example', image: `https://${PICTURE_HOSTS[0]}/a` }).picture, `${PICTURE_ROUTE}?guest=${encodeURIComponent('a row/№ 7&b')}`, 'the id, encoded');
  assert.deepEqual(Object.keys(personOf(rowId(7), { name: 'Maya', email: 'ember.marsh@larkpost.example', image: null })).sort(), ['id', 'letter', 'name', 'picture'], 'a person’s four, and no fifth');
});

// ── G3 · THE HOST'S ORDER AND WORDS ──────────────────────────────────────────────────────────────────────────────────────────

test('G3 THE HOST’S ORDER AND WORDS (RUN hostListOf, isGoing): who asked first, then in and accepted together, then declined, then out, each in the order handed, in a new list; in, in, asked, declined, out; going is goingOf’s own count of the one', () => {
  assert.deepEqual(STANDING_WORDS, { in: 'in', accepted: 'in', applied: 'asked', declined: 'declined', out: 'out' });
  assert.deepEqual(Object.keys(STANDING_WORDS).sort(), [...GUEST_STATUSES].sort(), 'a word for each of the five');
  const answered = (['out', 'in', 'declined', 'accepted', 'applied', 'in', 'out', 'applied', 'accepted', 'declined'] as const).map((status, n) => ({ n, status }));
  const asHanded = [...answered];
  assert.deepEqual(hostListOf(answered).map(({ n, status }) => `${status} ${n}`), ['applied 4', 'applied 7', 'in 1', 'accepted 3', 'in 5', 'accepted 8', 'declined 2', 'declined 9', 'out 0', 'out 6']);
  assert.deepEqual(answered, asHanded, 'the list handed in is left as it was');
  for (const status of GUEST_STATUSES) assert.equal(isGoing({ status }), goingOf([{ status }]) === 1, `${status}: goingOf’s own count`);
  assert.deepEqual(GUEST_STATUSES.filter((status) => isGoing({ status })), ['in', 'accepted']);
  assert.equal(PEOPLE_SHOWN, 8);
});

// ── G4 · WHO IS GOING ────────────────────────────────────────────────────────────────────────────────────────────────────────

const EVENT_COLUMNS = { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true };
const GUEST_COLUMNS = { id: true, user_id: true, status: true, note: true };
const WITH_GUESTS = { ...EVENT_COLUMNS, guests: { select: GUEST_COLUMNS, orderBy: [{ created_at: 'asc' }, { id: 'asc' }] } };
/** The two reads of the accounts, as they are asked for these people and no other — the addresses in the order the first read handed the rows. */
const readsOf = (who: readonly Account[]): { call: string; args: Row }[] => [
  { call: 'users.findMany', args: { where: { id: { in: who.map(({ id }) => id) } }, select: { id: true, name: true, email: true } } },
  { call: 'user.findMany', args: { where: { email: { in: ACCOUNTS.filter((account) => who.includes(account)).reverse().map(({ email }) => email) } }, select: { email: true, image: true } } },
];
const pictureOf = (n: number): string => `${PICTURE_ROUTE}?guest=${rowId(n)}`;
/** An event ahead, on a page, and its guests: the third row answered first, and two at one minute — by their rows' ids. */
const MIXED: readonly Row[] = [
  guestRow(1, EV.ahead, WREN, 'in', 40), guestRow(2, EV.ahead, INES, 'applied', 10), guestRow(3, EV.ahead, TOM, 'accepted', 5),
  guestRow(4, EV.ahead, BRAM, 'declined', 20), guestRow(5, EV.ahead, CLEO, 'out', 25), guestRow(7, EV.ahead, LIOR, 'in', 30), guestRow(6, EV.ahead, NAMELESS, 'accepted', 30),
];
const aheadWorld = (over: Partial<World> = {}): World => worldOf({ events: [eventRow(EV.ahead, JUNO, LATER)], guests: MIXED, handed: [EV.ahead], ...over });

test('G4 WHO IS GOING (RUN eventFaceOf from its own source): in and accepted, in the order they answered, each by their own account and picture; the words the page’s own rule for every count and spots; the queries, exact, and only the accounts of those drawn; eleven going, eight and three more; nobody; null off every page, past, at the instant it starts and with no event — nothing of an account read; an account that is not there and a status outside the five thrown by name', async () => {
  const world = aheadWorld();
  const face = await readOver(world).eventFaceOf(EV.ahead, NOW);
  assert.deepEqual(face, {
    words: '4 of 12 · 8 left',
    people: [
      { id: rowId(3), name: 'Tom K.', letter: 'T', picture: null },
      { id: rowId(6), name: 'Guest', letter: 'G', picture: pictureOf(6) },
      { id: rowId(7), name: 'Lior S.', letter: 'L', picture: pictureOf(7) },
      { id: rowId(1), name: 'Wren A.', letter: 'W', picture: pictureOf(1) },
    ],
    more: 0,
  });
  assert.deepEqual(world.asked, [
    { call: 'loadLiveStops', args: {} },
    { call: 'operations_hosted_events.findFirst', args: { where: { id: EV.ahead }, select: WITH_GUESTS } },
    ...readsOf([TOM, NAMELESS, LIOR, WREN]),
  ], 'the page asked first, then the event with its guests, then the accounts of those drawn and no other');
  // the words: the page's own rule, for every count and spots
  const WORDS: readonly (readonly [spots: number | null, going: number, words: string])[] = [
    [null, 0, 'No one yet'], [null, 1, '1'], [null, 3, '3'], [3, 0, 'No one yet · 3 left'], [4, 1, '1 of 4 · 3 left'], [4, 3, '3 of 4 · 1 left'], [3, 3, 'Full · 3 of 3'], [1, 2, 'Full · 2 of 1'], [0, 0, 'Full · 0 of 0'],
  ];
  for (const [spots, going, words] of WORDS) {
    const guests = [...[WREN, TOM, LIOR].slice(0, going).map((who, n) => guestRow(n + 1, EV.ahead, who, n === 1 ? 'accepted' : 'in')), guestRow(8, EV.ahead, INES, 'applied'), guestRow(9, EV.ahead, BRAM, 'out')];
    const said = await readOver(aheadWorld({ events: [eventRow(EV.ahead, JUNO, LATER, { spots })], guests })).eventFaceOf(EV.ahead, NOW);
    assert.equal(said?.words, words, `${going} going of ${String(spots)}`);
    assert.equal(said?.words, joinWords.liveJoinGoingWords({ spots, going, spotsLeft: spotsLeftOf(spots, going), full: fullOf(spots, going) }), 'the page’s own rule');
    assert.equal(said?.people.length, going);
  }
  // eleven going, three who are not among the first to answer: the first eight of those going, and three more — no other account read
  const others = (['applied', 'declined', 'out'] as const).map((status, n) => ({ status, minute: 2 * n, who: { ...PAX, id: `account-made-up-${status}`, email: `${status}.fen@reedmail.example` } }));
  const eleven = aheadWorld({
    accounts: [...ACCOUNTS, ...others.map(({ who }) => who)],
    guests: [...ACCOUNTS.slice(1).map((who, n) => guestRow(n + 1, EV.ahead, who, n % 2 === 0 ? 'in' : 'accepted')).reverse(), ...others.map(({ status, minute, who }, n) => guestRow(n + 12, EV.ahead, who, status, minute))],
  });
  const many = await readOver(eleven).eventFaceOf(EV.ahead, NOW);
  assert.deepEqual([many?.people.map(({ id }) => id), many?.more, many?.words], [[1, 2, 3, 4, 5, 6, 7, 8].map(rowId), 3, '11 of 12 · 1 left']);
  assert.deepEqual(eleven.asked.slice(2), readsOf(ACCOUNTS.slice(1, 9)), 'only the accounts of the eight drawn');
  const eight = await readOver(aheadWorld({ guests: ACCOUNTS.slice(1, 9).map((who, n) => guestRow(n + 1, EV.ahead, who, 'in')) })).eventFaceOf(EV.ahead, NOW);
  assert.deepEqual([eight?.people.length, eight?.more], [8, 0], 'eight going: eight, and none more');
  // nobody going, though three answered
  assert.deepEqual(await readOver(aheadWorld({ guests: MIXED.filter(({ status }) => status !== 'in' && status !== 'accepted') })).eventFaceOf(EV.ahead, NOW), { words: 'No one yet · 12 left', people: [], more: 0 });
  // each null, and nothing of an account read
  const NONE: readonly (readonly [what: string, world: World, id: string, now: Date])[] = [
    ['no page hands it', aheadWorld({ handed: [] }), EV.ahead, NOW],
    ['the pages hand another', aheadWorld({ handed: [EV.theirs] }), EV.ahead, NOW],
    ['it happened', aheadWorld({ events: [eventRow(EV.ahead, JUNO, EARLIER)] }), EV.ahead, NOW],
    ['the instant it starts', aheadWorld({ events: [eventRow(EV.ahead, JUNO, NOW.toISOString())] }), EV.ahead, NOW],
    ['a page hands it and it is not there', aheadWorld({ handed: [EV.none] }), EV.none, NOW],
  ];
  for (const [what, held, id, now] of NONE) {
    assert.equal(await readOver(held).eventFaceOf(id, now), null, what);
    assert.deepEqual(accountReads(held), [], `${what}: nothing of an account read`);
  }
  // an instant before it starts it is ahead; an event whose time to answer by has gone is ahead too
  assert.notEqual(await readOver(aheadWorld({ events: [eventRow(EV.ahead, JUNO, NOW.toISOString())] })).eventFaceOf(EV.ahead, new Date(NOW.getTime() - 1)), null);
  assert.notEqual(await readOver(aheadWorld({ events: [eventRow(EV.ahead, JUNO, LATER, { rsvp_by: new Date(EARLIER) })] })).eventFaceOf(EV.ahead, NOW), null);
  // the database's errors, thrown by name: the guest's row, and nothing of the account
  const gone = aheadWorld({ accounts: ACCOUNTS.filter((account) => account !== LIOR) });
  await assert.rejects(readOver(gone).eventFaceOf(EV.ahead, NOW), { message: `eventPeopleRead: guest row ${rowId(7)} names an account that is not there — its foreign key holds one` });
  const odd = aheadWorld({ guests: [...MIXED, guestRow(9, EV.ahead, PAX, 'waitlisted')] });
  await assert.rejects(readOver(odd).eventFaceOf(EV.ahead, NOW), new RegExp(`^Error: hostedEvents: guest row ${rowId(9)} has status "waitlisted" — not one of `));
  assert.deepEqual(accountReads(odd), [], 'a status outside the five: thrown before anything of an account is read');
});

// ── G5 · THE HOST'S LIST ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('G5 THE HOST’S LIST (RUN eventAnswersOf from its own source): everyone who answered, all five standings, in the host’s order; the event asked for by its id AND its host; another account, a guest of it and no event each null, nothing of an account read; past or ahead, on a page or on none, the same — no page is asked', async () => {
  const LIST: readonly EventGuest[] = [
    { id: rowId(2), name: 'Inés V.', letter: 'I', picture: pictureOf(2), status: 'applied' },
    { id: rowId(3), name: 'Tom K.', letter: 'T', picture: null, status: 'accepted' },
    { id: rowId(6), name: 'Guest', letter: 'G', picture: pictureOf(6), status: 'accepted' },
    { id: rowId(7), name: 'Lior S.', letter: 'L', picture: pictureOf(7), status: 'in' },
    { id: rowId(1), name: 'Wren A.', letter: 'W', picture: pictureOf(1), status: 'in' },
    { id: rowId(4), name: 'Bram O.', letter: 'B', picture: null, status: 'declined' },
    { id: rowId(5), name: 'Cleo M.', letter: 'C', picture: null, status: 'out' },
  ];
  assert.deepEqual([...new Set(LIST.map(({ status }) => status))].sort(), [...GUEST_STATUSES].sort(), 'all five standings');
  for (const instant of [LATER, EARLIER, NOW.toISOString()]) {
    for (const handed of [[EV.ahead], []]) {
      const world = aheadWorld({ events: [eventRow(EV.ahead, JUNO, instant)], handed });
      assert.deepEqual(await readOver(world).eventAnswersOf(EV.ahead, JUNO.id), LIST, `${instant}, ${handed.length === 0 ? 'on no page' : 'on a page'}`);
      assert.deepEqual(world.asked, [
        { call: 'operations_hosted_events.findFirst', args: { where: { id: EV.ahead, user_id: JUNO.id }, select: WITH_GUESTS } },
        ...readsOf([INES, TOM, NAMELESS, LIOR, WREN, BRAM, CLEO]),
      ], 'its id and its host asked for together, then everyone who answered; no page');
    }
  }
  for (const [what, id, caller] of [['another account', EV.ahead, PAX], ['a guest of it', EV.ahead, WREN], ['no event', EV.none, JUNO]] as const) {
    const world = aheadWorld();
    assert.equal(await readOver(world).eventAnswersOf(id, caller.id), null, what);
    assert.deepEqual(accountReads(world), [], `${what}: nothing of an account read`);
  }
  assert.deepEqual(await readOver(aheadWorld({ guests: [] })).eventAnswersOf(EV.ahead, JUNO.id), [], 'nobody answered: a list of none, never null');
  await assert.rejects(readOver(aheadWorld({ accounts: ACCOUNTS.filter((account) => account !== CLEO) })).eventAnswersOf(EV.ahead, JUNO.id), new RegExp(`guest row ${rowId(5)} names an account that is not there`));
  await assert.rejects(readOver(aheadWorld({ guests: [guestRow(9, EV.ahead, PAX, 'maybe')] })).eventAnswersOf(EV.ahead, JUNO.id), new RegExp(`guest row ${rowId(9)} has status "maybe"`));
});

// ── G6 · WHOSE PICTURE, EVERY MIX ────────────────────────────────────────────────────────────────────────────────────────────

test('G6 WHOSE PICTURE (RUN guestPictureOf from its own source), EVERY MIX: five standings, ahead or past, on a page or off, asked by the host, by another account and by the guest — 60, of which 24 are handed: the host’s twenty, and those of a guest who is going, ahead, on a page; refused, nothing of an account read; no such guest and no picture, null', async () => {
  let [mixes, handedOver] = [0, 0];
  for (const status of GUEST_STATUSES) {
    for (const instant of [LATER, EARLIER]) {
      for (const handed of [[EV.ahead], []]) {
        for (const [who, caller] of [['the host', JUNO], ['another account', PAX], ['the guest', WREN]] as const) {
          const what = `${status}, ${instant === LATER ? 'ahead' : 'past'}, ${handed.length === 0 ? 'off every page' : 'on a page'}, asked by ${who}`;
          const world = worldOf({ events: [eventRow(EV.ahead, JUNO, instant)], guests: [guestRow(1, EV.ahead, WREN, status)], handed });
          const source = await readOver(world).guestPictureOf(rowId(1), caller.id, NOW);
          const may = who === 'the host' || ((status === 'in' || status === 'accepted') && instant === LATER && handed.length > 0);
          assert.equal(source, may ? WREN.image : null, what);
          assert.deepEqual(accountReads(world), may ? ['users.findMany', 'user.findMany'] : [], `${what}: ${may ? 'the one account read' : 'nothing of an account read'}`);
          mixes += 1;
          handedOver += source === null ? 0 : 1;
        }
      }
    }
  }
  assert.deepEqual([mixes, handedOver], [60, 24]);
  // the queries, exact: the guest's row with its event and that event's host; then the one account
  const world = aheadWorld();
  assert.equal(await readOver(world).guestPictureOf(rowId(7), PAX.id, NOW), LIOR.image);
  assert.deepEqual(world.asked, [
    { call: 'operations_event_guests.findUnique', args: { where: { id: rowId(7) }, select: { ...GUEST_COLUMNS, event: { select: { ...EVENT_COLUMNS, user_id: true } } } } },
    { call: 'loadLiveStops', args: {} },
    ...readsOf([LIOR]),
  ]);
  const none = aheadWorld();
  assert.equal(await readOver(none).guestPictureOf(rowId(99), JUNO.id, NOW), null, 'no such guest');
  assert.deepEqual(accountReads(none), []);
  // a guest the host may see, with no picture to fetch: never signed in through either; signed in with none; one kept on no host of the five
  for (const [n, who] of [[3, TOM], [4, BRAM], [5, CLEO]] as const) assert.equal(await readOver(aheadWorld()).guestPictureOf(rowId(n), JUNO.id, NOW), null, `${who.name}: no picture`);
  await assert.rejects(readOver(aheadWorld({ guests: [guestRow(9, EV.ahead, PAX, 'maybe')] })).guestPictureOf(rowId(9), JUNO.id, NOW), new RegExp(`guest row ${rowId(9)} has status "maybe"`));
});

// ── A STAND-IN FETCH, ITS CLOCK AND THE CONSOLE ──────────────────────────────────────────────────────────────────────────────

/** A request caught by the stand-in fetch: what it asked, and with what — answered, or lost, when the test says. */
interface Ask { readonly url: string; readonly init: RequestInit | undefined; readonly land: (answer: Response) => Promise<void>; readonly lose: (error: unknown) => Promise<void> }
interface Wire {
  readonly asks: Ask[];
  /** Every line put on the console, as it would be printed. */
  readonly logged: string[];
  /** Every wait set on a request, in milliseconds — each ended when the test says. */
  readonly waits: { readonly ms: number; readonly signal: AbortSignal; readonly end: () => Promise<void> }[];
}
/** A run with the stand-in fetch, its waits and the console kept — the real ones put back when the run ends. `answer` is told of each request as it is made. */
async function wired<T>(run: (wire: Wire) => Promise<T>, answer: (ask: Ask, wire: Wire) => void = () => undefined): Promise<T> {
  const wire: Wire = { asks: [], logged: [], waits: [] };
  const was = { fetch: globalThis.fetch, error: console.error, warn: console.warn, log: console.log, timeout: AbortSignal.timeout };
  const keep = (...said: unknown[]): void => { wire.logged.push(said.map((word) => (typeof word === 'string' ? word : inspect(word, { depth: 8 }))).join(' ')); };
  globalThis.fetch = ((url: string, init?: RequestInit) => new Promise<Response>((land, lose) => {
    init?.signal?.addEventListener('abort', () => lose(init.signal?.reason));
    const request: Ask = { url, init, land: async (res) => { land(res); await settled(); }, lose: async (error) => { lose(error); await settled(); } };
    wire.asks.push(request);
    answer(request, wire);
  })) as typeof fetch;
  AbortSignal.timeout = (ms: number): AbortSignal => {
    const held = new AbortController();
    wire.waits.push({ ms, signal: held.signal, end: async () => { held.abort(new DOMException('made up: the wait is over', 'TimeoutError')); await settled(); } });
    return held.signal;
  };
  console.error = keep; console.warn = keep; console.log = keep;
  try {
    return await run(wire);
  } finally {
    globalThis.fetch = was.fetch; AbortSignal.timeout = was.timeout;
    console.error = was.error; console.warn = was.warn; console.log = was.log;
  }
}

/** An answer of a route, read as a browser reads it. */
interface Said { readonly status: number; readonly headers: Readonly<Record<string, string>>; readonly text: string; readonly bytes: Uint8Array }
/** One of the three routes, run from its own source over a world — its GET, asked with a query. */
function routeOver(world: World, which: Which): (query: Readonly<Record<string, string>>) => Promise<Said> {
  const prisma = clientOver(world);
  const handed: Record<string, unknown> = {
    'next/server': { NextResponse },
    '@/lib/http/failClosedResponse': { failClosedResponse },
    '@/lib/prisma': { prisma },
    '@/lib/cookie-auth': { getVerifiedEmail: async (): Promise<string | null> => { ask(world, 'getVerifiedEmail'); return world.email; } },
    '@/lib/operations/eventPeopleRead': readOver(world),
    '@/lib/operations/parseUuid': { isValidUuid },
    ...(which === 'picture' ? { '@/lib/rateLimit': built(LIMITER, { '@/lib/prisma': { prisma } }), '@/lib/operations/eventPeople': people } : {}),
  };
  assert.deepEqual(specsOf(code(ROUTES[which]), ROUTES[which]).sort(), Object.keys(handed).sort(), `${which}: the route imports these and no other`);
  const route = built(ROUTES[which], handed);
  assert.deepEqual(Object.keys(route).filter((name) => name !== '__esModule'), ['GET'], `${which}: a GET and nothing else`);
  return async (query) => {
    const res = await (route.GET as (request: unknown) => Promise<Response>)({ nextUrl: { searchParams: new URLSearchParams(query) } });
    const bytes = new Uint8Array(await res.arrayBuffer());
    return { status: res.status, headers: Object.fromEntries(res.headers), text: new TextDecoder().decode(bytes), bytes };
  };
}
const JSON_ALONE = { 'content-type': 'application/json' };
const NOT_FOUND = { status: 404, headers: JSON_ALONE, body: { error: 'Not found' } };
const plainOf = ({ status, headers, text }: Said): { status: number; headers: Readonly<Record<string, string>>; body: unknown } => ({ status, headers, body: JSON.parse(text) as unknown });
/** A picture as its host hands it: its bytes, in as many pieces as asked, and its type. */
const pictureFrom = (bytes: Uint8Array, type: string | null, pieces = 1, over: { readonly ended?: () => void } = {}): Response => {
  let at = 0;
  const each = Math.ceil(bytes.byteLength / pieces);
  const body = new ReadableStream<Uint8Array>({
    pull: (to) => {
      if (at >= bytes.byteLength) { over.ended?.(); to.close(); return; }
      to.enqueue(bytes.slice(at, at + each));
      at += each;
    },
  }, { highWaterMark: 0 });
  return new Response(body, { headers: type === null ? {} : { 'content-type': type } });
};
const BYTES = Uint8Array.from({ length: 256 }, (_, n) => (n * 7) % 256);

// ── G7 · THE THREE ROUTES ────────────────────────────────────────────────────────────────────────────────────────────────────

test('G7 THE THREE ROUTES, each RUN from its own source: signed out 401, nothing read; no account 404, their row by equality; one and the same 404 for every other no — a malformed id, read no further, an event or a guest that is not there, and one not theirs to see; a fault 500, none of its words in it; the two lists never kept; the pictures’ limit a caller, counted before the guest is read; ONE fetch, no redirect, no cookie, nothing kept, five seconds; each picture refused 502, its reason logged and never its address; the most bytes, exactly, handed, with their own type', async () => {
  const good: Readonly<Record<Which, Readonly<Record<string, string>>>> = { people: { event: EV.ahead }, answers: { event: EV.ahead }, picture: { guest: rowId(7) } };
  const kinds = Object.keys(ROUTES) as Which[];
  const hand = (request: Ask): void => { void request.land(pictureFrom(BYTES, 'image/png')); };
  const refused = async (which: Which, what: string, world: World, query: Readonly<Record<string, string>>): Promise<void> => {
    await wired(async (wire) => {
      assert.deepEqual(plainOf(await routeOver(world, which)(query)), NOT_FOUND, `${which}, ${what}: the one 404`);
      assert.deepEqual([wire.asks.length, wire.logged], [0, []], `${which}, ${what}: nothing fetched, nothing logged`);
    }, hand);
    assert.deepEqual(accountReads(world), [], `${which}, ${what}: nothing of an account read`);
  };
  for (const which of kinds) {
    // the gate: the caller first, then their row, by equality
    const out = aheadWorld();
    assert.deepEqual(plainOf(await routeOver(out, which)(good[which])), { status: 401, headers: JSON_ALONE, body: { error: 'Unauthorized' } }, `${which}: signed out`);
    assert.deepEqual(callsOf(out), ['getVerifiedEmail'], `${which}: signed out, nothing read`);
    const nobody = aheadWorld({ email: 'Saffron.Tide@larkpost.example' });
    assert.deepEqual(plainOf(await routeOver(nobody, which)(good[which])), { status: 404, headers: JSON_ALONE, body: { error: 'User not found' } }, `${which}: no account at that address`);
    assert.deepEqual(nobody.asked, [{ call: 'getVerifiedEmail', args: {} }, { call: 'users.findFirst', args: { where: { email: 'Saffron.Tide@larkpost.example' } } }], `${which}: by equality, and nothing more`);
    // a malformed id, or none: the one 404, and nothing read past the gate and the limit
    const key = which === 'picture' ? 'guest' : 'event';
    for (const query of [{}, { [key]: '' }, { [key]: 'nope' }, { [key]: `${good[which][key]}x` }, { [key]: good[which][key].replace(/-/g, '') }, { other: good[which][key] }]) {
      const world = aheadWorld({ email: JUNO.email });
      await refused(which, `${JSON.stringify(query)}`, world, query);
      assert.deepEqual(callsOf(world), ['getVerifiedEmail', 'users.findFirst', ...(which === 'picture' ? ['rate_limit_hits.upsert'] : [])], `${which}, ${JSON.stringify(query)}: read no further`);
    }
    // a fault at any query it makes: 500, the fixed words, and none of the fault's
    const queries = { people: ['loadLiveStops', 'operations_hosted_events.findFirst'], answers: ['operations_hosted_events.findFirst'], picture: ['rate_limit_hits.upsert', 'operations_event_guests.findUnique', 'loadLiveStops'] }[which];
    for (const fault of ['getVerifiedEmail', 'users.findFirst', ...queries, 'users.findMany', 'user.findMany']) {
      const world = aheadWorld({ email: which === 'answers' ? JUNO.email : PAX.email, fault });
      const said = await wired(async (wire) => {
        const answer = await routeOver(world, which)(good[which]);
        assert.equal(wire.logged.length, 1, `${which}, ${fault}: the fault on the server's log`);
        return answer;
      }, hand);
      const [stage, words] = { people: ['Hosted event people GET', 'Failed to read who is going'], answers: ['Hosted event answers GET', 'Failed to read who answered'], picture: ['Hosted event picture GET', 'Failed to read the picture'] }[which];
      assert.deepEqual(plainOf(said), { status: 500, headers: JSON_ALONE, body: { ok: false, stage, error: words, message: words } }, `${which}, ${fault}: 500, and none of its words`);
    }
  }
  // the two lists: the read's own answer, and never kept
  const face = await readOver(aheadWorld()).eventFaceOf(EV.ahead, NOW);
  assert.deepEqual(plainOf(await routeOver(aheadWorld({ email: PAX.email }), 'people')(good.people)), { status: 200, headers: { ...JSON_ALONE, 'cache-control': 'no-store' }, body: face });
  const guests = await readOver(aheadWorld()).eventAnswersOf(EV.ahead, JUNO.id);
  assert.deepEqual(plainOf(await routeOver(aheadWorld({ email: JUNO.email }), 'answers')(good.answers)), { status: 200, headers: { ...JSON_ALONE, 'cache-control': 'no-store' }, body: { guests } });
  // every other no, by the routes' own clock
  await refused('people', 'off every page', aheadWorld({ email: PAX.email, handed: [] }), good.people);
  await refused('people', 'it happened', aheadWorld({ email: PAX.email, events: [eventRow(EV.ahead, JUNO, EARLIER)] }), good.people);
  await refused('people', 'its own host, and it happened', aheadWorld({ email: JUNO.email, events: [eventRow(EV.ahead, JUNO, EARLIER)] }), good.people);
  await refused('people', 'no event', aheadWorld({ email: PAX.email }), { event: EV.none });
  await refused('answers', 'another host’s event', aheadWorld({ email: PAX.email }), good.answers);
  await refused('answers', 'a guest of it', aheadWorld({ email: WREN.email }), good.answers);
  await refused('answers', 'no event', aheadWorld({ email: JUNO.email }), { event: EV.none });
  await refused('picture', 'no such guest', aheadWorld({ email: JUNO.email }), { guest: rowId(99) });
  await refused('picture', 'one who only asked', aheadWorld({ email: PAX.email }), { guest: rowId(2) });
  await refused('picture', 'off every page', aheadWorld({ email: PAX.email, handed: [] }), good.picture);
  await refused('picture', 'it happened', aheadWorld({ email: PAX.email, events: [eventRow(EV.ahead, JUNO, EARLIER)] }), good.picture);
  const bare = aheadWorld({ email: PAX.email });
  assert.deepEqual(plainOf(await routeOver(bare, 'picture')({ guest: rowId(3) })), NOT_FOUND, 'a guest who is going, with no picture: the same 404');

  // the pictures' limit: three hundred an hour a caller, counted before the guest is read
  const hits = new Map([[`event-picture:${WREN.id}`, 299]]);
  await wired(async (wire) => {
    const last = aheadWorld({ email: WREN.email, hits });
    assert.equal((await routeOver(last, 'picture')(good.picture)).status, 200, 'the three hundredth: handed');
    assert.deepEqual(callsOf(last), ['getVerifiedEmail', 'users.findFirst', 'rate_limit_hits.upsert', 'operations_event_guests.findUnique', 'loadLiveStops', 'users.findMany', 'user.findMany'], 'the limit first, then the guest, then the page, then the one account');
    const over = aheadWorld({ email: WREN.email, hits });
    const said = await routeOver(over, 'picture')(good.picture);
    const { 'retry-after': wait, ...headers } = said.headers;
    assert.deepEqual([said.status, headers, JSON.parse(said.text)], [429, JSON_ALONE, { error: 'Too many requests', message: PICTURE_LIMIT_WORDS }], 'one more: refused');
    assert.ok(/^\d+$/.test(wait) && Number(wait) >= 1 && Number(wait) <= 3600, `Retry-After ${wait}: the seconds left of the hour`);
    assert.deepEqual(callsOf(over), ['getVerifiedEmail', 'users.findFirst', 'rate_limit_hits.upsert'], 'over it, no guest is read');
    assert.equal((await routeOver(aheadWorld({ email: PAX.email, hits }), 'picture')(good.picture)).status, 200, 'another caller has their own');
    assert.deepEqual([...hits.keys()], [`event-picture:${WREN.id}`, `event-picture:${PAX.id}`], 'a count a caller, by their account');
    assert.equal(wire.asks.length, 2, 'over it, nothing fetched');
  }, hand);

  // THE ONE FETCH, and how it is made
  const NO_PICTURE = { status: 502, headers: JSON_ALONE, body: { error: 'No picture' } };
  const fetched = (answer: (request: Ask, wire: Wire) => void, look: (said: Said, wire: Wire) => void): Promise<void> =>
    wired(async (wire) => {
      const said = await routeOver(aheadWorld({ email: PAX.email }), 'picture')(good.picture);
      assert.deepEqual(wire.asks.map(({ url }) => url), [LIOR.image], 'one fetch, of the address the picture is kept at');
      const { signal, ...rest } = wire.asks[0].init ?? {};
      assert.deepEqual(rest, { redirect: 'error', credentials: 'omit', cache: 'no-store' }, 'no redirect followed, no cookie sent, nothing kept');
      assert.deepEqual(wire.waits.map(({ ms }) => ms), [PICTURE_WAIT_MS], 'one wait, five seconds');
      assert.equal(signal, wire.waits[0].signal, 'and the fetch is ended by it');
      look(said, wire);
    }, answer);
  const HANDED: readonly (readonly [what: string, bytes: Uint8Array, header: string, type: string, pieces: number])[] = [
    ...PICTURE_TYPES.map((type) => [type, BYTES, type, type, 1] as const),
    ['a type with more said of it', BYTES, 'Image/WebP; made=up', 'image/webp', 3],
    ['the most bytes, exactly', new Uint8Array(PICTURE_MAX_BYTES).fill(9), 'image/jpeg', 'image/jpeg', 16],
  ];
  for (const [what, bytes, header, type, pieces] of HANDED) {
    await fetched((request) => { void request.land(pictureFrom(bytes, header, pieces)); }, (said, wire) => {
      assert.deepEqual([said.status, said.headers], [200, { 'content-type': type, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' }], what);
      assert.ok(Buffer.from(said.bytes).equals(Buffer.from(bytes)), `${what}: its bytes, every one`);
      assert.deepEqual(wire.logged, [], `${what}: nothing logged`);
    });
  }
  const NOT_A_TYPE = 'its type is not one of image/jpeg, image/png, image/webp, image/gif';
  const says = String(LIOR.image);
  let ended = false;
  const REFUSED: readonly (readonly [what: string, answer: (request: Ask, wire: Wire) => void, why: string])[] = [
    ...[204, 304].map((status) => [`${status}`, (request: Ask) => { void request.land(new Response(null, { status })); }, `its host answered ${status}`] as const),
    ...[403, 404, 500].map((status) => [`${status}`, (request: Ask) => { void request.land(new Response(BYTES, { status, headers: { 'content-type': 'image/png' } })); }, `its host answered ${status}`] as const),
    ...['image/svg+xml', 'text/html', 'application/octet-stream', 'image/png2', '', null].map((type) => [`type ${String(type)}`, (request: Ask) => { void request.land(pictureFrom(BYTES, type)); }, NOT_A_TYPE] as const),
    ['a byte too many', (request) => { void request.land(pictureFrom(new Uint8Array(PICTURE_MAX_BYTES + 1), 'image/png', 16)); }, 'it is more than 1000000 bytes'],
    ['four times too many', (request) => { void request.land(pictureFrom(new Uint8Array(PICTURE_MAX_BYTES * 4), 'image/png', 40, { ended: () => { ended = true; } })); }, 'it is more than 1000000 bytes'],
    ['never reached', (request) => { void request.lose(new TypeError(`fetch failed: ${says}`, { cause: new Error(`made up: ${says} moved`) })); }, 'it was never reached, or not to its end (TypeError)'],
    ['no answer in time', (_request, wire) => { void wire.waits[0].end(); }, 'it was never reached, or not to its end (TimeoutError)'],
    ['lost on the way', (request) => { void request.land(new Response(new ReadableStream({ pull: (to) => { to.error(new TypeError(`terminated: ${says}`)); } }), { headers: { 'content-type': 'image/png' } })); }, 'it was never reached, or not to its end (TypeError)'],
    ['lost with no error of its own', (request) => { void request.lose(says); }, 'it was never reached, or not to its end (string)'],
  ];
  for (const [what, answer, why] of REFUSED) {
    await fetched(answer, (said, wire) => {
      assert.deepEqual(plainOf(said), NO_PICTURE, `${what}: 502`);
      assert.deepEqual(wire.logged, [`Hosted event picture GET: no picture for guest row ${rowId(7)} — ${why}`], `${what}: its reason on the log, and never its address`);
    });
  }
  assert.equal(ended, false, 'a body past the most bytes is read no further');
});

// ── G8 · NOTHING ELSE LEAVES ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Everything of an account that no answer may hold: its id; its address, whole and each part; every word of its name after the first; where its picture is kept. */
const secretsOf = ({ id, name, email, image }: Account): string[] => {
  const [front, domain] = email.split('@');
  const said = name.includes('@') || name === front ? name.split(/[@.]/).filter((part) => part !== 'example') : name.split(' ').slice(1);
  return [id, email, front, domain, ...front.split('.'), domain.split('.')[0], name.includes(' ') ? name : id, ...said, ...(image === undefined || image === null ? [] : [image, new URL(image).hostname, new URL(image).pathname, String(new URL(image).pathname.split('/').at(-1))])];
};
/** Every .ts and .tsx file under src that is no test, with its code. */
function filesOf(dir = 'src'): { readonly file: string; readonly src: string }[] {
  return readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) return name === '__tests__' ? [] : filesOf(rel);
    return /\.tsx?$/.test(name) ? [{ file: rel, src: code(rel) }] : [];
  });
}
const TREE = filesOf();
/** Each read of next-auth's own User in a file's code, to its closing bracket. */
const signInReads = (src: string): string[] => [...src.matchAll(/\.user\.find\w*\(/g)].map((m) => {
  let depth = 0;
  for (let at = m.index + m[0].length - 1; at < src.length; at += 1) {
    if (src[at] === '(') depth += 1;
    if (src[at] === ')' && (depth -= 1) === 0) return src.slice(m.index, at + 1);
  }
  return assert.fail('a call is closed');
});

test('G8 NOTHING ELSE LEAVES: over every answer of the three routes for the host, a guest and another account, before the event and after — no email, no part of one, no account’s id, no later word of a name, no address a picture is kept at and no note — in the body, the headers or the log; a person’s keys are the four, a guest’s the five; one file under src selects a User’s image, and the three routes alone call the read', async () => {
  const world = { events: [eventRow(EV.ahead, JUNO, LATER), eventRow(EV.past, JUNO, EARLIER)], guests: [...MIXED, ...MIXED.map((guest, n) => ({ ...guest, id: rowId(21 + n), event_id: EV.past }))], handed: [EV.ahead, EV.past] };
  const secrets = [...new Set([...ACCOUNTS.flatMap(secretsOf), NOTE, INVITE, '"user_id"', '"email"', '"image"', '"note"'])];
  assert.ok(secrets.length > 90 && secrets.every((secret) => secret.length > 3), `${secrets.length} things that may not leave`);
  const tally: Record<string, number> = {};
  const shapes = new Set<string>();
  let answers = 0;
  const look = (what: string, said: Said, logged: readonly string[]): void => {
    answers += 1;
    tally[`${what} ${said.status}`] = (tally[`${what} ${said.status}`] ?? 0) + 1;
    const left = [said.text, JSON.stringify(said.headers), ...logged].join('\n').toLowerCase();
    for (const secret of secrets) assert.ok(!left.includes(secret.toLowerCase()), `${what}: «${secret}» left the server in ${JSON.stringify(left.slice(0, 300))}`);
  };
  for (const [who, caller] of [['host', JUNO], ['guest', WREN], ['other', PAX]] as const) {
    for (const event of [EV.ahead, EV.past]) {
      for (const which of ['people', 'answers'] as const) {
        const [said, logged] = await wired(async (wire) => [await routeOver(worldOf({ ...world, email: caller.email }), which)({ event }), wire.logged] as const);
        look(`${who} ${which}`, said, logged);
        if (said.status !== 200) continue;
        const body = JSON.parse(said.text) as { people?: EventPerson[]; guests?: EventGuest[] };
        for (const person of body[which === 'people' ? 'people' : 'guests'] ?? assert.fail(`${which}: a list`)) shapes.add(`${which}: ${Object.keys(person).sort().join(' ')}`);
      }
      for (const guest of world.guests.filter(({ event_id }) => event_id === event)) {
        // handed one time, refused the next: both answers, and what the refusal logs
        for (const answer of [(request: Ask): void => { void request.land(pictureFrom(BYTES, 'image/png')); }, (request: Ask): void => { void request.lose(new TypeError(`fetch failed: ${request.url}`)); }]) {
          const [said, logged] = await wired(async (wire) => [await routeOver(worldOf({ ...world, email: caller.email }), 'picture')({ guest: String(guest.id) }), wire.logged] as const, answer);
          look(`${who} picture`, said, logged);
        }
      }
    }
  }
  assert.equal(answers, 96, 'three callers, two events: two lists, and each of seven guests’ pictures twice');
  assert.deepEqual(tally, {
    'host people 200': 1, 'host people 404': 1, 'host answers 200': 2, 'host picture 200': 8, 'host picture 502': 8, 'host picture 404': 12,
    'guest people 200': 1, 'guest people 404': 1, 'guest answers 404': 2, 'guest picture 200': 3, 'guest picture 502': 3, 'guest picture 404': 22,
    'other people 200': 1, 'other people 404': 1, 'other answers 404': 2, 'other picture 200': 3, 'other picture 502': 3, 'other picture 404': 22,
  });
  assert.deepEqual([...shapes].sort(), ['answers: id letter name picture status', 'people: id letter name picture'], 'a person’s four keys, a guest’s five');
  // the error of an account that is not there: 500, and on the log its guest's row alone
  const [lost, logged] = await wired(async (wire) => [await routeOver(worldOf({ ...world, email: PAX.email, accounts: ACCOUNTS.filter((account) => account !== LIOR) }), 'people')({ event: EV.ahead }), wire.logged] as const);
  look('missing people', lost, logged);
  assert.ok(lost.status === 500 && logged.length === 1 && logged[0].includes(`guest row ${rowId(7)} names an account that is not there`));

  // the census: who reads a sign-in's picture, and who calls the read
  const hands = (read: string): boolean => /\bimage\b/.test(read) || !/\bselect\b/.test(read);
  assert.deepEqual(TREE.filter(({ src }) => signInReads(src).some(hands) || /\bimage: true\b/.test(src)).map(({ file }) => file), [READ], 'one file selects a User’s image');
  const NAMES = /\b(?:eventFaceOf|eventAnswersOf|guestPictureOf|eventPeopleRead)\b/;
  assert.deepEqual(TREE.filter(({ file, src }) => file !== READ && NAMES.test(src)).map(({ file }) => file).sort(), Object.values(ROUTES).sort(), 'the three routes alone call the read');
  // and the read writes nothing: no call of the client's but a find
  assert.deepEqual([...new Set([...code(READ).matchAll(/\bprisma\.(\w+)\.(\w+)\(/g)].map(([, table, method]) => `${table}.${method}`))].sort(), ['operations_event_guests.findUnique', 'operations_hosted_events.findFirst', 'user.findMany', 'users.findMany']);
  assert.equal(count(code(READ), 'fetch('), 0);
});

// ── A COMPONENT, RUN (eventRsvp01.test.ts mounted, grown: its props handed at each draw, a reducer and a ref) ────────────────

type El = React.ReactElement<Row>;
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
/** A component run as React runs it, as far as these need: its states, reducers and refs kept in call order, what sets each one function for good; after each draw, every effect whose deps changed runs, its last cleanup first. */
function mounted<P>(component: (props: P) => React.ReactNode): { readonly draw: (props: P) => React.ReactNode } {
  const cells: unknown[] = [];
  const hands: ((next: unknown) => void)[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  const draw = (props: P): React.ReactNode => {
    let [c, e] = [0, 0];
    const cell = (initial: unknown, hand: (at: number) => (next: unknown) => void): [unknown, (next: unknown) => void] => {
      const at = c++;
      if (!(at in cells)) { cells[at] = initial; hands[at] = hand(at); }
      return [cells[at], hands[at]];
    };
    const holder = dispatcherHolder();
    const last = holder.current;
    holder.current = {
      useState: (initial: unknown) => cell(initial, (at) => (next) => { cells[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(cells[at]) : next; }),
      useReducer: (rule: (held: unknown, said: unknown) => unknown, initial: unknown) => cell(initial, (at) => (said) => { cells[at] = rule(cells[at], said); }),
      useRef: (initial: unknown) => cell({ current: initial }, () => () => undefined)[0],
      useEffect: (run: () => unknown, deps?: readonly unknown[]) => {
        const at = e++;
        const was = effects[at];
        if (was === undefined) { effects[at] = { deps, cleanup: undefined, run }; return; }
        const same = deps !== undefined && was.deps !== undefined && deps.length === was.deps.length && deps.every((d, i) => Object.is(d, (was.deps as readonly unknown[])[i]));
        if (!same) { was.deps = deps; was.run = run; }
      },
    };
    let tree: React.ReactNode;
    try { tree = component(props); } finally { holder.current = last; }
    for (const fx of effects) {
      if (fx.run === null) continue;
      if (typeof fx.cleanup === 'function') (fx.cleanup as () => void)();
      fx.cleanup = fx.run();
      fx.run = null;
    }
    return tree;
  };
  return { draw };
}
const markupOf = (tree: React.ReactNode): string => renderToStaticMarkup(React.createElement(React.Fragment, null, tree));

/** An answer as the browser's fetch hands it (host05c.test.ts answerOf): its type, its status, and its body read as JSON — or no JSON at all. */
const answerOf = (status: number, body?: unknown, type = 'basic'): Response => ({
  type, status, ok: status >= 200 && status <= 299,
  json: async () => { if (body === undefined) throw new SyntaxError('made up: the body is no JSON'); return body; },
}) as unknown as Response;
/** The middleware's redirect of a visitor with no cookie, as a fetch that follows none hands it. */
const REDIRECTED = answerOf(0, undefined, 'opaqueredirect');

// ── G9 · THE CARD'S LINE ─────────────────────────────────────────────────────────────────────────────────────────────────────

const TEXT = '3 of 6 · 3 left';
const lineDrawn = (text: string): string => `<p class="ts-live-words__text">${esc(text)}</p>`;
const FAILED_DRAWN = `<p class="ts-live-words__text" role="status">${esc('Couldn’t show who’s going — refresh to try again.')}</p>`;
const MAYA: EventPerson = { id: rowId(1), name: 'Maya R.', letter: 'M', picture: pictureOf(1) };
const TOMK: EventPerson = { id: rowId(2), name: 'Tom K.', letter: 'T', picture: null };
const personDrawn = ({ name, letter, picture }: EventPerson): string => `<li class="ts-live-events__person">${picture === null ? `<span class="ts-live-events__face" aria-hidden="true">${esc(letter)}</span>` : `<img class="ts-live-events__face" src="${esc(picture)}" alt=""/>`}<span class="ts-live-events__who">${esc(name)}</span></li>`;
const faceDrawn = ({ words, people: going, more }: EventFace): string => `${lineDrawn(words)}<ul class="ts-live-events__people">${going.map(personDrawn).join('')}${more > 0 ? `<li class="ts-live-events__person">+${more}</li>` : ''}</ul>`;
const TWO: EventFace = { words: '4 of 6 · 2 left', people: [MAYA, TOMK], more: 0 };
const ONE_LEFT: EventFace = { words: '3 of 6 · 3 left', people: [TOMK], more: 0 };

test('G9 THE CARD’S LINE (RUN LivePeople over a stand-in fetch, and drawn): at 0 nothing asked and the page’s own words alone; one GET each time `answers` moves, no redirect followed; an answer to an earlier ask dropped; signed out and no such event, the page’s words alone; an answer not of its shape, any other status or none, failed — said, one line on the console, never the address; each drawing, exact; the bubble’s picture, and its letter once it is lost', async () => {
  // each drawing, exact
  const DRAWINGS: readonly (readonly [what: string, answer: PeopleAnswer | null, drawn: string])[] = [
    ['not asked yet', null, lineDrawn(TEXT)],
    ['nobody to draw', { kind: 'none' }, lineDrawn(TEXT)],
    ['two going', { kind: 'face', face: TWO }, `${lineDrawn('4 of 6 · 2 left')}<ul class="ts-live-events__people"><li class="ts-live-events__person"><img class="ts-live-events__face" src="${pictureOf(1)}" alt=""/><span class="ts-live-events__who">Maya R.</span></li><li class="ts-live-events__person"><span class="ts-live-events__face" aria-hidden="true">T</span><span class="ts-live-events__who">Tom K.</span></li></ul>`],
    ['and three more', { kind: 'face', face: { ...TWO, more: 3 } }, faceDrawn({ ...TWO, more: 3 })],
    ['nobody going: the fresh words, and no list', { kind: 'face', face: { words: 'No one yet · 6 left', people: [], more: 0 } }, lineDrawn('No one yet · 6 left')],
    ['failed', { kind: 'failed' }, `${lineDrawn(TEXT)}${FAILED_DRAWN}`],
  ];
  for (const [what, answer, drawn] of DRAWINGS) assert.equal(renderToStaticMarkup(React.createElement(LivePeopleDrawn, { text: TEXT, answer })), drawn, what);
  assert.ok(faceDrawn({ ...TWO, more: 3 }).endsWith('<li class="ts-live-events__person">+3</li></ul>'));
  assert.equal(PEOPLE_FAILED_WORDS, 'Couldn’t show who’s going — refresh to try again.');

  // each kind of answer read, and how it is asked
  const answered = (status: number): string => `who is going: the read failed — the people’s route answered ${status}`;
  const READS: readonly (readonly [what: string, answer: Response | null, read: PeopleAnswer, logged: readonly string[]])[] = [
    ['who is going', answerOf(200, { ...TWO, more: 3 }), { kind: 'face', face: { ...TWO, more: 3 } }, []],
    ['nobody going', answerOf(200, { words: 'No one yet', people: [], more: 0 }), { kind: 'face', face: { words: 'No one yet', people: [], more: 0 } }, []],
    ['the middleware’s redirect', REDIRECTED, { kind: 'none' }, []],
    ['401', answerOf(401, { error: 'Unauthorized' }), { kind: 'none' }, []],
    ['404', answerOf(404, { error: 'Not found' }), { kind: 'none' }, []],
    ...[400, 403, 429, 500, 503].map((status) => [`${status}`, answerOf(status, TWO), { kind: 'failed' }, [answered(status)]] as const),
    ['a 200 that is no JSON', answerOf(200), { kind: 'failed' }, [answered(200)]],
    ...([
      null, [], 'made up', [TWO], {}, { people: [], more: 0 }, { words: 4, people: [], more: 0 }, { words: 'a', more: 0 }, { words: 'a', people: {}, more: 0 }, { words: 'a', people: [] }, { words: 'a', people: [], more: '3' },
      ...[null, 'Maya R.', [], { ...MAYA, id: 7 }, { ...MAYA, name: undefined }, { ...MAYA, letter: null }, { ...MAYA, picture: undefined }, { ...MAYA, picture: 3 }].map((person) => ({ ...TWO, people: [TOMK, person] })),
    ] as readonly unknown[]).map((body) => [`a 200 that is not its shape: ${JSON.stringify(body)}`, answerOf(200, body), { kind: 'failed' }, [answered(200)]] as const),
    ['never reached', null, { kind: 'failed' }, ['who is going: the read failed — it never reached the people’s route']],
  ];
  for (const [what, answer, read, logged] of READS) {
    await wired(async (wire) => {
      assert.deepEqual(await peopleReadOf('ev/canoe & co'), read, what);
      assert.deepEqual(wire.asks.map(({ url, init }) => [url, init]), [[`${PEOPLE_AT}?event=ev%2Fcanoe%20%26%20co`, { redirect: 'manual', credentials: 'same-origin' }]], `${what}: one GET, no redirect followed, the page’s own cookies`);
      assert.deepEqual(wire.logged, logged, `${what}: the console`);
    }, (request) => { void (answer === null ? request.lose(new TypeError(`fetch failed: ${request.url}`)) : request.land(answer)); });
  }

  // run: the line of a card, as its button holds the visitor's answer, then a move, and a move more
  await wired(async (wire) => {
    const card = mounted(LivePeople);
    const drawn = (answers: number, event = 'ev-canoe'): string => markupOf(card.draw({ eventId: event, text: TEXT, answers }));
    assert.deepEqual([drawn(0), drawn(0), wire.asks.length], [lineDrawn(TEXT), lineDrawn(TEXT), 0], 'at 0: the page’s words alone, and nothing asked');
    assert.deepEqual([drawn(1), drawn(1), wire.asks.length], [lineDrawn(TEXT), lineDrawn(TEXT), 1], 'the visitor’s answer held: asked once, however often it is drawn');
    await wire.asks[0].land(answerOf(200, ONE_LEFT));
    assert.deepEqual([drawn(1), wire.asks.length], [faceDrawn(ONE_LEFT), 1], 'who is going, drawn');
    assert.deepEqual([drawn(2), wire.asks.length], [faceDrawn(ONE_LEFT), 2], 'a move landed: asked again, what was drawn left until the answer');
    assert.deepEqual([drawn(3), wire.asks.length], [faceDrawn(ONE_LEFT), 3], 'and again');
    await wire.asks[1].land(answerOf(200, { ...ONE_LEFT, words: 'made up: too late' }));
    assert.equal(drawn(3), faceDrawn(ONE_LEFT), 'an answer to an earlier ask, late: dropped');
    await wire.asks[2].land(answerOf(200, TWO));
    assert.equal(drawn(3), faceDrawn(TWO), 'the last ask’s answer, drawn');
    assert.deepEqual([drawn(1, 'ev-kites'), wire.asks.length], [lineDrawn(TEXT), 4], 'another event: its own words until its own answer');
    await wire.asks[3].land(answerOf(500));
    assert.equal(drawn(1, 'ev-kites'), `${lineDrawn(TEXT)}${FAILED_DRAWN}`, 'a failure, said under the page’s own words');
    assert.deepEqual(wire.asks.map(({ url }) => url), ['ev-canoe', 'ev-canoe', 'ev-canoe', 'ev-kites'].map((event) => `${PEOPLE_AT}?event=${event}`));
    assert.deepEqual(wire.logged, [answered(500)]);
  });

  // the bubble: the picture, and the letter once it is lost; the letter at once with none — each in the look handed in
  const bubble = mounted(PersonBubble);
  const props = { letter: 'M', picture: pictureOf(1), className: 'made-up-look' };
  const image = one(elementsIn(bubble.draw(props)), 'element');
  const { onError, ...rest } = image.props;
  assert.deepEqual([image.type, rest], ['img', { className: 'made-up-look', src: pictureOf(1), alt: '' }]);
  (onError as () => void)();
  assert.equal(markupOf(bubble.draw(props)), '<span class="made-up-look" aria-hidden="true">M</span>', 'the picture lost: the letter');
  assert.equal(markupOf(mounted(PersonBubble).draw({ ...props, picture: null })), '<span class="made-up-look" aria-hidden="true">M</span>', 'no picture: the letter');
  // the card's piece holds no rule of hosting: of the rules file, a type alone
  const file = 'src/components/trip/LivePeople.tsx';
  assert.deepEqual(specsOf(code(file), file).sort(), ['@/components/shared/PersonBubble', '@/lib/operations/eventPeople', 'react']);
  assert.match(code(file), /^import type \{ EventFace \} from '@\/lib\/operations\/eventPeople';$/m);
});

// ── G10 · THE BUTTON SAYS WHEN ───────────────────────────────────────────────────────────────────────────────────────────────

test('G10 THE BUTTON SAYS WHEN (RUN LiveJoinButton over a stand-in fetch): onMine is called with the event’s id for the read’s own answer and for each move that lands, once each; never for a visitor signed out, an event gone, a read or a move that failed, or a move refused; its requests are the two it always made', async () => {
  const FACTS = { eventId: 'ev-canoe', mode: 'rsvp', closed: false, full: false } as const;
  type Drawn = Parameters<typeof LiveJoinDrawn>[0];
  const read = [`${GUESTS_AT}?event=ev-canoe`, { redirect: 'manual', credentials: 'same-origin' }];
  const moved = (move: string): unknown => [GUESTS_AT, { redirect: 'manual', credentials: 'same-origin', method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'ev-canoe', move }) }];
  const run = (steps: (wire: Wire, draw: () => Drawn, told: readonly string[]) => Promise<void>): Promise<void> => wired(async (wire) => {
    const told: string[] = [];
    const button = mounted(LiveJoinButton);
    const props = { ...FACTS, beside: null, onMine: (id: string): void => { told.push(id); } };
    await steps(wire, () => one(elementsIn(button.draw(props)), 'drawing').props as unknown as Drawn, told);
  });
  await run(async (wire, draw, told) => {
    draw();
    assert.deepEqual([told, draw().disabled], [[], true], 'before the route answers: nothing said');
    await wire.asks[0].land(answerOf(200, { hosting: false, status: null }));
    draw(); draw();
    assert.deepEqual(told, ['ev-canoe'], 'the read’s answer: said once, however often it is drawn');
    const press = async (move: 'join' | 'leave', answer: Response | null): Promise<Drawn> => {
      draw().onPress(move);
      const request = wire.asks[wire.asks.length - 1];
      await (answer === null ? request.lose(new TypeError('made up: never left')) : request.land(answer));
      return draw();
    };
    assert.equal((await press('join', answerOf(200, { status: 'in', event: 'ev-canoe' }))).act.said, 'You’re in.');
    assert.deepEqual(told, ['ev-canoe', 'ev-canoe'], 'a move that lands');
    await press('leave', answerOf(200, { status: 'out', event: 'ev-canoe' }));
    await press('join', answerOf(200, { status: 'in', event: 'ev-canoe' }));
    assert.equal(told.length, 4, 'and each one more');
    assert.equal((await press('leave', answerOf(409, { message: 'made up: not now' }))).message, 'made up: not now');
    assert.equal(told.length, 4, 'a move refused: nothing said');
    assert.equal((await press('leave', answerOf(500))).act.said, 'Couldn’t check — refresh to try again.');
    await press('leave', null);
    await press('leave', answerOf(401));
    await press('leave', REDIRECTED);
    assert.equal(told.length, 4, 'a move that failed, or a visitor signed out by then: nothing said');
    assert.deepEqual(wire.asks.map(({ url, init }) => [url, init]), [read, ...['join', 'leave', 'join', 'leave', 'leave', 'leave', 'leave', 'leave'].map(moved)], 'the read once, and each move: the two requests it always made');
  });
  const SAID: readonly (readonly [what: string, answer: Response | null, says: readonly string[]])[] = [
    ['the host’s own event', answerOf(200, { hosting: true, status: null }), ['ev-canoe']], ['in already', answerOf(200, { hosting: false, status: 'in' }), ['ev-canoe']],
    ['signed out', REDIRECTED, []], ['401', answerOf(401), []], ['the event gone', answerOf(404), []], ['the read failed', answerOf(500), []], ['no JSON', answerOf(200), []], ['not its shape', answerOf(200, { hosting: 'yes' }), []], ['never reached', null, []],
  ];
  for (const [what, answer, says] of SAID) {
    await run(async (wire, draw, told) => {
      draw();
      await (answer === null ? wire.asks[0].lose(new TypeError('made up: never left')) : wire.asks[0].land(answer));
      draw();
      assert.deepEqual([told, wire.asks.map(({ url, init }) => [url, init])], [says, [read]], what);
    });
  }
});

// ── G11 · THE CARD ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The events' body as the view hands it its props, on the made-up trip: the paddle's event gone by, the canoe's and the kites' ahead. */
async function cardProps(): Promise<Parameters<typeof LivePlaces>[0]> {
  const { live } = await TRIP;
  const view = LiveStopView({ stop: one(live.stops, 'stop'), readAt: live.readAt, around: liveStopsAround(TYPED, live.stops, 0), image: null, summary: { why: null, focus: null, life: null }, own: null, reels: [] }) as React.ReactNode;
  return one(elementsIn(view).filter((el) => el.type === LivePlaces), 'events’ body').props as unknown as Parameters<typeof LivePlaces>[0];
}

test('G11 THE CARD (RUN and drawn, LivePlaces on a made-up trip): LivePeople draws the going line of an event ahead, and of no other line or event; one button’s word moves its own event’s count alone; the same hand is every button’s, at every draw; and the page as it leaves the server is, byte for byte, the one its lines drew before', async () => {
  const props = await cardProps();
  assert.deepEqual(props.joins.map(({ item, facts }) => [item.name, facts === null ? null : facts.eventId, item.lines.map(({ key }) => key)]), [['Dawn Paddle', null, ['going', 'cost']], ['Canoe Trip', 'ev-canoe', ['invite', 'going', 'cost']], ['Kite Flying', 'ev-kites', ['going']]], 'one gone by, two ahead, and their lines');
  const g = globalThis as unknown as { document?: unknown };
  g.document = { addEventListener: () => undefined, removeEventListener: () => undefined };
  try {
    const card = mounted(LivePlaces);
    const draw = (): { lines: Row[]; hands: unknown[] } => {
      const els = elementsIn(card.draw(props));
      return { lines: els.filter((el) => el.type === LivePeople).map((el) => el.props), hands: els.filter((el) => el.type === LiveJoinButton).map((el) => el.props.onMine) };
    };
    const lines = (canoe: number, kites: number): Row[] => [{ eventId: 'ev-canoe', text: '3 of 6 · 3 left', answers: canoe }, { eventId: 'ev-kites', text: '1', answers: kites }];
    const first = draw();
    assert.deepEqual(first.lines, lines(0, 0), 'the going line of each event ahead, its count at 0');
    const hand = first.hands[0] as (id: string) => void;
    assert.deepEqual([first.hands.length, first.hands.every((held) => held === hand && typeof held === 'function')], [2, true], 'one hand, both buttons’');
    for (const [id, canoe, kites] of [['ev-canoe', 1, 0], ['ev-kites', 1, 1], ['ev-kites', 1, 2], ['ev-canoe', 2, 2]] as const) {
      hand(id);
      const next = draw();
      assert.deepEqual(next.lines, lines(canoe, kites), `${id}: its own count, and no other`);
      assert.ok(next.hands.every((held) => held === hand), 'the same hand at every draw');
    }
  } finally {
    delete g.document;
  }
  // the page as it leaves the server: the same file with its lines drawn as they were, compared whole
  const src = code(PLACES);
  const PLAIN = '<p className="ts-live-words__text">{line.text}</p>';
  const GOING = `{line.key === 'going' && join.facts !== null ? <LivePeople eventId={join.facts.eventId} text={line.text} answers={answers[join.facts.eventId] ?? 0} /> : ${PLAIN}}`;
  assert.equal(count(src, GOING), 1, 'the going line of a card that has facts, and every other as it was');
  const handed = { react: React, 'lucide-react': await import('lucide-react'), '@/lib/operations/planVendor': planVendor, './LiveJoinButton': { default: LiveJoinButton }, './LivePeople': { default: LivePeople } };
  const was = built(PLACES, handed, src.replace(GOING, PLAIN)).default as typeof LivePlaces;
  const now = renderToStaticMarkup(React.createElement(LivePlaces, props));
  assert.equal(now, renderToStaticMarkup(React.createElement(was, props)));
  for (const text of ['2', '3 of 6 · 3 left', '1']) assert.equal(count(now, `<div data-live-join-line="going"><p class="ts-live-words__label">Spots / Going</p>${lineDrawn(text)}</div>`), 1, `«${text}», the going line as it was`);
  assert.equal(count(now, 'ts-live-events__people'), 0, 'and nobody drawn');
});

// ── G12 · THE OPENED EVENT ───────────────────────────────────────────────────────────────────────────────────────────────────

const HEAD_LOOK = 'flex items-center justify-between gap-3 border-b border-border py-2';
const ROW_LOOK = 'flex items-center justify-between gap-3 border-b border-border py-1.5 last:border-0';
const FACE_LOOK = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-purple-wash object-cover text-xs font-semibold text-brand-purple';
const COMING = 'rounded-full bg-brand-purple-wash px-2.5 py-0.5 text-xs font-semibold text-brand-purple';
const NOT_COMING = 'rounded-full border border-border px-2.5 py-0.5 text-xs text-text-muted';
const headDrawn = (words: string): string => `<div class="${HEAD_LOOK}"><span class="${labelClass}">Going</span><span class="text-right text-sm text-text-primary">${words}</span></div>`;
const guestDrawn = ({ name, letter, picture }: EventPerson, word: string, look: string): string => `<div class="${ROW_LOOK}"><span class="flex min-w-0 items-center gap-2">${picture === null ? `<span class="${FACE_LOOK}" aria-hidden="true">${esc(letter)}</span>` : `<img class="${FACE_LOOK}" src="${esc(picture)}" alt=""/>`}<span class="truncate text-sm text-text-primary">${esc(name)}</span></span><span class="${look}">${word}</span></div>`;
const listDrawn = (head: string, rows = ''): string => `<div data-time-guests="true">${headDrawn(head)}${rows}</div>`;
const NOT_READ = `<p class="${STATE}" role="alert">Who answered could not be read — close this and open it again.</p>`;
const ANSWERED: readonly EventGuest[] = [
  { id: rowId(3), name: 'Inés V.', letter: 'I', picture: pictureOf(3), status: 'applied' }, { ...MAYA, status: 'in' }, { ...TOMK, status: 'accepted' },
  { id: rowId(4), name: 'Guest', letter: 'G', picture: null, status: 'declined' }, { id: rowId(5), name: 'O’Dell <3', letter: 'O', picture: null, status: 'out' },
];
const ROWS = [guestDrawn(ANSWERED[0], 'asked', NOT_COMING), guestDrawn(MAYA, 'in', COMING), guestDrawn(TOMK, 'in', COMING), guestDrawn(ANSWERED[3], 'declined', NOT_COMING), guestDrawn(ANSWERED[4], 'out', NOT_COMING)].join('');

test('G12 THE OPENED EVENT (RUN TimeGuests over a stand-in fetch, and drawn): under the invite, before the refusal, on a row that holds an event, and not at all on one that hosts none; one GET an event, no redirect followed, an answer to another event’s ask dropped; the list’s own count once it is read, the time sheet’s until then and when it is not; a row a guest, each standing’s, exact; nobody; an answer not of its shape — a standing outside the five too — any other status or none, not read: said, one line on the console, never the address', async () => {
  assert.equal(GUESTS_FAILED_WORDS, 'Who answered could not be read — close this and open it again.');
  // drawn: the head by the sheet's count until the list is read, then by the list's own; the rows, exact
  const drawn = (spots: number | null, going: number, answer: Parameters<typeof TimeGuestsDrawn>[0]['answer']): string => renderToStaticMarkup(React.createElement(TimeGuestsDrawn, { spots, going, answer }));
  assert.equal(drawn(4, 3, null), listDrawn('3 of 4'), 'not answered yet: the time sheet’s count');
  assert.equal(drawn(null, 3, null), listDrawn('3'), 'no spots: the count alone');
  assert.equal(drawn(4, 3, { kind: 'guests', guests: ANSWERED }), listDrawn('2 of 4', ROWS), 'read: the list’s own count, and a row a guest');
  assert.equal(drawn(null, 3, { kind: 'guests', guests: ANSWERED }), listDrawn('2', ROWS));
  assert.equal(drawn(4, 3, { kind: 'guests', guests: [] }), listDrawn('0 of 4'), 'nobody answered');
  assert.equal(drawn(4, 3, { kind: 'failed' }), listDrawn('3 of 4', NOT_READ), 'not read: the time sheet’s count, and said');

  // each kind of answer read, and how it is asked
  const answered = (status: number): string => `who answered: the read failed — the answers’ route answered ${status}`;
  const shaped = (guest: unknown): unknown => ({ guests: [ANSWERED[0], guest] });
  const READS: readonly (readonly [what: string, answer: Response | null, read: unknown, logged: readonly string[]])[] = [
    ['everyone who answered', answerOf(200, { guests: ANSWERED }), { kind: 'guests', guests: ANSWERED }, []],
    ['nobody', answerOf(200, { guests: [] }), { kind: 'guests', guests: [] }, []],
    ['the middleware’s redirect', REDIRECTED, { kind: 'failed' }, [answered(0)]],
    ...[401, 404, 429, 500].map((status) => [`${status}`, answerOf(status, { guests: ANSWERED }), { kind: 'failed' }, [answered(status)]] as const),
    ['a 200 that is no JSON', answerOf(200), { kind: 'failed' }, [answered(200)]],
    ...[
      null, ANSWERED, {}, { guests: null }, { guests: { 0: MAYA } }, shaped(null), shaped('Maya R.'), shaped({ ...MAYA }), shaped({ ...ANSWERED[1], id: 1 }), shaped({ ...ANSWERED[1], name: null }), shaped({ ...ANSWERED[1], letter: 7 }),
      shaped({ ...ANSWERED[1], picture: undefined }), ...['waitlisted', '', 'IN', 'toString', 'constructor', '__proto__', null, 3].map((status) => shaped({ ...MAYA, status })),
    ].map((body) => [`a 200 that is not its shape: ${JSON.stringify(body)}`, answerOf(200, body), { kind: 'failed' }, [answered(200)]] as const),
    ['never reached', null, { kind: 'failed' }, ['who answered: the read failed — it never reached the answers’ route']],
  ];
  for (const [what, answer, read, logged] of READS) {
    await wired(async (wire) => {
      assert.deepEqual(await guestsReadOf('ev/canoe & co'), read, what);
      assert.deepEqual(wire.asks.map(({ url, init }) => [url, init]), [[`${ANSWERS_AT}?event=ev%2Fcanoe%20%26%20co`, { redirect: 'manual' }]], `${what}: one GET, no redirect followed`);
      assert.deepEqual(wire.logged, logged, `${what}: the console`);
    }, (request) => { void (answer === null ? request.lose(new TypeError(`fetch failed: ${request.url}`)) : request.land(answer)); });
  }

  // run: one GET an event; a late answer to another event's ask dropped
  await wired(async (wire) => {
    const list = mounted(TimeGuests);
    const see = (event: string, going: number): string => markupOf(list.draw({ eventId: event, spots: 4, going }));
    assert.deepEqual([see('ev-canoe', 3), see('ev-canoe', 3), wire.asks.length], [listDrawn('3 of 4'), listDrawn('3 of 4'), 1], 'asked once, however often it is drawn');
    assert.deepEqual([see('ev-kites', 1), wire.asks.length], [listDrawn('1 of 4'), 2], 'another event opened: asked for that one');
    await wire.asks[0].land(answerOf(200, { guests: ANSWERED }));
    assert.equal(see('ev-kites', 1), listDrawn('1 of 4'), 'the first event’s answer, late: dropped');
    await wire.asks[1].land(answerOf(200, { guests: ANSWERED.slice(1, 2) }));
    assert.equal(see('ev-kites', 1), listDrawn('1 of 4', guestDrawn(MAYA, 'in', COMING)));
    assert.equal(see('ev-kites', 3), listDrawn('1 of 4', guestDrawn(MAYA, 'in', COMING)), 'read: the list’s own count, whatever the time sheet says');
    assert.deepEqual([see('ev-canoe', 3), wire.asks.length], [listDrawn('3 of 4'), 3], 'back to the first: its own count, and asked again — never the other event’s guests');
    await wire.asks[2].lose(new TypeError('made up: never left'));
    assert.equal(see('ev-canoe', 3), listDrawn('3 of 4', NOT_READ), 'not read: said');
    assert.deepEqual([see('ev-paddle', 2), see('ev-kites', 1), wire.asks.length], [listDrawn('2 of 4'), listDrawn('1 of 4'), 5]);
    await wire.asks[4].land(answerOf(200, { guests: ANSWERED.slice(2, 3) }));
    await wire.asks[3].land(answerOf(200, { guests: ANSWERED }));
    assert.equal(see('ev-kites', 1), listDrawn('1 of 4', guestDrawn(TOMK, 'in', COMING)), 'a late answer that lands after the event’s own: dropped, and its own list left as it was');
    assert.deepEqual(wire.asks.map(({ url }) => url), ['ev-canoe', 'ev-kites', 'ev-canoe', 'ev-paddle', 'ev-kites'].map((event) => `${ANSWERS_AT}?event=${event}`));
    assert.deepEqual(wire.logged, ['who answered: the read failed — it never reached the answers’ route']);
  });

  // where it stands: the opened event of the canoe trip (ahead), of the paddle (gone by), of a row its hosted part is refused on, and of the stay, which hosts none
  const { sheet } = await TRIP;
  const boxOf = (kind: string, book?: BookWord): string => {
    const time: TimeTileRow | undefined = timeTileRowOf(timeTileId(one(sheet.sheet.filter((row) => row.description === kind), `row of ${kind}`)), sheet.sheet, { recording: sheet.recording, editing: sheet.editing });
    if (time === undefined || !time.found) return assert.fail(`${kind}: found behind its own tile`);
    return renderToStaticMarkup(React.createElement(TimeRowBox, { time: book === undefined ? time : { ...time, row: { ...time.row, book } }, onSaved: () => undefined }));
  };
  const ahead = boxOf('Canoe Trip');
  assert.match(ahead, new RegExp(`<textarea data-time-invite="true"[^>]*>${INVITE}</textarea></div><div data-time-guests="true">`), 'under the invite');
  assert.ok(ahead.includes(`${INVITE}</textarea></div>${listDrawn('3 of 6')}</div>`), 'the last of the hosted part, and the time sheet’s own count until it is read');
  assert.ok(boxOf('Dawn Paddle').includes(`</textarea></div>${listDrawn('2 of 4')}</div>`), 'an event gone by: who answered it, all the same');
  const refusal = `<p class="${STATE}" data-time-refusal="host">${esc(hostPersonalWords(BOOK_WORDS.personal))}</p></div>`;
  assert.ok(boxOf('Canoe Trip', BOOK_WORDS.trading).includes(`</textarea></div>${listDrawn('3 of 6')}${refusal}`), 'and before the refusal, where the row’s hosted part is refused');
  assert.equal(count(boxOf('Harbor Hostel'), 'data-time-guests'), 0, 'a row that hosts none: not drawn');
  assert.equal(count(code(BOX), '{row.host !== null && <TimeGuests eventId={row.host.id} spots={row.host.spots} going={row.host.going} />}'), 1);
});

// ── G13 · THE PRIVACY LINE, THE LAW AND THE LOOK ─────────────────────────────────────────────────────────────────────────────

test('G13 THE PRIVACY LINE, THE LAW AND THE LOOK: under 4. Data Sharing, after its paragraph, the one line word for word, and the page’s date the day it was written; the front door law names five files, the read of who is going by ruling, and refuses its going and a sixth; the four rules on the event card’s line, exact, every colour a token', () => {
  const page = code(PRIVACY).split('\n').map((line) => line.trim());
  const at = page.findIndex((line) => line.endsWith('>4. Data Sharing</h2>'));
  assert.ok(at > 0 && page[at + 1].startsWith('<p>We do not sell your personal information.'));
  assert.equal(page[at + 2], '<p>When you join an event, other signed-in users see your first name, last initial and picture, and the host sees your answer.</p>');
  assert.ok(page[at + 3].startsWith('<h2 ') && page[at + 3].includes('>5. AI Features'), 'and nothing more under it');
  assert.deepEqual(page.filter((line) => line.includes('Last updated')), ['<p className="text-sm text-text-muted mb-8">Last updated: December 29, 2026</p>']); // SERVICE-PAY-01 (2026-12-29): re-pointed — the page is dated again, for its paragraph on a saved card

  // the law: its own code, run over the tree
  const law = one(code(LAW).split('\n').filter((line) => line.includes(`const FE = '${READ}'; `)), 'front door clause').trimEnd();
  assert.ok(law.startsWith('}); { const before = violations.length; ') && law.includes('const LOADERS = [FL, FM, FD, FG, FE].sort();'));
  const js = ts.transpileModule(law.slice('}); '.length), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const run = (files: readonly { readonly file: string; readonly src: string }[]): { violations: string[]; said: string[] } => {
    const [violations, said]: [string[], string[]] = [[], []];
    new Function('violations', 'srcFiles', 'console', js)(violations, files, { log: (words: string) => { said.push(words); } });
    return { violations, said };
  };
  const clean = run(TREE);
  assert.deepEqual(clean.violations, []);
  assert.ok(one(clean.said, 'line').includes(`and the read of who is going (${READ} — by ruling, EVENTGUESTS-01 2026-12-24: each of the two asks the kept answer whether a trip page hands an event, and answers nothing of a row) that names loadLiveStops`));
  const FOUR = ['src/app/api/operations/hosted-events/guests/route.ts', 'src/app/my-trip/[id]/page.tsx', 'src/lib/liveStopsFrontDoor.ts', 'src/lib/liveStopsLoad.ts'];
  const sentence = (named: readonly string[]): string => `front door law: loadLiveStops is named by [${[...named].sort().join(', ')}] — exactly five files under src, tests apart: the loader itself (${FOUR[3]}), the live stop page (${FOUR[1]}), ${FOUR[2]} and, by ruling (HOST-05b, 2026-12-19), the guests’ route (${FOUR[0]}) and, by ruling (EVENTGUESTS-01, 2026-12-24), the read of who is going (${READ}), each of which asks the kept answer one question — does a trip page hand this event (guestMoves.ts eventHandedOf) — and answers nothing of a row; another reader of the owner rows is a ruling, not an import (HOME-LIVE-01)`;
  assert.deepEqual(run(TREE.filter(({ file }) => file !== READ)).violations, [sentence(FOUR)], 'the read gone: refused');
  const SIXTH = 'src/lib/madeUpReader.ts';
  assert.deepEqual(run([...TREE, { file: SIXTH, src: "import { loadLiveStops } from './liveStopsLoad';" }]).violations, [sentence([...FOUR, READ, SIXTH])], 'a sixth: refused');
  assert.equal(count(comments(LAW), `THE RULING (EVENTGUESTS-01, Alex, 2026-12-24): the read of who is going (${READ}) is a fifth, by ruling`), 1);

  // the look: four rules, on the event card's line, tokens alone
  const LOOK: readonly (readonly [name: string, declarations: string])[] = [
    ['people', 'display: flex; flex-wrap: wrap; gap: 8px 14px; margin: 6px 0 0; padding: 0; list-style: none;'],
    ['person', 'display: flex; align-items: center; gap: 7px; min-width: 0; max-width: 100%; font-size: 14px; line-height: 1.3; color: var(--ts-fs-ink);'],
    ['face', 'display: flex; align-items: center; justify-content: center; flex: none; width: 26px; height: 26px; border-radius: 999px; object-fit: cover; background-color: var(--ts-ps-art-2); font-size: 12px; font-weight: 600; color: var(--ts-hero-violet-2);'],
    ['who', 'min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'],
  ];
  const css = code(GLOBALS);
  assert.ok(one(css.split('\n').filter((line) => line.startsWith('.ts-live .ts-live-events__money {')), 'line of the event card').includes(LOOK.map(([name, declarations]) => `.ts-live .ts-live-events__${name} { ${declarations} }`).join(' ')), 'the four, on the event card’s line');
  for (const [name, declarations] of LOOK) {
    assert.equal(count(css, `ts-live-events__${name} `), 1, `${name}: one rule`);
    for (const [, value] of declarations.matchAll(/(?:^|; )(?:background-)?color: ([^;]+)/g)) {
      const token = /^var\((--[\w-]+)\)$/.exec(value);
      assert.ok(token !== null && css.includes(`  ${token[1]}:`), `${name}: ${value} is a token of the sheet’s own`);
    }
  }
});
