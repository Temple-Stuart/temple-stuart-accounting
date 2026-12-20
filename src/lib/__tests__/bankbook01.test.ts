/**
 * BANKBOOK-01 (2026-12-20) — a bank account's book, stored as the books store it.
 *
 * The book pickers saved a bank account's Business book as 'business'; the books store that type as
 * 'sole_prop', so such an account never tied to the Business book, and a commit from it posted the bank's
 * side on the category's book. Now the pickers and update-entity draw BOOK_WORDS (ledger.ts), the commit
 * route takes the bank's book from bankSideOf alone and refuses a row whose book is not found, and the
 * posting service requires the bank's book and reads the bank's chart row in it alone.
 *
 * The pure rules are run directly; the writer is driven over a small in-memory Prisma double; the routes
 * and the screens are read from source (code(), comments stripped) — the way this repo proves what it
 * cannot execute without a database or a browser. Made-up everything: books, banks, masks, codes, amounts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PrismaClient } from '@prisma/client';
import { code } from '../sourceText';
import { BOOK_KEYS, BOOK_WORDS, bookPickOf, isBookKey } from '../books/bookKeys';
import { BOOK_WORDS as LEDGER_BOOK_WORDS } from '../operations/ledger';
import { bankSideOf, noEntityWords } from '../books/bankSide';
import { commitPlaidTransaction } from '../journal-entry-service';
import { ValidationError } from '../errors/ValidationError';

const PIPELINE = 'src/components/home/BooksPipeline.tsx';
const ACCOUNTS = 'src/components/accounts/AccountsClient.tsx';
const IMPORT = 'src/components/dashboard/ImportDataSection.tsx';
const PICKERS = [PIPELINE, ACCOUNTS, IMPORT];
const UPDATE_ENTITY = 'src/app/api/accounts/update-entity/route.ts';
const COMMIT = 'src/app/api/transactions/commit-to-ledger/route.ts';
const WRITER = 'src/lib/journal-entry-service.ts';

const OPTIONS_LINE = '{BOOK_KEYS.map((key) => <option key={key} value={key}>{BOOK_WORDS[key]}</option>)}';

// ── K1 the pickers ────────────────────────────────────────────────────────────

test('K1 the books a bank account can belong to are BOOK_WORDS: its keys the value stored, its words the label', () => {
  assert.equal(BOOK_WORDS, LEDGER_BOOK_WORDS, 'bookKeys.ts hands on ledger.ts\'s BOOK_WORDS — the one list');
  assert.doesNotMatch(code('src/lib/books/bookKeys.ts'), /'(personal|sole_prop|trading|business|retirement)'/, 'bookKeys.ts types no book');
  assert.deepEqual([...BOOK_KEYS], ['personal', 'sole_prop', 'trading']);
  assert.deepEqual(BOOK_KEYS.map((k) => BOOK_WORDS[k]), ['Personal', 'Business', 'Trading']);
});

test('K1 a saved value outside the keys is never mapped to a book: the picker shows Unassigned', () => {
  for (const k of BOOK_KEYS) assert.equal(bookPickOf(k), k);
  for (const v of ['business', 'retirement', 'Business', 'SOLE_PROP', ' personal', '', null, undefined]) assert.equal(bookPickOf(v), '', `${JSON.stringify(v)} → Unassigned`);
});

test('K1 each of the three pickers draws BOOK_WORDS\' keys and words, typed nowhere else; its value is bookPickOf, its Unassigned option shown when that is empty', () => {
  for (const f of PICKERS) {
    const src = code(f);
    assert.ok(src.includes(OPTIONS_LINE), `${f} draws its options from BOOK_KEYS / BOOK_WORDS`);
    assert.equal(src.split(OPTIONS_LINE).length - 1, 1, `${f} draws them once`);
    assert.doesNotMatch(src, /<option value="(personal|business|sole_prop|trading|retirement)"/, `${f} types no option`);
    assert.doesNotMatch(src, /'business'|'retirement'|"business"|"retirement"/, `${f} names no book outside the list`);
    assert.doesNotMatch(src, /entityType \|\| 'personal'|ENTITY_OPTIONS/, `${f} shows no book the account is not in`);
  }
  assert.match(code(PIPELINE), /const picked = bookPickOf\(acc\.entityType\);[\s\S]*value=\{picked\}[\s\S]*\{picked === '' && <option value="" disabled>\{'⚠'\} Unassigned<\/option>\}/);
  assert.match(code(ACCOUNTS), /value=\{bookPickOf\(row\.entityType\)\}[\s\S]*\{bookPickOf\(row\.entityType\) === '' && <option value="" disabled>unassigned<\/option>\}/);
  assert.match(code(IMPORT), /value=\{bookPickOf\(account\.entityType\)\}[\s\S]*\{bookPickOf\(account\.entityType\) === '' && <option value="" disabled>⚠ Unassigned<\/option>\}/);
  // The pill colours follow the keys: one Record typed by BookKey, and no colour chosen by a typed book name.
  const pipe = code(PIPELINE);
  assert.match(pipe, /const BOOK_PILL: Readonly<Record<BookKey, string>> = \{\s*personal: '[^']+',\s*sole_prop: '[^']+',\s*trading: '[^']+',\s*\};/);
  assert.match(pipe, /const pillColor = picked === '' \? 'bg-orange-100 text-orange-700'\s*: BOOK_PILL\[picked\];/);
});

test('K1 rendered: a select drawn this way over a value saved as \'business\' shows Unassigned, selected — never a book', () => {
  const render = (saved: string | null) => {
    const picked = bookPickOf(saved);
    return renderToStaticMarkup(React.createElement('select', { value: picked, onChange: () => {} },
      picked === '' ? React.createElement('option', { value: '', disabled: true }, 'Unassigned') : null,
      ...BOOK_KEYS.map((key) => React.createElement('option', { key, value: key }, BOOK_WORDS[key]))));
  };
  const old = render('business');
  assert.match(old, /<option value="" disabled="" selected="">Unassigned<\/option>/);
  assert.doesNotMatch(old, /value="(personal|sole_prop|trading)" selected/);
  const business = render('sole_prop');
  assert.match(business, /<option value="sole_prop" selected="">Business<\/option>/);
  assert.doesNotMatch(business, /Unassigned/);
});

// ── K2 update-entity ──────────────────────────────────────────────────────────

test('K2 update-entity accepts exactly the three keys; \'business\', \'retirement\' and anything else are refused', () => {
  for (const k of ['personal', 'sole_prop', 'trading']) assert.equal(isBookKey(k), true, k);
  for (const v of ['business', 'retirement', 'Business', 'Personal', '', ' trading', 'sole-prop', null, undefined, 3, {}]) assert.equal(isBookKey(v), false, JSON.stringify(v));
});

test('K2 update-entity, by content: 401 and 404 before any read of the account; a key outside the list → 400 Invalid entity type; another user\'s account → 404; it writes entityType alone', () => {
  const r = code(UPDATE_ENTITY);
  const at = (s: string) => { const i = r.indexOf(s); assert.ok(i >= 0, `the route holds ${s}`); return i; };
  const read = at('prisma.accounts.findFirst');
  assert.ok(at("{ error: 'Unauthorized' }, { status: 401 }") < at('prisma.users.findFirst'), '401 before the user is read');
  assert.ok(at("{ error: 'User not found' }, { status: 404 }") < read, '404 before the account is read');
  assert.match(r, /if \(!isBookKey\(entityType\)\) \{\s*return NextResponse\.json\(\{ error: 'Invalid entity type' \}, \{ status: 400 \}\);\s*\}/);
  assert.ok(at('if (!isBookKey(entityType))') < read, 'refused before the account is read');
  assert.doesNotMatch(r, /validTypes|'business'|'retirement'|'personal'|'sole_prop'|'trading'/, 'no list typed here');
  assert.match(r, /prisma\.accounts\.findFirst\(\{\s*where: \{ id: accountId, userId: user\.id \}\s*\}\);\s*if \(!account\) \{\s*return NextResponse\.json\(\{ error: 'Account not found' \}, \{ status: 404 \}\);/);
  assert.match(r, /prisma\.accounts\.update\(\{\s*where: \{ id: accountId \},\s*data: \{ entityType \}\s*\}\);/);
  assert.equal(r.split('prisma.accounts.update(').length - 1, 1, 'one write');
});

// ── K3 the resolver ───────────────────────────────────────────────────────────

const BOOKS = [{ id: 'book-home', entity_type: 'personal' }, { id: 'book-shop', entity_type: 'sole_prop' }, { id: 'book-desk', entity_type: 'trading' }];

test('K3 bankSideOf ties an account saved as \'sole_prop\' to the Business book; one saved as \'business\' is refused in noEntityWords', () => {
  assert.deepEqual(bankSideOf({ name: 'Acme Checking', accountCode: 'B-1777', entityType: 'sole_prop' }, BOOKS), { ok: true, entityId: 'book-shop', accountCode: 'B-1777' });
  assert.deepEqual(bankSideOf({ name: 'Acme Checking', accountCode: 'B-1777', entityType: 'business' }, BOOKS), { ok: false, status: 409, error: noEntityWords('Acme Checking') });
  assert.equal(noEntityWords('Acme Checking'), 'account "Acme Checking" has no entity — choose one on the Banking tab first');
});

// ── K4 the posting path ───────────────────────────────────────────────────────

test('K4 commit-to-ledger, by content: the bank\'s book is bankSideOf\'s; when it resolves none the row goes on errors in its words and is not posted — never the category\'s book; the batch\'s other rows go on', () => {
  const r = code(COMMIT);
  const at = (s: string) => { const i = r.indexOf(s); assert.ok(i >= 0, `the route holds ${s}`); return i; };
  assert.match(r, /const bankBooks = await prisma\.entities\.findMany\(\{\s*where: \{ userId: user\.id \},\s*select: \{ id: true, entity_type: true \},\s*\}\);\s*const bankSide = bankSideOf\(linkedAccount, bankBooks\);\s*if \(!bankSide\.ok\) \{\s*errors\.push\(\{ txnId, error: bankSide\.error \}\);\s*continue;\s*\}\s*const bankEntityId = bankSide\.entityId;/);
  // Inside the per-row loop, after the row's own refusals and before the writer.
  assert.ok(at('for (const txnId of transactionIds) {') < at('const bankSide = bankSideOf(linkedAccount, bankBooks);'));
  assert.ok(at('if (!bankAccountCode) {') < at('const bankSide = bankSideOf('));
  assert.ok(at('if (!bankSide.ok) {') < at('commitPlaidTransaction(prisma, {'), 'refused before anything is written');
  assert.match(r, /commitPlaidTransaction\(prisma, \{\s*userId: user\.id,\s*entityId: resolvedEntityId,\s*bankEntityId,/);
  // The category's book never stands in for the bank's.
  assert.doesNotMatch(r, /let bankEntityId|bankEntityId = resolvedEntityId|entity_type: linkedAccount\.entityType/);
  assert.equal(r.split('bankEntityId').length - 1, 2, 'bankEntityId is bankSide.entityId, handed to the writer — nothing else');
});

test('K4 the service refuses a call with no bank book, by name, and reads or writes nothing', async () => {
  for (const bankEntityId of ['', '   ', undefined]) {
    const touched: string[] = [];
    const untouchable = new Proxy({}, { get: (_t, prop) => { touched.push(String(prop)); throw new Error(`the database was touched (${String(prop)})`); } }) as unknown as PrismaClient;
    await assert.rejects(
      commitPlaidTransaction(untouchable, {
        userId: 'user-1', entityId: 'book-shop', bankEntityId: bankEntityId as string, transactionId: 'txn-out-1',
        accountCode: 'B-6777', bankAccountCode: 'P-1777', date: new Date('2026-12-01'), amount: 12.34, description: 'PAPER CO',
      }),
      (err: unknown) => err instanceof ValidationError && /^BANKBOOK-01 no bank book: transaction txn-out-1 names no book for its bank account \(bankEntityId\)/.test(err.message),
    );
    assert.deepEqual(touched, [], 'nothing was read or written');
  }
  // By content: the bank's chart row is read in bankEntityId alone — no `||` to the category's book.
  const w = code(WRITER);
  assert.doesNotMatch(w, /bankEntityId \|\| entityId|resolvedBankEntityId/);
  assert.match(w, /bankEntityId: string;/);
  assert.match(w, /userId_entity_id_code: \{ userId, entity_id: bankEntityId, code: bankAccountCode \},/);
});

// A small double: two books, each with its own chart rows; the writer's transaction rolls back on a throw.
type Row = Record<string, unknown>;
function double() {
  const t = {
    chart_of_accounts: [
      { id: 'coa-home-bank', userId: 'user-1', entity_id: 'book-home', code: 'P-1777', balance_type: 'D', settled_balance: BigInt(0), version: 0 },
      { id: 'coa-shop-supplies', userId: 'user-1', entity_id: 'book-shop', code: 'B-6777', balance_type: 'D', settled_balance: BigInt(0), version: 0 },
    ] as Row[],
    journal_entries: [] as Row[],
    ledger_entries: [] as Row[],
    transactions: [{ transactionId: 'txn-out-1', review_status: 'pending_review' }, { transactionId: 'txn-out-2', review_status: 'pending_review' }] as Row[],
  };
  let seq = 0;
  const tx = {
    async $executeRawUnsafe() { return 0; },
    closing_periods: { async findFirst() { return null; } },
    entities: { async findFirst() { return null; } },
    journal_entries: {
      async findFirst() { return null; },
      async findMany(args: Row) { const ids = (((args.where as Row).id as Row).in as string[]); return t.journal_entries.filter((e) => ids.includes(e.id as string)).map((e) => ({ id: e.id })); },
      async create(args: Row) { seq += 1; const row = { ...(args.data as Row), id: `je-${seq}` }; t.journal_entries.push(row); return { id: row.id }; },
      async findUniqueOrThrow(args: Row) { const row = t.journal_entries.find((e) => e.id === (args.where as Row).id); if (!row) throw new Error('not found'); return { ...row }; },
    },
    ledger_entries: { async createMany(args: Row) { for (const d of args.data as Row[]) t.ledger_entries.push({ ...d }); return { count: (args.data as Row[]).length }; } },
    chart_of_accounts: {
      async findUnique(args: Row) {
        const k = (args.where as Row).userId_entity_id_code as Row;
        const row = t.chart_of_accounts.find((a) => a.userId === k.userId && a.entity_id === k.entity_id && a.code === k.code);
        return row ? { ...row } : null;
      },
      async update(args: Row) {
        const row = t.chart_of_accounts.find((a) => a.id === (args.where as Row).id);
        if (!row) throw new Error('account not found');
        row.settled_balance = (row.settled_balance as bigint) + ((((args.data as Row).settled_balance) as Row).increment as bigint);
        return { ...row };
      },
    },
    transactions: { async update(args: Row) { const row = t.transactions.find((x) => x.transactionId === (args.where as Row).transactionId); if (!row) throw new Error('transaction not found'); Object.assign(row, args.data as Row); return { ...row }; } },
  };
  const client = {
    ...tx,
    async $transaction<T>(fn: (x: unknown) => Promise<T>): Promise<T> {
      const snap = structuredClone(t);
      try { return await fn(tx); } catch (e) { Object.assign(t, snap); throw e; }
    },
  };
  return { t, client: client as unknown as PrismaClient };
}

test('K4 a bank account whose book is found posts as before — the bank\'s line on the bank\'s book, the category\'s line on the category\'s', async () => {
  const db = double();
  const je = await commitPlaidTransaction(db.client, {
    userId: 'user-1', entityId: 'book-shop', bankEntityId: 'book-home', transactionId: 'txn-out-1',
    accountCode: 'B-6777', bankAccountCode: 'P-1777', date: new Date('2026-12-01'), amount: 12.34, description: 'PAPER CO',
  });
  assert.equal(je.entity_id, 'book-shop', 'the entry is the category\'s book\'s, as before');
  const lines = db.t.ledger_entries.filter((l) => l.journal_entry_id === je.id);
  assert.deepEqual(lines.map((l) => [l.entry_type, l.account_id, l.amount]), [['D', 'coa-shop-supplies', BigInt(1234)], ['C', 'coa-home-bank', BigInt(1234)]], 'DR the category on its book / CR the bank on the bank\'s book');
});

test('K4 the bank\'s chart row is read in the bank\'s book alone: a code the bank\'s book does not hold is refused and nothing is written — the category\'s book is never read for it', async () => {
  const db = double();
  await assert.rejects(
    commitPlaidTransaction(db.client, {
      userId: 'user-1', entityId: 'book-home', bankEntityId: 'book-shop', transactionId: 'txn-out-2',
      accountCode: 'P-1777', bankAccountCode: 'P-1777', date: new Date('2026-12-02'), amount: 5, description: 'CORNER CAFE',
    }),
    (err: unknown) => err instanceof ValidationError && err.message === 'Bank COA account not found: code=P-1777, entityId=book-shop, userId=user-1',
  );
  assert.equal(db.t.journal_entries.length, 0);
  assert.equal(db.t.ledger_entries.length, 0);
  assert.equal(db.t.transactions.find((x) => x.transactionId === 'txn-out-2')?.review_status, 'pending_review');
});

// ── K5 ImportDataSection's save ───────────────────────────────────────────────

test('K5 ImportDataSection: the save reads its answer — a refused save is said beside the picker and not applied to the screen', () => {
  const src = code(IMPORT);
  const body = src.slice(src.indexOf('const updateEntityType = async'), src.indexOf('const syncAllAccounts'));
  const at = (s: string) => { const i = body.indexOf(s); assert.ok(i >= 0, `the save holds ${s}`); return i; };
  assert.ok(at("const res = await fetch('/api/accounts/update-entity', {") < at('if (!res.ok) {'));
  assert.ok(at('if (!res.ok) {') < at('setBookRefusal({ accountId, words: `The book did not save (HTTP ${res.status}'));
  assert.ok(at('return;') < at('setAccounts('), 'a refusal returns before the screen changes');
  assert.equal(body.split('setAccounts(').length - 1, 1, 'the screen changes in one place — after an accepted answer');
  assert.match(body, /\} catch \(error\) \{\s*setBookRefusal\(\{ accountId, words: `The book did not save/);
  assert.doesNotMatch(body, /console\.error/, 'a failed save is said, not logged away');
  // Said beside the picker, for that account.
  assert.match(src, /<\/select>\s*\{bookRefusal !== null && bookRefusal\.accountId === account\.id && \(\s*<p role="alert" data-book-refusal className="mt-1 text-xs text-rose-700">\{bookRefusal\.words\}<\/p>\s*\)\}/);
});
