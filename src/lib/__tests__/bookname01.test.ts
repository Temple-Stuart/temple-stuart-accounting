/**
 * BOOKNAME-01 (2026-12-20) — RENAME A BOOK.
 *
 * A book's name can be changed on the Chart of accounts page (src/app/chart-of-accounts/page.tsx): each book's section
 * opens with a Rename box (src/components/books/RenameBook.tsx — the name, Save and Cancel), whose one write
 * (src/components/books/bookWrites.ts renameBook) is PATCH /api/entities (src/app/api/entities/route.ts). The route keeps
 * POST's own gate — the verified cookie, the users row, tab:books: 401, 404 and the tab's answer before any read of a
 * book — then the id (a non-empty string), the name by the one name rule creation uses (src/lib/entities/setup.ts
 * entityNameOf), the caller's book read where { id, userId } (a defensive 404), a name another of the caller's books
 * holds in any case refused in creation's words (setup.ts renameEntity), and the name written alone, where
 * { id, userId } (src/lib/entities/prismaEntityDb.ts rename). On the page a refusal is said beside the box and nothing on
 * the page changes; a save reloads the page's books, so every title reads the saved name.
 *
 *   N1 THE GATE · N2 THE NAME RULE · N3 THE CALLER'S BOOK · N4 DUPLICATES · N5 THE WRITE · N6 THE PAGE
 *
 * Made-up everything: the users and their addresses, the books, their names and their ids.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, functionBody } from '../sourceText';
import { signCookie, verifyCookie } from '../cookie-auth';
import { failClosed } from '../http/failClosed';
import { ValidationError } from '../errors/ValidationError';
import { ENTITY_NAME_MAX } from '../entities/kinds';
import * as setup from '../entities/setup';
import { alreadyNamedWords, createEntity, entityNameOf, parseNewEntity, type EntityDb } from '../entities/setup';
import * as entityPort from '../entities/prismaEntityDb';
import * as scheme from '../coa/scheme';
import RenameBook from '@/components/books/RenameBook';
import { RENAME_SIGNED_OUT_WORDS, renameBook } from '@/components/books/bookWrites';

const ROUTE = 'src/app/api/entities/route.ts';
const SETUP = 'src/lib/entities/setup.ts';
const PORT = 'src/lib/entities/prismaEntityDb.ts';
const PAGE = 'src/app/chart-of-accounts/page.tsx';
const BOX = 'src/components/books/RenameBook.tsx';
const WRITES = 'src/components/books/bookWrites.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;
process.env.JWT_SECRET ??= 'bookname01 made-up key'; // the cookie's key for this run, made up (auth01.test.ts's way)

// ── The world ────────────────────────────────────────────────────────────────────────────────────────────────────────

interface User { readonly id: string; readonly email: string }
const OTTER: User = { id: 'user-otter', email: 'otter@made-up.test' };
const HERON: User = { id: 'user-heron', email: 'heron@made-up.test' };
/** An address whose cookie verifies, with no users row. */
const MOTH_EMAIL = 'moth@made-up.test';

interface Row { id: string; userId: string; name: string; entity_type: string; is_default: boolean }
const bookRow = (id: string, userId: string, name: string, entity_type: string, is_default: boolean): Row => ({ id, userId, name, entity_type, is_default });
/** Otter's two books, and Heron's one. */
const rowsOf = (): Row[] => [
  bookRow('book-pine', OTTER.id, 'Pine studio', 'sole_prop', false),
  bookRow('book-oak', OTTER.id, 'Oak home', 'personal', true),
  bookRow('book-cedar', HERON.id, 'Cedar yard', 'sole_prop', true),
];

interface World {
  readonly cookie: string | null;
  readonly tab: boolean;
  readonly users: readonly User[];
  readonly rows: Row[];
  /** Every gate step, read and write, in order. */
  readonly calls: string[];
  /** Each read of a book: its where, as the route asked it. */
  readonly asked: { readonly call: string; readonly where: Readonly<Record<string, unknown>> }[];
  /** Each write: its where and its data. */
  readonly writes: { readonly where: Readonly<Record<string, unknown>>; readonly data: Readonly<Record<string, unknown>> }[];
  /** What reached the catch-all as a fault (a refusal is not one). */
  readonly faults: unknown[];
}
const worldOf = (cookie: string | null, over: { readonly rows?: Row[]; readonly tab?: boolean } = {}): World =>
  ({ cookie, tab: over.tab ?? true, users: [OTTER, HERON], rows: over.rows ?? rowsOf(), calls: [], asked: [], writes: [], faults: [] });
const otterWorld = (over: { readonly rows?: Row[]; readonly tab?: boolean } = {}): World => worldOf(signCookie(OTTER.email), over);

/** A where as the entity port asks it: id and userId by value (or `not`), the name by equals — case-insensitive only when asked. Anything else is the stand-in's refusal. */
const matches = (row: Row, where: Readonly<Record<string, unknown>>): boolean => Object.entries(where).every(([key, want]) => {
  if (key === 'id' || key === 'userId') {
    if (typeof want === 'string') return row[key] === want;
    const keys = typeof want === 'object' && want !== null ? Object.keys(want) : [];
    if (keys.length === 1 && keys[0] === 'not') return row[key] !== (want as { readonly not: unknown }).not;
    return assert.fail(`entities: a ${key} filter this stand-in does not read — ${JSON.stringify(want)}`);
  }
  if (key === 'name') {
    const filter = (typeof want === 'object' && want !== null ? want : {}) as { readonly equals?: unknown; readonly mode?: unknown };
    if (typeof filter.equals !== 'string') return assert.fail(`entities: a name filter this stand-in does not read — ${JSON.stringify(want)}`);
    if (filter.mode === 'insensitive') return row.name.toLowerCase() === filter.equals.toLowerCase();
    if (filter.mode === undefined) return row.name === filter.equals;
    return assert.fail(`entities: a name mode this stand-in does not read — ${JSON.stringify(filter.mode)}`);
  }
  return assert.fail(`entities: a filter on ${key} this stand-in does not read`);
});
const picked = (row: Row, select: Readonly<Record<string, boolean>>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(select).filter(([, on]) => on).map(([key]) => [key, row[key as keyof Row]]));

/** The database as the route reaches it: the users row by address, the books by their where — the first match in row order, as findFirst answers. */
function prismaOf(world: World) {
  return {
    users: {
      findFirst: async (args: { readonly where: { readonly email: string }; readonly select: { readonly id: true } }) => { // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
        world.calls.push('users.findFirst');
        assert.equal(typeof args.where.email, 'string');
        const user = world.users.find((u) => u.email === args.where.email);
        return user === undefined ? null : { id: user.id };
      },
    },
    entities: {
      findFirst: async (args: { readonly where: Readonly<Record<string, unknown>>; readonly select: Readonly<Record<string, boolean>> }) => {
        world.calls.push('entities.findFirst');
        world.asked.push({ call: 'entities.findFirst', where: args.where });
        const row = world.rows.find((r) => matches(r, args.where));
        return row === undefined ? null : picked(row, args.select);
      },
      findMany: async (args: { readonly where: Readonly<Record<string, unknown>>; readonly select: Readonly<Record<string, boolean>>; readonly orderBy: { readonly name: 'asc' } }) => {
        world.calls.push('entities.findMany');
        world.asked.push({ call: 'entities.findMany', where: args.where });
        assert.deepEqual(args.orderBy, { name: 'asc' });
        return world.rows.filter((r) => matches(r, args.where)).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)).map((r) => picked(r, args.select));
      },
      update: async (args: { readonly where: Readonly<Record<string, unknown>>; readonly data: Readonly<Record<string, unknown>>; readonly select: Readonly<Record<string, boolean>> }) => {
        world.calls.push('entities.update');
        world.writes.push({ where: args.where, data: args.data });
        assert.equal(typeof args.where.id, 'string', 'an update names its row by id — the unique key');
        const hit = world.rows.filter((r) => matches(r, args.where));
        if (hit.length !== 1) throw Object.assign(new Error('Record to update not found.'), { code: 'P2025' });
        Object.assign(hit[0], args.data);
        return picked(hit[0], args.select);
      },
    },
  };
}

// ── The route, run ───────────────────────────────────────────────────────────────────────────────────────────────────

interface Answer { readonly status: number; readonly body: Readonly<Record<string, unknown>> }
/** The route's seven imports: the gate's three helpers, the database, the envelope, and the entity rules and port. */
const ROUTE_IMPORTS = ['next/server', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/auth-helpers', '@/lib/entities/setup', '@/lib/entities/prismaEntityDb'];
/** The tab gate's refusal as this run's stand-in answers it — the real one's shape (auth-helpers.ts requireTabAccess), its words made up. */
const TAB_REFUSED: Answer = { status: 403, body: { error: 'Tab not unlocked', tab: 'tab:books', message: 'Made-up words: the books module is locked for this run.' } };
const ID_WORDS = 'id is required — the id of the entity to rename';
const NOT_FOUND: Answer = { status: 404, body: { error: 'Entity not found' } };
const refusedName = (words: string, status: number): Answer => ({ status, body: { ok: false, stage: 'Entity rename', error: words, message: words, field: 'name' } });

type Route = { readonly GET: () => Promise<Answer>; readonly POST: (request: unknown) => Promise<Answer>; readonly PATCH: (request: unknown) => Promise<Answer> };
let routeJs: string | null = null;
/** The route's own code, compiled and run over stand-ins: the database and the gate's helpers stand-ins; the entity rules, the port and the envelope the real ones. */
function routeOf(world: World): Route {
  const hand = (name: string): unknown => {
    if (!ROUTE_IMPORTS.includes(name)) throw new Error(`bookname01: ${ROUTE} imports ${name} — not one of the ${ROUTE_IMPORTS.length} it is handed`);
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Record<string, unknown>, init?: { readonly status: number }): Answer => ({ status: init === undefined ? 200 : init.status, body }) } };
      // The real envelope (failClosed): a ValidationError's own words at its own status; anything else a fault, kept here.
      case '@/lib/http/failClosedResponse': return {
        failClosedResponse: (stage: string, message: string, error: unknown, status = 500): Answer => {
          if (!(error instanceof ValidationError)) world.faults.push(error);
          const failed = failClosed(stage, message, error, status);
          return { status: failed.status, body: failed.body as unknown as Record<string, unknown> };
        },
      };
      case '@/lib/prisma': return { prisma: prismaOf(world) };
      // The cookie as the gate reads it: none, or its signature checked by the real verifyCookie under the run's key.
      case '@/lib/cookie-auth': return {
        getVerifiedEmail: async (): Promise<string | null> => {
          world.calls.push('cookie');
          if (world.cookie === null) return null;
          const email = verifyCookie(world.cookie);
          return email === null ? null : email.toLowerCase();
        },
      };
      case '@/lib/auth-helpers': return {
        requireTabAccess: async (userId: string, tabKey: string): Promise<Answer | null> => {
          world.calls.push(`tab ${tabKey} for ${userId}`);
          return world.tab ? null : TAB_REFUSED;
        },
      };
      case '@/lib/entities/setup': return setup;
      case '@/lib/entities/prismaEntityDb': return entityPort;
      default: return assert.fail(`no module for ${name}`);
    }
  };
  if (routeJs === null) routeJs = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', routeJs)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((key) => key !== '__esModule').sort(), ['GET', 'PATCH', 'POST'], `${ROUTE} exports GET, POST and PATCH`);
  return exported as unknown as Route;
}

/** One PATCH, its body as the request's JSON. */
const patch = (world: World, body: unknown): Promise<Answer> => routeOf(world).PATCH({ json: async () => body });
/** One PATCH whose body is not JSON. */
const patchNotJson = (world: World): Promise<Answer> => routeOf(world).PATCH({ json: async () => { throw new SyntaxError('Unexpected token o in JSON at position 1'); } });
const nameOf = (answer: Answer): unknown => (answer.body.entity as { readonly name?: unknown } | undefined)?.name;

// ── N1 THE GATE ──────────────────────────────────────────────────────────────────────────────────────────────────────

test('N1 THE GATE — PATCH is POST’s own gate, in its order, word for word: the verified cookie (none, or one whose signature fails → 401), the users row (none → 404), tab:books (refused → the tab gate’s own answer) — each before the body is read or a book is, and nothing written', async () => {
  const route = code(ROUTE);
  const patchCode = functionBody(route, 'PATCH');
  const postCode = functionBody(route, 'POST');
  assert.ok(patchCode !== null && postCode !== null);
  const START = 'const userEmail = await getVerifiedEmail();';
  const END = 'if (tabGate) return tabGate;';
  // White space collapsed: code() leaves a blank where each comment stood, and PATCH's tab-gate comment is not POST's.
  const gateOf = (body: string): string => body.slice(body.indexOf(START), body.indexOf(END) + END.length).replace(/\s+/g, ' ');
  assert.ok(patchCode.startsWith('export async function PATCH(request: Request) {\n  try {\n    const userEmail = await getVerifiedEmail();'), 'the gate first');
  assert.equal(gateOf(patchCode), gateOf(postCode), 'POST’s gate, word for word');
  assert.match(gateOf(patchCode), /const tabGate = await requireTabAccess\(user\.id, 'tab:books'\);/);
  assert.ok(patchCode.indexOf(END) < patchCode.indexOf('request.json()'), 'the body read after the gate');
  assert.ok(patchCode.indexOf(END) < patchCode.indexOf('prismaEntityDb('), 'the books after the gate');
  assert.match(patchCode, /\} catch \(error\) \{\s*return failClosedResponse\('Entity rename', 'Failed to rename the entity', error\);\s*\}\s*\}$/, 'failures through failClosedResponse, as GET and POST');

  const sent = { id: 'book-oak', name: 'Oak garden' };
  // No cookie.
  const none = worldOf(null);
  assert.deepEqual(await patch(none, sent), { status: 401, body: { error: 'Unauthorized' } });
  // A cookie whose signature was changed, one signed under another key, and one with no signature.
  const good = signCookie(OTTER.email);
  const bad = [`${good.slice(0, -1)}${good.endsWith('0') ? '1' : '0'}`, `${OTTER.email}.${'f'.repeat(64)}`, OTTER.email].map((cookie) => worldOf(cookie));
  for (const w of bad) assert.deepEqual(await patch(w, sent), { status: 401, body: { error: 'Unauthorized' } });
  for (const w of [none, ...bad]) assert.deepEqual(w.calls, ['cookie'], 'nothing read but the cookie');
  // A cookie that verifies, and no users row.
  const moth = worldOf(signCookie(MOTH_EMAIL));
  assert.deepEqual(await patch(moth, sent), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(moth.calls, ['cookie', 'users.findFirst']);
  // tab:books refused: its own answer, whole.
  const locked = otterWorld({ tab: false });
  assert.deepEqual(await patch(locked, sent), TAB_REFUSED);
  assert.deepEqual(locked.calls, ['cookie', 'users.findFirst', `tab tab:books for ${OTTER.id}`]);
  for (const w of [none, ...bad, moth, locked]) {
    assert.deepEqual(w.asked, [], 'no book read');
    assert.deepEqual(w.writes, [], 'nothing written');
    assert.deepEqual(w.rows, rowsOf(), 'every book as it was');
  }
  // Through the gate, the books follow it.
  const open = otterWorld();
  assert.equal((await patch(open, sent)).status, 200);
  assert.deepEqual(open.calls, ['cookie', 'users.findFirst', `tab tab:books for ${OTTER.id}`, 'entities.findFirst', 'entities.findFirst', 'entities.update']);
  assert.deepEqual(open.faults, []);
});

// ── N2 THE NAME RULE ─────────────────────────────────────────────────────────────────────────────────────────────────

test('N2 THE NAME RULE — one function, entityNameOf, which creation and the rename both call: a blank or white-space name → 400 by field name; one over ENTITY_NAME_MAX → 400; the name trimmed and its white space collapsed as creation trims it — the same words and the same name either way, the rename refused before any book is read', async () => {
  // By content: the rule's words live in entityNameOf alone; parseNewEntity and PATCH each call it once.
  const setupCode = code(SETUP);
  const rule = functionBody(setupCode, 'entityNameOf');
  assert.ok(rule !== null);
  assert.equal(count(setupCode, "'name is required'"), 1, 'the required words once');
  assert.equal(count(setupCode, 'name is longer than ${ENTITY_NAME_MAX} characters'), 1, 'the too-long words once');
  assert.ok(rule.includes("throw new ValidationError('name is required', { field: 'name' });"));
  assert.ok(rule.includes("throw new ValidationError(`name is longer than ${ENTITY_NAME_MAX} characters`, { field: 'name' });"));
  assert.ok(rule.includes("const name = typeof raw === 'string' ? norm(raw) : '';"), 'norm — creation’s trim');
  assert.equal(count(functionBody(setupCode, 'parseNewEntity') ?? '', 'entityNameOf(b.name)'), 1, 'creation calls it');
  assert.equal(count(functionBody(code(ROUTE), 'PATCH') ?? '', 'entityNameOf(body.name)'), 1, 'the rename calls it');
  assert.equal(count(code(ROUTE), 'name is required'), 0, 'and the route keeps no copy of its words');
  assert.equal(count(code(ROUTE), 'ENTITY_NAME_MAX'), 0);

  const longest = 'w'.repeat(ENTITY_NAME_MAX);
  const cases: readonly { readonly sent: unknown; readonly saved?: string; readonly words?: string }[] = [
    { sent: '', words: 'name is required' },
    { sent: '   ', words: 'name is required' },
    { sent: ' \t\n ', words: 'name is required' },
    { sent: undefined, words: 'name is required' },
    { sent: 42, words: 'name is required' },
    { sent: `${longest}x`, words: `name is longer than ${ENTITY_NAME_MAX} characters` },
    { sent: longest, saved: longest },
    { sent: '  Willow   desk  ', saved: 'Willow desk' },
    // Longer than the rule as sent, within it once collapsed — as creation counts it.
    { sent: `${'w'.repeat(ENTITY_NAME_MAX - 2)}    q `, saved: `${'w'.repeat(ENTITY_NAME_MAX - 2)} q` },
  ];
  for (const c of cases) {
    // Creation.
    if (c.words !== undefined) {
      assert.throws(() => parseNewEntity({ entity_type: 'personal', name: c.sent }), (e: unknown) => e instanceof ValidationError && e.status === 400 && e.field === 'name' && e.message === c.words);
      assert.throws(() => entityNameOf(c.sent), (e: unknown) => e instanceof ValidationError && e.status === 400 && e.field === 'name' && e.message === c.words);
    } else {
      assert.equal(parseNewEntity({ entity_type: 'personal', name: c.sent }).name, c.saved);
      assert.equal(entityNameOf(c.sent), c.saved);
    }
    // The rename.
    const w = otterWorld();
    const answer = await patch(w, { id: 'book-oak', name: c.sent });
    if (c.words !== undefined) {
      assert.deepEqual(answer, refusedName(c.words, 400));
      assert.deepEqual(w.asked, [], 'refused before any book is read');
      assert.deepEqual(w.writes, []);
    } else {
      assert.equal(answer.status, 200);
      assert.equal(nameOf(answer), c.saved);
      assert.deepEqual(w.writes.map((x) => x.data), [{ name: c.saved }]);
    }
    assert.deepEqual(w.faults, [], 'a refusal is not a fault');
  }
});

// ── N3 THE CALLER'S BOOK ─────────────────────────────────────────────────────────────────────────────────────────────

test('N3 THE CALLER’S BOOK — the book read where { id, userId }: another user’s book, or an id no book has, answers the same defensive 404 and nothing is written; a missing, empty or non-string id → 400 by field id (before the name), a body that is not JSON → 400 by field body — no book read; every read and the write the caller’s, the write where { id, userId }', async () => {
  // Another user's book.
  const theirs = otterWorld();
  assert.deepEqual(await patch(theirs, { id: 'book-cedar', name: 'Cedar shed' }), NOT_FOUND);
  assert.deepEqual(theirs.asked, [{ call: 'entities.findFirst', where: { id: 'book-cedar', userId: OTTER.id } }], 'read where { id, userId }');
  assert.deepEqual(theirs.writes, [], 'nothing written');
  assert.deepEqual(theirs.rows, rowsOf(), 'Heron’s book as it was');
  // An id no book has: the same answer — it says nothing of whose.
  const nowhere = otterWorld();
  assert.deepEqual(await patch(nowhere, { id: 'book-none', name: 'Cedar shed' }), NOT_FOUND);
  assert.deepEqual(nowhere.writes, []);
  // No id: refused by field, before the name is read and before any book is.
  for (const sent of [{ name: 'Oak garden' }, { name: '' }, { id: '', name: 'Oak garden' }, { id: 42, name: 'Oak garden' }, { id: null, name: 'Oak garden' }, 'book-oak', null, ['book-oak'], 7]) {
    const w = otterWorld();
    assert.deepEqual(await patch(w, sent), { status: 400, body: { error: 'Validation', field: 'id', message: ID_WORDS } }, JSON.stringify(sent));
    assert.deepEqual(w.asked, []);
    assert.deepEqual(w.writes, []);
  }
  // A body that is not JSON: refused by name, never read as an empty body.
  const garbled = otterWorld();
  assert.deepEqual(await patchNotJson(garbled), { status: 400, body: { error: 'Validation', field: 'body', message: 'Invalid JSON body' } });
  assert.deepEqual(garbled.asked, []);
  assert.deepEqual(garbled.writes, []);
  // The caller's own book: both reads and the write theirs.
  const own = otterWorld();
  assert.equal((await patch(own, { id: 'book-oak', name: 'Oak garden' })).status, 200);
  assert.deepEqual(own.asked.map((a) => a.where.userId), [OTTER.id, OTTER.id], 'both reads the caller’s');
  assert.deepEqual(own.writes.map((x) => x.where), [{ id: 'book-oak', userId: OTTER.id }], 'the write where { id, userId }');
  assert.deepEqual(own.rows.filter((r) => r.userId === HERON.id), rowsOf().filter((r) => r.userId === HERON.id), 'nothing of Heron’s touched');
  for (const w of [theirs, nowhere, garbled, own]) assert.deepEqual(w.faults, []);
});

// ── N4 DUPLICATES ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Creation's port, far enough to reach its duplicate check: the caller's books by name, in any case. */
const creationDbOf = (rows: readonly Row[]): EntityDb => ({
  count: async () => assert.fail('creation went past its duplicate check'),
  findByName: async (userId: string, name: string, leaveOut: string | null) => {
    assert.equal(leaveOut, null, 'creation passes no book over');
    return rows.find((r) => r.userId === userId && r.name.toLowerCase() === name.toLowerCase()) ?? null;
  },
  insert: async () => assert.fail('creation went past its duplicate check'),
  chart: {} as EntityDb['chart'],
  insertTaxMapping: async () => assert.fail('creation went past its duplicate check'),
  markInitialized: async () => assert.fail('creation went past its duplicate check'),
});

test('N4 DUPLICATES — a name another of the caller’s books holds, in any case → 409 in createEntity’s own words, nothing written; the book’s own name in another case → saved; another user’s name is no duplicate; the book itself is passed over in the search — never after it', async () => {
  // Creation's own refusal of the same name.
  let created: unknown = null;
  try {
    await createEntity(creationDbOf(rowsOf()), { userId: OTTER.id, body: { name: 'PINE STUDIO', entity_type: 'sole_prop' }, taxYear: 2033 });
  } catch (error) {
    created = error;
  }
  assert.ok(created instanceof ValidationError && created.status === 409 && created.field === 'name');
  assert.equal(created.message, 'you already have an entity named "Pine studio"');
  assert.equal(alreadyNamedWords('Pine studio'), created.message, 'one sentence, two callers');
  assert.equal(count(code(SETUP), 'you already have an entity named'), 1);

  for (const sent of ['Pine studio', 'PINE STUDIO', 'pine studio', '  pine   STUDIO ']) {
    const w = otterWorld();
    assert.deepEqual(await patch(w, { id: 'book-oak', name: sent }), refusedName(created.message, 409), sent);
    assert.deepEqual(w.writes, [], 'nothing written');
    assert.deepEqual(w.rows, rowsOf(), 'every book as it was');
    assert.deepEqual(w.faults, []);
  }
  // The search: the caller's books, the name in any case, the book being renamed passed over in the where itself.
  const asked = otterWorld();
  await patch(asked, { id: 'book-oak', name: 'PINE STUDIO' });
  assert.deepEqual(asked.asked, [
    { call: 'entities.findFirst', where: { id: 'book-oak', userId: OTTER.id } },
    { call: 'entities.findFirst', where: { userId: OTTER.id, name: { equals: 'PINE STUDIO', mode: 'insensitive' }, id: { not: 'book-oak' } } },
  ]);
  // Its own name in another case: saved, as sent.
  const own = otterWorld();
  const answer = await patch(own, { id: 'book-pine', name: 'PINE STUDIO' });
  assert.equal(answer.status, 200);
  assert.equal(nameOf(answer), 'PINE STUDIO');
  assert.equal(own.rows.find((r) => r.id === 'book-pine')?.name, 'PINE STUDIO');
  // Another user's name: no duplicate of the caller's.
  const heronsName = otterWorld();
  assert.equal(nameOf(await patch(heronsName, { id: 'book-oak', name: 'cedar YARD' })), 'cedar YARD');
  // Passed over in the search, never after it: two books of the caller's whose names differ only in case (as only a
  // hand-run seed could leave them), the one renamed first in row order — the other still refuses the name.
  const pair = otterWorld({ rows: [bookRow('book-elm', OTTER.id, 'Elm desk', 'personal', true), bookRow('book-elm-2', OTTER.id, 'ELM DESK', 'personal', false)] });
  assert.deepEqual(await patch(pair, { id: 'book-elm', name: 'elm desk' }), refusedName(alreadyNamedWords('ELM DESK'), 409));
  assert.deepEqual(pair.writes, []);
});

// ── N5 THE WRITE ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('N5 THE WRITE — entities.name alone, where { id, userId }: one write, its data the name and nothing else (an entity_type, is_default or userId sent beside it is not read), and the answer { entity: { id, name, entity_type, is_default } }', async () => {
  const w = otterWorld();
  const answer = await patch(w, { id: 'book-oak', name: '  Oak   garden ', entity_type: 'sole_prop', is_default: false, userId: HERON.id });
  assert.deepEqual(answer, { status: 200, body: { entity: { id: 'book-oak', name: 'Oak garden', entity_type: 'personal', is_default: true } } });
  assert.deepEqual(w.writes, [{ where: { id: 'book-oak', userId: OTTER.id }, data: { name: 'Oak garden' } }]);
  assert.deepEqual(w.rows, rowsOf().map((r) => (r.id === 'book-oak' ? { ...r, name: 'Oak garden' } : r)), 'the name alone moved');
  assert.deepEqual(w.calls.filter((c) => c.startsWith('entities.')), ['entities.findFirst', 'entities.findFirst', 'entities.update'], 'the book, the name search, the one write');
  // By content: the port's read and its one write, each where { id, userId }.
  const port = code(PORT);
  assert.equal(count(port, 'client.entities.update('), 1);
  assert.match(port, /findOwn: \(uid, id\) => client\.entities\.findFirst\(\{ where: \{ id, userId: uid \}, select: SELECT \}\),/);
  assert.match(port, /rename: \(uid, id, name\) => client\.entities\.update\(\{ where: \{ id, userId: uid \}, data: \{ name \}, select: SELECT \}\),/);
  assert.match(functionBody(code(ROUTE), 'PATCH') ?? '', /return NextResponse\.json\(\{ entity: \{ id: renamed\.id, name: renamed\.name, entity_type: renamed\.entity_type, is_default: renamed\.is_default \} \}\);/);
});

// ── N6 THE PAGE ──────────────────────────────────────────────────────────────────────────────────────────────────────

type El = React.ReactElement<Record<string, unknown>>;
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
const unescape = (html: string): string => html.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
const dispatcherHolder = (): { current: unknown } =>
  (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;

/** A component run as React runs it, as far as these two need (blog02.test.ts E5’s way, grown): its states kept in call order; after each draw, every effect whose deps changed runs, its last cleanup first. */
function mounted<P>(component: (props: P) => React.ReactNode, props: P) {
  const states: unknown[] = [];
  const effects: { deps: readonly unknown[] | undefined; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let first = true;
  const draw = (): React.ReactNode => {
    let s = 0;
    let e = 0;
    const dispatcher = {
      useState: (initial: unknown) => {
        const at = s++;
        if (first) states[at] = initial;
        return [states[at], (next: unknown) => { states[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(states[at]) : next; }];
      },
      useEffect: (run: () => unknown, deps?: readonly unknown[]) => {
        const at = e++;
        const was = effects[at];
        if (was === undefined) { effects[at] = { deps, cleanup: undefined, run }; return; }
        const same = deps !== undefined && was.deps !== undefined && deps.length === was.deps.length && deps.every((d, i) => Object.is(d, (was.deps as readonly unknown[])[i]));
        if (!same) { was.deps = deps; was.run = run; }
      },
    };
    const holder = dispatcherHolder();
    const before = holder.current;
    holder.current = dispatcher;
    let tree: React.ReactNode;
    try { tree = component(props); } finally { holder.current = before; }
    first = false;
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
/** Let every pending answer land — the route's awaits and the Response bodies. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((resolve) => setImmediate(resolve)); };

/** The page's frame and its other pieces, as stand-ins that are read, never drawn. */
const FRAME = ({ children }: { readonly children?: React.ReactNode }): React.ReactNode => children;
const SECTION = ({ children }: { readonly children?: React.ReactNode }): React.ReactNode => children;
const TABLE = (): null => null;
const SETUP_STEP = (): null => null;
const PAGE_IMPORTS = ['react', '@/components/ui', '@/components/shell/RoomLock', '@/components/bookkeeping/BookkeepingSection', '@/components/bookkeeping/COAManagementTable', '@/components/books/EntitySetup', '@/components/books/RenameBook', '@/lib/coa/scheme'];
/** The page's own code, compiled and run: React, the scheme and the Rename box the real ones. */
function pageOf(): () => React.ReactNode {
  const hand = (name: string): unknown => {
    if (!PAGE_IMPORTS.includes(name)) throw new Error(`bookname01: ${PAGE} imports ${name} — not one of the ${PAGE_IMPORTS.length} it is handed`);
    switch (name) {
      case 'react': return React;
      case '@/components/ui': return { AppLayout: FRAME };
      case '@/components/shell/RoomLock': return { __esModule: true, default: FRAME, useTabLock: (key: string) => { assert.equal(key, 'tab:books'); return { locked: false }; } };
      case '@/components/bookkeeping/BookkeepingSection': return { __esModule: true, default: SECTION };
      case '@/components/bookkeeping/COAManagementTable': return { __esModule: true, default: TABLE };
      case '@/components/books/EntitySetup': return { __esModule: true, default: SETUP_STEP };
      case '@/components/books/RenameBook': return { __esModule: true, default: RenameBook };
      case '@/lib/coa/scheme': return scheme;
      default: return assert.fail(`no module for ${name}`);
    }
  };
  const js = ts.transpileModule(code(PAGE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported.default as () => React.ReactNode;
}

/** The page's requests met by the route itself over the world — GET and PATCH /api/entities, each answered as a Response, JSON at its status. */
function servedFrom(world: World): { readonly sent: string[]; readonly restore: () => void } {
  const sent: string[] = [];
  const before = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? 'GET';
    sent.push(`${method} ${String(input)}`);
    assert.equal(String(input), '/api/entities');
    const route = routeOf(world);
    const answer = method === 'GET' ? await route.GET() : method === 'PATCH' ? await route.PATCH({ json: async () => JSON.parse(String(init?.body)) }) : assert.fail(`a ${method} the page does not send`);
    return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { sent, restore: () => { globalThis.fetch = before; } };
}

/** A box's parts as drawn: its input, its two buttons, its words when it has any. */
const partsOf = (tree: React.ReactNode) => {
  const els = elementsIn(tree);
  const one = (attribute: string): El => {
    const found = els.filter((el) => el.props[attribute] !== undefined);
    assert.equal(found.length, 1, attribute);
    return found[0];
  };
  const refused = els.filter((el) => el.props['data-rename-refused'] !== undefined);
  return {
    input: one('data-rename-input'),
    save: one('data-rename-save'),
    cancel: one('data-rename-cancel'),
    refused: refused.length === 0 ? null : unescape(renderToStaticMarkup(refused[0])),
  };
};
const typeInto = (tree: React.ReactNode, text: string): void => (partsOf(tree).input.props.onChange as (event: { readonly target: { readonly value: string } }) => void)({ target: { value: text } });
const press = (tree: React.ReactNode, button: 'save' | 'cancel'): unknown => (partsOf(tree)[button].props.onClick as () => unknown)();

test('N6 THE PAGE — each book’s section draws its Rename box (the name in an input, Save and Cancel, in the page’s own inline-edit classes); a refusal is said beside the box and nothing on the page changes — no reload, every title as it was; a save hands the page its own reload, so every title reads the saved name; Cancel puts the saved name back — React state alone', async () => {
  const world = otterWorld();
  const served = servedFrom(world);
  try {
    const page = mounted(pageOf(), {});
    page.draw(); // the first draw: the page's read of the books
    await settled();
    const sectionsOf = (tree: React.ReactNode): El[] => elementsIn(tree).filter((el) => el.type === SECTION);
    const titles = (): unknown[] => sectionsOf(page.draw()).map((section) => section.props.title);
    const boxesOf = (tree: React.ReactNode): El[] => sectionsOf(tree).map((section) => {
      const found = elementsIn(section.props.children as React.ReactNode).filter((el) => el.type === RenameBook);
      assert.equal(found.length, 1, 'one box in each section');
      return found[0];
    });
    assert.deepEqual(titles(), ['Oak home — P- chart', 'Pine studio — B- chart']);
    let boxes = boxesOf(page.draw());
    assert.deepEqual(boxes.map((box) => [box.key, (box.props.book as { readonly id: string }).id]), [['Oak home', 'book-oak'], ['Pine studio', 'book-pine']], 'each book its box, keyed by its name');

    // The box, drawn.
    const oak = mounted(RenameBook as (props: Record<string, unknown>) => React.ReactNode, boxes[0].props);
    assert.equal(unescape(renderToStaticMarkup(oak.draw() as React.ReactElement)),
      '<div class="mb-3 flex flex-wrap items-center gap-1.5" data-rename-book="book-oak">'
      + '<label for="rename-book-oak" class="text-[10px] text-text-muted uppercase tracking-wider">Rename</label>'
      + '<input id="rename-book-oak" type="text" class="w-64 max-w-full px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep" data-rename-input="true" value="Oak home"/>'
      + '<button type="button" class="px-2 py-1 text-[10px] font-semibold bg-emerald-500 text-white rounded hover:bg-emerald-600 disabled:opacity-50" data-rename-save="true">Save</button>'
      + '<button type="button" class="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row" data-rename-cancel="true">Cancel</button>'
      + '</div>');

    // A name another book of the caller's holds, in another case: refused — said beside the box, nothing else moves.
    typeInto(oak.draw(), 'PINE STUDIO');
    assert.equal(partsOf(oak.draw()).input.props.value, 'PINE STUDIO');
    await press(oak.draw(), 'save');
    await settled();
    let drawn = partsOf(oak.draw());
    assert.equal(drawn.refused, '<span class="text-[10px] text-red-500" role="alert" data-rename-refused="true">you already have an entity named "Pine studio"</span>', 'the route’s own words, beside the box');
    assert.equal(drawn.input.props.value, 'PINE STUDIO', 'the typed name stays in the box, to be changed');
    assert.equal(drawn.save.props.disabled, false);
    assert.deepEqual(served.sent, ['GET /api/entities', 'PATCH /api/entities'], 'one PATCH, and no read of the books after it');
    assert.deepEqual(titles(), ['Oak home — P- chart', 'Pine studio — B- chart'], 'every title as it was');
    assert.deepEqual(world.rows, rowsOf());

    // Cancel: the saved name back in the box, the words gone.
    press(oak.draw(), 'cancel');
    drawn = partsOf(oak.draw());
    assert.equal(drawn.input.props.value, 'Oak home');
    assert.equal(drawn.refused, null);

    // A free name: saved — the page reads its books again, and every title reads the saved name.
    typeInto(oak.draw(), '  Oak   garden ');
    await press(oak.draw(), 'save');
    await settled();
    assert.equal(partsOf(oak.draw()).refused, null, 'nothing refused');
    page.draw(); // the reload's draw: the read runs again
    await settled();
    assert.deepEqual(served.sent, ['GET /api/entities', 'PATCH /api/entities', 'PATCH /api/entities', 'GET /api/entities'], 'the save, then the page’s own read');
    assert.deepEqual(titles(), ['Oak garden — P- chart', 'Pine studio — B- chart']);
    boxes = boxesOf(page.draw());
    assert.deepEqual(boxes.map((box) => box.key), ['Oak garden', 'Pine studio'], 'keyed by the saved name — the box starts afresh with it');
    assert.equal(partsOf(mounted(RenameBook as (props: Record<string, unknown>) => React.ReactNode, boxes[0].props).draw()).input.props.value, 'Oak garden');
    assert.deepEqual(world.faults, []);
  } finally {
    served.restore();
  }

  // Signed out: the box's write says so in its own words.
  const gone = servedFrom(worldOf(null));
  try {
    assert.deepEqual(await renameBook('book-oak', 'Oak garden'), { ok: false, words: RENAME_SIGNED_OUT_WORDS });
  } finally {
    gone.restore();
  }

  // By content: the page draws the box in each section, handing it the page's own reload; React state alone.
  assert.equal(count(code(PAGE), '<RenameBook key={entity.name} book={entity} onSaved={reload} />'), 1);
  for (const file of [BOX, WRITES]) assert.doesNotMatch(code(file), /localStorage|sessionStorage|document\.cookie|useRouter|useSearchParams|history\.|location\./, `${file}: React state alone`);
  assert.equal(count(code(WRITES), "method: 'PATCH'"), 1, 'one write');
});
