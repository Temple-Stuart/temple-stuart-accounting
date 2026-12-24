/**
 * ONELIST-01 (Alex, 2026-12-22): THE CHART HOLDS ALL FOUR LEVELS — ITEM / SERVICE UNDER EACH SUBCATEGORY — AND A SUBCATEGORY OR AN ITEM
 * CAN BE RETIRED AND RESTORED. A new empty table (chart_of_items, the migration) holds an item's two-digit code and its name under one
 * sub-account; the one code rule (subAccounts.ts nextSubCode) gives both lower levels their codes — the next ten, then past 90 the lowest
 * free code from 01 to 99; the items rule (chartItems.ts addItem) adds one by its name; one rule retires and restores both lower levels
 * (setLevelArchived), a retire waiting for the plans that use it (plansUsing), a restore for what it sits under. The sub-accounts PATCH
 * takes { id, archived }; the new items route reads, adds, retires and restores; the Chart of accounts page shows the items under each
 * subcategory with "+ add an item", and Retire / Restore on both levels.
 *   O1 THE CODE RULE · O2 ADD AN ITEM · O3 WHICH PLANS USE ONE · O4 RETIRE AND RESTORE · O5 THE ROUTES · O6 THE PAGE · O7 THE MIGRATION
 *   AND THE MODEL
 * The rules run pure; the routes RUN on a stand-in prisma (stopPage01.test.ts W4's way: their code transpiled, every import handed in —
 * this step's rules and bindings as they are); the page's subcategory rows are RENDERED (renderToStaticMarkup) and their handlers CALLED.
 * Every file is read through the one reader (src/lib/sourceText.ts). It pins this step's own files and lines alone (PINS-01).
 * No database, no browser, no network, no clock. Every book, account, subcategory, item, plan, line, vendor row, user, link and id here is
 * made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { Prisma } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';
import { ValidationError } from '../errors/ValidationError';
import { deriveAccountString } from '../accountString';
import {
  ADD_TYPE_WORDS, SUB_CODE_HIGHEST, SUB_CODE_LAST, SUB_CODE_LOWEST, SUB_CODE_STEP, SUB_CODES_USED_UP_WORDS, SUB_NAME_REQUIRED_WORDS, addSubAccount, nextSubCode,
  type SubAccountDb, type SubAccountRow,
} from '../coa/subAccounts';
import {
  ADD_ITEM_WORDS, ARCHIVED_IS_BOOLEAN_WORDS, ARCHIVE_OR_LINK_WORDS, RESTORE_UNDER_RETIRED_WORDS, RETIRE_USED_WORDS, accountLevelWords, addItem, itemAddedWords,
  itemCodeOf, itemOfWords, itemWords, levelAuditWords, plansUsing, retiredAboveOf, setLevelArchived, subLevelWords,
  type BookPlans, type ChartItemDb, type ChartItemRow, type ItemParent, type NewChartItem, type UseLine, type UsePlan, type UseVendor,
} from '../coa/chartItems';
import * as chartItemsRule from '../coa/chartItems';
import * as chartItemBinding from '../coa/prismaChartItemDb';
import * as subRule from '../coa/subAccounts';
import * as subBinding from '../coa/prismaSubAccountDb';
import * as whatsappRule from '../coa/whatsappLink';
import * as stopRecord from '../operations/stopRecord';
import { chartAddWords } from '../operations/pasteRows';
import { isValidUuid } from '../operations/parseUuid';
import { renderCode } from '../coa/scheme';
import { exportedMethods, handlerIdentity, judgeWrites } from '../security/ownershipLaw';
import { AccountTypes, TypeWhatsAppCell } from '@/components/bookkeeping/COAManagementTable';

Object.assign(globalThis, { React });

const SUB_RULE = 'src/lib/coa/subAccounts.ts';
const ITEM_RULE = 'src/lib/coa/chartItems.ts';
const ITEM_BINDING = 'src/lib/coa/prismaChartItemDb.ts';
const SUB_ROUTE = 'src/app/api/chart-of-accounts/sub-accounts/route.ts';
const ITEM_ROUTE = 'src/app/api/chart-of-accounts/items/route.ts';
const TABLE = 'src/components/bookkeeping/COAManagementTable.tsx';
const PASTE = 'src/lib/operations/pasteRows.ts';
const MIGRATION_DIR = 'prisma/migrations/20261222050000_onelist_01_chart_items';
const MIGRATION = `${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';

/** A file whole, through the one reader — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Whitespace folded to one space — a stretch of code compared as one line. */
const flat = (text: string): string => text.replace(/\s+/g, ' ').trim();
const nothing = (): void => undefined;
/** Every two-digit code, 01 to 99. */
const EVERY_CODE = Array.from({ length: 99 }, (_, i) => String(i + 1).padStart(2, '0'));
/** A refusal as [status, field, words] — or a failure when it is not refused by a ValidationError. */
async function refused(run: () => Promise<unknown>): Promise<[number, string | undefined, string]> {
  try {
    await run();
  } catch (error) {
    if (error instanceof ValidationError) return [error.status, error.field, error.message];
    throw error;
  }
  return assert.fail('accepted');
}
const thrownBy = (run: () => unknown): string => {
  try {
    run();
  } catch (error) {
    return (error as Error).message;
  }
  return assert.fail('not thrown');
};

// ── O1 · THE CODE RULE ───────────────────────────────────────────────────────────────────────────────────────────

const memorySubDb = (rows: SubAccountRow[] = []): SubAccountDb & { inserted: unknown[] } => {
  const inserted: unknown[] = [];
  return {
    inserted,
    async listOfAccount(userId, accountId) { return rows.filter((r) => r.userId === userId && r.account_id === accountId); },
    async insert(row) { inserted.push(row); const made = { id: `sub-made-up-${inserted.length}`, userId: row.userId, account_id: row.account_id, code: row.code, name: row.name, is_archived: false }; rows.push(made); return made; },
  };
};
const TIDE_PARENT = { id: 'acct-made-up-7350', rendered: 'P-7350', name: 'Tide Fund', is_archived: false };
const subRow = (code: string, archived = false): SubAccountRow => ({ id: `sub-made-up-${code}`, userId: 'user-made-up-caller', account_id: TIDE_PARENT.id, code, name: `Shoal ${code}`, is_archived: archived });

test('O1 THE CODE RULE (nextSubCode, both lower levels): the lowest ten above every code taken, 10 to 90, as before; past 90 the lowest two-digit code not taken, 01 to 99; none left → null, and the used-up words name what is added under; a subcategory added past 90 takes it; no code is typed on the page; the rule dated', async () => {
  assert.deepEqual([SUB_CODE_STEP, SUB_CODE_LAST, SUB_CODE_LOWEST, SUB_CODE_HIGHEST], [10, 90, 1, 99]);
  // The tens, as they were.
  assert.deepEqual([nextSubCode([]), nextSubCode(['10']), nextSubCode(['10', '25']), nextSubCode(['05']), nextSubCode(['80']), nextSubCode(['89'])], ['10', '20', '30', '10', '90', '90']);
  // Past 90: the lowest code not taken — from 01, every one counted, retired ones too (the caller hands every code held).
  assert.equal(nextSubCode(['90']), '01', '90 taken: 01');
  assert.equal(nextSubCode(['10', '20', '30', '40', '50', '60', '70', '80', '90']), '01', 'every ten taken: 01');
  assert.equal(nextSubCode(['90', '01']), '02');
  assert.equal(nextSubCode(['90', '01', '02', '04']), '03', 'into the gap — the lowest not taken');
  assert.equal(nextSubCode(['95']), '01', 'a typed code past the last ten: the lowest free');
  assert.equal(nextSubCode(EVERY_CODE.filter((c) => c !== '55')), '55', 'the one left');
  assert.equal(nextSubCode(EVERY_CODE.filter((c) => c !== '99')), '99', 'up to 99');
  assert.equal(nextSubCode(EVERY_CODE), null, 'none left');
  assert.equal(nextSubCode(['00', ...EVERY_CODE]), null, '00 is never handed out');
  // A stored code is two digits: one that is not is thrown by name, past 90 as before it.
  assert.equal(thrownBy(() => nextSubCode(['90', '7'])), 'subAccounts: the taken code "7" is not two digits — a stored code always is');
  // The used-up words: every code from 01 to 99, under what they name.
  assert.equal(SUB_CODES_USED_UP_WORDS('P-7350 Tide Fund'), 'every code from 01 to 99 is taken under P-7350 Tide Fund');
  assert.equal(SUB_CODES_USED_UP_WORDS('P-7350-10 Tide Suppers'), 'every code from 01 to 99 is taken under P-7350-10 Tide Suppers');
  // A subcategory added past 90 takes the lowest free code; with none left, refused in the words, naming its account.
  const past = memorySubDb([subRow('90', true), subRow('01')]);
  assert.equal((await addSubAccount(past, { userId: 'user-made-up-caller', parent: TIDE_PARENT, name: 'Reef Teas', createdBy: null })).code, '02');
  const full = memorySubDb(EVERY_CODE.map((c) => subRow(c, c === '42')));
  assert.deepEqual(await refused(() => addSubAccount(full, { userId: 'user-made-up-caller', parent: TIDE_PARENT, name: 'Reef Teas', createdBy: null })), [409, 'code', 'every code from 01 to 99 is taken under P-7350 Tide Fund']);
  assert.deepEqual(full.inserted, [], 'nothing written');
  // The paste names the account it is said of.
  assert.equal(chartAddWords({ accountId: 'acct-made-up-7350', rendered: 'P-7350', code: null, name: 'Reef Teas' }), 'P-7350 › Reef Teas — every code from 01 to 99 is taken under P-7350');
  assert.match(code(PASTE), /SUB_CODES_USED_UP_WORDS\(add\.rendered\)/);
  // The rule's own lines.
  const rule = flat(code(SUB_RULE));
  assert.match(rule, /export const SUB_CODES_USED_UP_WORDS = \(under: string\): string => `every code from \$\{twoDigits\(SUB_CODE_LOWEST\)\} to \$\{twoDigits\(SUB_CODE_HIGHEST\)\} is taken under \$\{under\}`;/);
  assert.match(rule, /const next = \(Math\.floor\(top \/ SUB_CODE_STEP\) \+ 1\) \* SUB_CODE_STEP; if \(next <= SUB_CODE_LAST\) return String\(next\); for \(let n = SUB_CODE_LOWEST; n <= SUB_CODE_HIGHEST; n \+= 1\) \{ if \(!taken\.includes\(twoDigits\(n\)\)\) return twoDigits\(n\); \} return null; \}/);
  assert.match(rule, /throw new ValidationError\(SUB_CODES_USED_UP_WORDS\(`\$\{parent\.rendered\} \$\{parent\.name\}`\), \{ status: 409, field: 'code' \}\);/);
  assert.deepEqual([...code(SUB_RULE).matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['@/lib/errors/ValidationError'], 'the rule imports nothing new');
  const said = comments(SUB_RULE);
  for (const words of ['ONELIST-01 (Alex, 2026-12-22): ONE CODE RULE FOR BOTH LOWER LEVELS', 'Past SUB_CODE_LAST it was null until then', 'ONELIST-01 (Alex, 2026-12-22): every code taken', '"+ add a type" until then']) assert.ok(said.includes(words), words);
  // No code is typed on the page: the item's add sends none (the subcategory's: add01.test.ts P2-T3).
  assert.match(flat(code(TABLE)), /body: JSON\.stringify\(\{ subAccountId: type\.id, name: itemName \}\)/);
});

// ── O2 · ADD AN ITEM ─────────────────────────────────────────────────────────────────────────────────────────────

const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
const TIDE: ItemParent = { id: 'sub-made-up-tide-10', code: '10', name: 'Tide Suppers', is_archived: false, account: { code: '7350', name: 'Tide Fund', is_archived: false }, entityType: 'personal' };
const memoryItemDb = (rows: ChartItemRow[] = []): ChartItemDb & { inserted: NewChartItem[]; asked: [string, string][] } => {
  const inserted: NewChartItem[] = [];
  const asked: [string, string][] = [];
  return {
    inserted,
    asked,
    async listOfSubAccount(userId, subAccountId) { asked.push([userId, subAccountId]); return rows.filter((r) => r.userId === userId && r.sub_account_id === subAccountId); },
    async insert(row) { inserted.push(row); const made = { id: `item-made-up-${inserted.length}`, userId: row.userId, sub_account_id: row.sub_account_id, code: row.code, name: row.name, is_archived: false }; rows.push(made); return made; },
  };
};
const itemRow = (code: string, name: string, archived = false, sub = TIDE.id): ChartItemRow => ({ id: `item-made-up-${sub}-${code}`, userId: CALLER.id, sub_account_id: sub, code, name, is_archived: archived });

test('O2 ADD AN ITEM (addItem): the name by the one name rule; refused under a retired subcategory, and under an active one of a retired account — naming the one retired; the name once by its key, a retired one keeping it; the code the next by the one code rule over every code held, retired ones too; the words', async () => {
  // The words.
  assert.equal(ADD_ITEM_WORDS, '+ add an item');
  assert.equal(itemCodeOf({ entityType: 'personal', accountCode: '7350', subCode: '10', itemCode: '20' }), 'P-7350-10-20', 'the four parts — the book’s letter, the account, the subcategory, the item');
  assert.equal(itemCodeOf({ entityType: 'personal', accountCode: '7350', subCode: '10', itemCode: '20' }), deriveAccountString({ entityType: 'personal', code: '7350', subType: '10', objectCode: '20' }), 'the chart’s one renderer');
  assert.equal(itemCodeOf({ entityType: 'sole_prop', accountCode: '4720', subCode: '30', itemCode: '05' }), 'B-4720-30-05');
  assert.equal(itemWords({ entityType: 'personal', accountCode: '7350', subCode: '10', itemCode: '20' }, 'Kelp Broth'), 'P-7350-10-20 Kelp Broth');
  assert.equal(itemAddedWords('Kelp Broth', 'P-7350-10', 'Tide Suppers', '20'), 'Kelp Broth added under P-7350-10 Tide Suppers as 20');
  assert.equal(subLevelWords(TIDE), 'P-7350-10 Tide Suppers');
  assert.equal(itemOfWords(TIDE, { code: '20', name: 'Kelp Broth' }), 'P-7350-10-20 Kelp Broth', 'an item of this subcategory in words');
  assert.equal(accountLevelWords('personal', TIDE.account), 'P-7350 Tide Fund');
  // Added: the name cleaned, the next ten under THIS subcategory, the row the caller's.
  const db = memoryItemDb([itemRow('10', 'Sea Bread'), itemRow('10', 'Brine Tea', false, 'sub-made-up-other-20')]);
  const kelp = await addItem(db, { userId: CALLER.id, parent: TIDE, name: '  Kelp   Broth ', createdBy: CALLER.email });
  assert.deepEqual(kelp, { id: 'item-made-up-1', userId: CALLER.id, sub_account_id: TIDE.id, code: '20', name: 'Kelp Broth', is_archived: false });
  assert.deepEqual(db.inserted, [{ userId: CALLER.id, sub_account_id: TIDE.id, code: '20', name: 'Kelp Broth', created_by: CALLER.email }]);
  assert.deepEqual(db.asked, [[CALLER.id, TIDE.id]], 'one read: the caller’s items of this subcategory');
  assert.equal((await addItem(memoryItemDb(), { userId: CALLER.id, parent: TIDE, name: 'Kelp Broth', createdBy: null })).code, '10', 'the first takes 10');
  // Every code held counts — a retired one's too; past 90, the lowest free.
  assert.equal((await addItem(memoryItemDb([itemRow('90', 'Old Net', true)]), { userId: CALLER.id, parent: TIDE, name: 'Kelp Broth', createdBy: null })).code, '01');
  assert.equal((await addItem(memoryItemDb([itemRow('30', 'Old Net', true)]), { userId: CALLER.id, parent: TIDE, name: 'Kelp Broth', createdBy: null })).code, '40');
  const full = memoryItemDb(EVERY_CODE.map((c) => itemRow(c, `Net ${c}`)));
  assert.deepEqual(await refused(() => addItem(full, { userId: CALLER.id, parent: TIDE, name: 'Kelp Broth', createdBy: null })), [409, undefined, 'every code from 01 to 99 is taken under P-7350-10 Tide Suppers']);
  // The name: required, by the one name rule, read first.
  assert.deepEqual(await refused(() => addItem(memoryItemDb(), { userId: CALLER.id, parent: TIDE, name: '   ', createdBy: null })), [400, 'name', SUB_NAME_REQUIRED_WORDS]);
  assert.deepEqual(await refused(() => addItem(memoryItemDb(), { userId: CALLER.id, parent: { ...TIDE, is_archived: true }, name: '', createdBy: null })), [400, 'name', SUB_NAME_REQUIRED_WORDS], 'the name is read before the retirement is said');
  // Nothing under a retired subcategory — nor under an active one whose account is retired: the refusal names the one retired.
  for (const [parent, words] of [
    [{ ...TIDE, is_archived: true }, 'P-7350-10 Tide Suppers is retired — restore it before adding an item under it'],
    [{ ...TIDE, account: { ...TIDE.account, is_archived: true } }, 'P-7350 Tide Fund is retired — restore it before adding an item under it'],
    [{ ...TIDE, is_archived: true, account: { ...TIDE.account, is_archived: true } }, 'P-7350-10 Tide Suppers is retired — restore it before adding an item under it'],
  ] as const) {
    const none = memoryItemDb();
    assert.deepEqual(await refused(() => addItem(none, { userId: CALLER.id, parent, name: 'Kelp Broth', createdBy: null })), [409, 'subAccountId', words]);
    assert.deepEqual([none.inserted, none.asked], [[], []], 'nothing read, nothing written');
  }
  // The name stands once under its subcategory — by its key; a retired one keeps its name.
  const held = () => memoryItemDb([itemRow('10', 'Sea Bread'), itemRow('20', 'Brine Tea', true)]);
  for (const typed of ['Sea Bread', 'sea bread', '  SEA   BREAD ']) assert.deepEqual(await refused(() => addItem(held(), { userId: CALLER.id, parent: TIDE, name: typed, createdBy: null })), [409, 'name', 'P-7350-10-10 Sea Bread is already an item of Tide Suppers'], typed);
  assert.deepEqual(await refused(() => addItem(held(), { userId: CALLER.id, parent: TIDE, name: 'brine tea', createdBy: null })), [409, 'name', 'P-7350-10-20 Brine Tea is retired — it keeps its name']);
  // Another subcategory's name is not this one's.
  assert.equal((await addItem(memoryItemDb([itemRow('10', 'Sea Bread', false, 'sub-made-up-other-20')]), { userId: CALLER.id, parent: TIDE, name: 'Sea Bread', createdBy: null })).code, '10');
  // In the source: the rule imports no prisma; the binding names the caller AND the subcategory on its read.
  assert.doesNotMatch(code(ITEM_RULE), /prisma|\bfetch\b|new Date\(\)|Date\.now\(/);
  const binding = flat(code(ITEM_BINDING));
  assert.match(binding, /findMany\(\{ where: \{ userId, sub_account_id: subAccountId \}, select: SELECT, orderBy: \{ code: 'asc' \} \}\)/);
  assert.match(binding, /data: \{ userId: row\.userId, sub_account_id: row\.sub_account_id, code: row\.code, name: row\.name, created_by: row\.created_by \},/);
  assert.doesNotMatch(code(ITEM_BINDING), /\.(update|updateMany|upsert|delete|deleteMany|createMany)\s*\(|\$executeRaw|\$queryRaw/, 'the binding writes one insert');
});

// ── O3 · WHICH PLANS USE ONE ─────────────────────────────────────────────────────────────────────────────────────

const plan = (id: string, name: string, coa: string | null): UsePlan => ({ id, name, coa_code: coa });
const line = (id: string, routine: string, activity: string, coa: string | null, items: string | null = null, active = true): UseLine => ({ id, routine_id: routine, activity, items, coa_code: coa, is_active: active });
const vendor = (routine: string | null, step: string | null, items: string | null): UseVendor => ({ routine_id: routine, step_id: step, items });
const bookOf = (routines: UsePlan[], lines: UseLine[] = [], vendors: UseVendor[] = [], entityType = 'personal'): BookPlans => ({ entityType, routines, lines, vendors });
const SUB_TARGET = { accountCode: '7350', subName: 'Tide Suppers', itemName: null };
const ITEM_TARGET = { accountCode: '7350', subName: 'Tide Suppers', itemName: 'Kelp Broth' };

test('O3 WHICH PLANS USE ONE (plansUsing, pure): a line by its own code, else its plan’s — read by readsAs, with and without the letter — and its words by the one key; a plan with no active line by its name; a removed line not counted; an item on a line and on a vendor row; each plan once; what was not read thrown by name', () => {
  // A line by its OWN code, and by its plan's when it has none — the letter or not.
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350')]), SUB_TARGET), 1, 'its own code');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', 'P-7350')]), SUB_TARGET), 1, 'its own code with the letter');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', ' P-7350 ')], [line('l1', 'r1', 'Tide Suppers', null)]), SUB_TARGET), 1, 'its plan’s code');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', '7350')], [line('l1', 'r1', 'Tide Suppers', '   ')]), SUB_TARGET), 1, 'a blank code is none — its plan’s');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', '7350')], [line('l1', 'r1', 'Tide Suppers', '6100')]), SUB_TARGET), 0, 'its own code first — another account');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', '7350')], [line('l1', 'r1', 'Tide Suppers', 'B-7350')]), SUB_TARGET), 0, 'another book’s letter reads as nothing here');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', 'B-4720')], [], 'sole_prop'), { accountCode: 'B-4720', subName: 'Tide Suppers', itemName: null }), 1, 'the account’s own code read as it is saved');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', '  tide   SUPPERS ', '7350')]), SUB_TARGET), 1, 'the words by the one key');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Supper', '7350')]), SUB_TARGET), 0, 'another name');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', null)]), SUB_TARGET), 0, 'no code at all');
  // A plan with no active line: its own code and its name.
  assert.equal(plansUsing(bookOf([plan('r1', 'Tide Suppers', 'P-7350')]), SUB_TARGET), 1, 'a line-less plan by its name');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', '7350')]), SUB_TARGET), 0, 'by its name, not its code alone');
  assert.equal(plansUsing(bookOf([plan('r1', 'Tide Suppers', '7350')], [line('l1', 'r1', 'Salt Lunches', '7350')]), SUB_TARGET), 0, 'a plan with an active line is read by its lines');
  // A removed line is not counted — and leaves its plan to be read by its name.
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', null, false)]), SUB_TARGET), 0, 'a removed line');
  assert.equal(plansUsing(bookOf([plan('r1', 'Tide Suppers', '7350')], [line('l1', 'r1', 'Salt Lunches', '7350', null, false)]), SUB_TARGET), 1, 'its plan, no active line left, by its name');
  // Each plan once; another plan counts again.
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', '7350'), plan('r2', 'Tide Suppers', '7350'), plan('r3', 'Feast', null)], [line('l1', 'r1', 'Tide Suppers', null), line('l2', 'r1', 'tide suppers', '7350'), line('l3', 'r3', 'Tide Suppers', 'P-7350')]), SUB_TARGET), 3);
  // AN ITEM: a line's items — on a line that uses the subcategory.
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', ' kelp  broth')]), ITEM_TARGET), 1, 'on a line');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Salt Lunches', '7350', 'Kelp Broth')]), ITEM_TARGET), 0, 'on a line of another subcategory');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', 'Kelp Broth', false)]), ITEM_TARGET), 0, 'on a removed line');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', 'Sea Bread')]), ITEM_TARGET), 0, 'another item');
  // …and a vendor row's: on a line — that line's Subcategory, the line active — or on the plan — the plan's code and its name.
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', 'Sea Bread')], [vendor(null, 'l1', 'Kelp Broth')]), ITEM_TARGET), 1, 'a vendor row on a line');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', 'Sea Bread', false)], [vendor(null, 'l1', 'Kelp Broth')]), ITEM_TARGET), 0, 'a vendor row on a removed line');
  assert.equal(plansUsing(bookOf([plan('r1', 'Tide Suppers', 'P-7350')], [], [vendor('r1', null, 'kelp broth')]), ITEM_TARGET), 1, 'a vendor row on the plan');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', 'P-7350')], [], [vendor('r1', null, 'Kelp Broth')]), ITEM_TARGET), 0, 'a vendor row on a plan of another name');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', 'Kelp Broth'), line('l2', 'r1', 'Tide Suppers', '7350')], [vendor(null, 'l2', 'Kelp Broth')]), ITEM_TARGET), 1, 'each plan once');
  assert.equal(plansUsing(bookOf([plan('r1', 'Week Meals', null)], [line('l1', 'r1', 'Tide Suppers', '7350', 'Kelp Broth')]), SUB_TARGET), 1, 'an item’s line uses its subcategory too');
  // What was not read is the reader's error, thrown by name; an account code its own book cannot read, too — never a count of none.
  assert.match(thrownBy(() => plansUsing(bookOf([], [line('l1', 'r9', 'Tide Suppers', '7350')]), SUB_TARGET)), /chartItems: line l1 is of plan r9, which was not read/);
  assert.match(thrownBy(() => plansUsing(bookOf([plan('r1', 'Week Meals', null)], [], [vendor(null, 'l9', 'Kelp Broth')]), ITEM_TARGET)), /chartItems: a vendor row is of line l9, which was not read/);
  assert.match(thrownBy(() => plansUsing(bookOf([], [], [vendor(null, null, 'Kelp Broth')]), ITEM_TARGET)), /chartItems: a vendor row of no plan and no line was read/);
  assert.match(thrownBy(() => plansUsing(bookOf([plan('r1', 'Tide Suppers', '7350')]), { ...SUB_TARGET, accountCode: 'P7350' })), /chartItems: the account code "P7350" cannot be read in its own book \(personal\)/);
});

// ── O4 · RETIRE AND RESTORE ──────────────────────────────────────────────────────────────────────────────────────

test('O4 RETIRE AND RESTORE (setLevelArchived, one rule for both levels): a retire refused while plans use it, the count in the words; a restore refused while what it sits under is retired; the same again writes nothing and reads no plan; otherwise the one write', async () => {
  const run = async (row: { is_archived: boolean }, archived: boolean, used: number, above: string | null) => {
    const seen: string[] = [];
    const out = await setLevelArchived(row, archived, { own: 'P-7350-10 Tide Suppers', retiredAbove: above }, {
      plansUsing: async () => { seen.push('plans'); return used; },
      write: async (to) => { seen.push(`write ${to}`); return { is_archived: to }; },
    });
    return { out, seen };
  };
  const tryRun = async (row: { is_archived: boolean }, archived: boolean, used: number, above: string | null) => {
    const seen: string[] = [];
    const answer = await refused(() => setLevelArchived(row, archived, { own: 'P-7350-10 Tide Suppers', retiredAbove: above }, {
      plansUsing: async () => { seen.push('plans'); return used; },
      write: async (to) => { seen.push(`write ${to}`); return { is_archived: to }; },
    }));
    return { answer, seen };
  };
  // A retire waits for the plans — the count said.
  assert.deepEqual(await tryRun({ is_archived: false }, true, 3, null), { answer: [409, undefined, '3 plans and one-offs on the time sheet use P-7350-10 Tide Suppers — change them there first'], seen: ['plans'] });
  assert.equal(RETIRE_USED_WORDS(1, 'P-7350-10-20 Kelp Broth'), '1 plans and one-offs on the time sheet use P-7350-10-20 Kelp Broth — change them there first');
  assert.deepEqual(await run({ is_archived: false }, true, 0, 'P-7350 Tide Fund'), { out: { row: { is_archived: true }, written: true }, seen: ['plans', 'write true'] }, 'unused: retired, whatever is above');
  // A restore waits for what it sits under — no plan read.
  assert.deepEqual(await tryRun({ is_archived: true }, false, 5, 'P-7350 Tide Fund'), { answer: [409, undefined, 'P-7350 Tide Fund is retired — restore it first'], seen: [] });
  assert.equal(RESTORE_UNDER_RETIRED_WORDS('P-7350-10 Tide Suppers'), 'P-7350-10 Tide Suppers is retired — restore it first');
  assert.deepEqual(await run({ is_archived: true }, false, 5, null), { out: { row: { is_archived: false }, written: true }, seen: ['write false'] }, 'restored, the plans never read');
  // The same again: nothing read, nothing written — answered as it stands.
  const retired = { is_archived: true, id: 'made-up' };
  assert.deepEqual(await run(retired, true, 5, null), { out: { row: retired, written: false }, seen: [] });
  const active = { is_archived: false, id: 'made-up' };
  assert.deepEqual(await run(active, false, 0, 'P-7350 Tide Fund'), { out: { row: active, written: false }, seen: [] });
  // What it sits under: the nearest retired level — the subcategory before the account.
  assert.equal(retiredAboveOf([{ is_archived: false, words: 'P-7350-10 Tide Suppers' }, { is_archived: false, words: 'P-7350 Tide Fund' }]), null);
  assert.equal(retiredAboveOf([{ is_archived: true, words: 'P-7350-10 Tide Suppers' }, { is_archived: true, words: 'P-7350 Tide Fund' }]), 'P-7350-10 Tide Suppers');
  assert.equal(retiredAboveOf([{ is_archived: false, words: 'P-7350-10 Tide Suppers' }, { is_archived: true, words: 'P-7350 Tide Fund' }]), 'P-7350 Tide Fund');
  // The audit's words.
  assert.deepEqual([levelAuditWords(true, 'P-7350-10 Tide Suppers'), levelAuditWords(false, 'P-7350-10-20 Kelp Broth')], ['retired P-7350-10 Tide Suppers', 'restored P-7350-10-20 Kelp Broth']);
  assert.deepEqual([ARCHIVED_IS_BOOLEAN_WORDS, ARCHIVE_OR_LINK_WORDS], ['archived is true or false', 'send archived or whatsappGroupLink, one at a time']);
});

// ── O5 · THE ROUTES ──────────────────────────────────────────────────────────────────────────────────────────────

type Row = Record<string, unknown>;
type Answer = { status: number; body: Row; thrown?: unknown };
interface Account { id: string; userId: string; code: string; name: string; is_archived: boolean; entity_id: string; entity: { userId: string; entity_type: string } }
interface Sub { id: string; userId: string; account_id: string; code: string; name: string; is_archived: boolean; whatsapp_group_link: string | null }
interface Item { id: string; userId: string; sub_account_id: string; code: string; name: string; is_archived: boolean; created_by?: string | null }
// ONELIST-02 (2026-12-22): readBookPlans selects a plan's two dates now (prismaChartItemDb.ts :37), so the stand-in's plans hold them — none here has a date.
interface Routine { id: string; user_id: string; entity_id: string; name: string; coa_code: string | null; start_date: Date | null; end_date: Date | null }
interface Step { id: string; user_id: string; routine_id: string; activity: string; items: string | null; coa_code: string | null; is_active: boolean }
interface VendorRow { user_id: string; routine_id: string | null; step_id: string | null; items: string | null }
interface World {
  email: string | null; tab: Answer | null; setup: Answer | null; failWrite: boolean;
  accounts: Account[]; subs: Sub[]; items: Item[]; routines: Routine[]; steps: Step[]; vendors: VendorRow[];
  calls: string[]; asked: [string, Row][]; written: [string, Row][]; audits: Row[];
}
const BOOK = 'entity-made-up-p';
const OTHER_BOOK = 'entity-made-up-o';
const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ACCT = uuid(1);
const SUB_10 = uuid(10);
const SUB_20 = uuid(20);
const ITEM_A = uuid(101);
const ITEM_B = uuid(102);
const worldOf = (): World => ({
  email: CALLER.email, tab: null, setup: null, failWrite: false,
  accounts: [
    { id: ACCT, userId: CALLER.id, code: '7350', name: 'Tide Fund', is_archived: false, entity_id: BOOK, entity: { userId: CALLER.id, entity_type: 'personal' } },
    { id: uuid(2), userId: OTHER.id, code: '7350', name: 'Tide Fund', is_archived: false, entity_id: OTHER_BOOK, entity: { userId: OTHER.id, entity_type: 'personal' } },
  ],
  subs: [
    { id: SUB_10, userId: CALLER.id, account_id: ACCT, code: '10', name: 'Tide Suppers', is_archived: false, whatsapp_group_link: null },
    { id: SUB_20, userId: CALLER.id, account_id: ACCT, code: '20', name: 'Salt Lunches', is_archived: true, whatsapp_group_link: null },
    { id: uuid(30), userId: OTHER.id, account_id: uuid(2), code: '10', name: 'Tide Suppers', is_archived: false, whatsapp_group_link: null },
  ],
  items: [
    { id: ITEM_A, userId: CALLER.id, sub_account_id: SUB_10, code: '20', name: 'Kelp Broth', is_archived: false },
    { id: ITEM_B, userId: CALLER.id, sub_account_id: SUB_10, code: '10', name: 'Sea Bread', is_archived: true },
    { id: uuid(103), userId: CALLER.id, sub_account_id: SUB_20, code: '10', name: 'Brine Tea', is_archived: false },
    { id: uuid(104), userId: OTHER.id, sub_account_id: uuid(30), code: '10', name: 'Kelp Broth', is_archived: false },
    { id: uuid(105), userId: OTHER.id, sub_account_id: SUB_10, code: '30', name: 'Planted Row', is_archived: false },
  ],
  // The OTHER user's plans name the same code and the same words in their own book: never read, never counted.
  routines: [{ id: 'routine-made-up-o1', user_id: OTHER.id, entity_id: OTHER_BOOK, name: 'Tide Suppers', coa_code: '7350', start_date: null, end_date: null }],
  steps: [{ id: 'step-made-up-o1', user_id: OTHER.id, routine_id: 'routine-made-up-o1', activity: 'Tide Suppers', items: 'Kelp Broth', coa_code: '7350', is_active: true }],
  vendors: [],
  calls: [], asked: [], written: [], audits: [],
});
/** A where as Prisma reads it, for the shapes these routes send: a key sent filters, a key not sent does not; `in`, OR, and a relation's own where. */
function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([key, want]) => {
    if (want === undefined) return true;
    if (key === 'OR') return (want as Row[]).some((w) => matches(row, w));
    const have = row[key];
    if (want !== null && typeof want === 'object' && !Array.isArray(want)) {
      if ('in' in (want as Row)) return ((want as { in: unknown[] }).in).includes(have);
      return have !== null && typeof have === 'object' && matches(have as Row, want as Row);
    }
    return have === want;
  });
}
/** A row as a select reads it — every field it names, and nothing else; a field the stand-in does not hold is the test's error. */
function pick(row: Row, select: Row): Row {
  return Object.fromEntries(Object.entries(select).map(([key, want]) => {
    if (!(key in row)) throw new Error(`onelist01: the stand-in holds no ${key}`);
    return [key, want === true ? row[key] : pick(row[key] as Row, (want as { select: Row }).select)];
  }));
}
/** The route, its code transpiled and run with every import handed in — this step's rules and bindings as they are, over a stand-in prisma that honours the where it is asked and records every call. */
function routeOf(world: World, file: string) {
  const subView = (s: Sub): Row => ({ ...s, account: world.accounts.find((a) => a.id === s.account_id) ?? assert.fail(`no account ${s.account_id}`) });
  const note = (name: string, where: Row) => { world.calls.push(name); world.asked.push([name, where]); };
  const prisma = {
    users: {
      findUnique: async ({ where }: { where: { email: string } }) => { world.calls.push('users.findUnique'); return [CALLER, OTHER].find((u) => u.email === where.email) ?? null; },
      findFirst: async ({ where }: { where: { email: string } }) => { world.calls.push('users.findFirst'); return [CALLER, OTHER].find((u) => u.email === where.email) ?? null; }, // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
    },
    chart_of_sub_accounts: {
      findFirst: async ({ where, select }: { where: Row; select: Row }) => { note('subs.findFirst', where); const found = world.subs.map(subView).find((s) => matches(s, where)); return found === undefined ? null : pick(found, select); },
      findMany: async ({ where, select }: { where: Row; select: Row }) => {
        note('subs.findMany', where);
        const order = (s: Row) => `${(s.account as Account).code}-${s.code as string}`;
        return world.subs.map(subView).filter((s) => matches(s, where)).sort((a, b) => (order(a) < order(b) ? -1 : 1)).map((s) => pick(s, select));
      },
      update: async ({ where, data, select }: { where: { id: string; userId: string }; data: Row; select: Row }) => {
        world.calls.push('subs.update'); world.written.push(['chart_of_sub_accounts', { where, data }]);
        const found = world.subs.find((s) => matches(s as unknown as Row, where)) ?? assert.fail('no sub-account to update');
        Object.assign(found, data);
        return pick(subView(found), select);
      },
    },
    chart_of_items: {
      findFirst: async ({ where, select }: { where: Row; select: Row }) => { note('items.findFirst', where); const found = world.items.find((i) => matches(i as unknown as Row, where)); return found === undefined ? null : pick(found as unknown as Row, select); },
      findMany: async ({ where, select }: { where: Row; select: Row }) => { note('items.findMany', where); return world.items.filter((i) => matches(i as unknown as Row, where)).sort((a, b) => (a.code < b.code ? -1 : 1)).map((i) => pick(i as unknown as Row, select)); },
      create: async ({ data, select }: { data: Item; select: Row }) => {
        world.calls.push('items.create'); world.written.push(['chart_of_items', { data }]);
        const made: Item = { ...data, id: uuid(200 + world.items.length), is_archived: false };
        world.items.push(made);
        return pick(made as unknown as Row, select);
      },
      update: async ({ where, data, select }: { where: { id: string; userId: string }; data: Row; select: Row }) => {
        world.calls.push('items.update'); world.written.push(['chart_of_items', { where, data }]);
        if (world.failWrite) throw new Error('made-up fault: the write failed');
        const found = world.items.find((i) => matches(i as unknown as Row, where)) ?? assert.fail('no item to update');
        Object.assign(found, data);
        return pick(found as unknown as Row, select);
      },
    },
    operations_routines: { findMany: async ({ where, select }: { where: Row; select: Row }) => { note('routines.findMany', where); return world.routines.filter((r) => matches(r as unknown as Row, where)).map((r) => pick(r as unknown as Row, select)); } },
    operations_routine_steps: { findMany: async ({ where, select }: { where: Row; select: Row }) => { note('steps.findMany', where); return world.steps.filter((s) => matches(s as unknown as Row, where)).map((s) => pick(s as unknown as Row, select)); } },
    planned_item_vendors: { findMany: async ({ where, select }: { where: Row; select: Row }) => { note('vendors.findMany', where); return world.vendors.filter((v) => matches(v as unknown as Row, where)).map((v) => pick(v as unknown as Row, select)); } },
  };
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): Answer => ({ status: init?.status ?? 200, body }) } };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/ensure-bookkeeping': return { requireEntitySetup: async (): Promise<Answer | null> => { world.calls.push('entity setup'); return world.setup; } };
      case '@/lib/auth-helpers': return { requireTabAccess: async (userId: string, tab: string): Promise<Answer | null> => { world.calls.push(`tab ${tab} for ${userId}`); return world.tab; } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (label: string, message: string, error: unknown): Answer => (error instanceof ValidationError ? { status: error.status, body: { error: error.message, ...(error.field !== undefined ? { field: error.field } : {}) } } : { status: 500, body: { error: message, label }, thrown: error }) };
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { world.calls.push('audit'); world.audits.push(entry); } };
      case '@/lib/coa/scheme': return { renderCode };
      case '@/lib/coa/subAccounts': return subRule;
      case '@/lib/coa/prismaSubAccountDb': return subBinding;
      case '@/lib/coa/whatsappLink': return whatsappRule;
      case '@/lib/coa/chartItems': return chartItemsRule;
      case '@/lib/coa/prismaChartItemDb': return chartItemBinding;
      case '@/lib/operations/parseUuid': return { isValidUuid };
      case '@/lib/operations/stopRecord': return stopRecord;
      default: throw new Error(`onelist01: ${file} imports ${name} — not one it is handed`);
    }
  };
  const js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((k) => k !== '__esModule').sort(), ['GET', 'PATCH', 'POST'], `${file}: its three handlers and nothing else`);
  return exported as { GET: (request: unknown) => Promise<Answer>; POST: (request: unknown) => Promise<Answer>; PATCH: (request: unknown) => Promise<Answer> };
}
const bodyOf = (body: unknown) => ({ json: async (): Promise<unknown> => body });
const notJson = { json: async (): Promise<unknown> => { throw new SyntaxError('made-up: Unexpected token'); } };
const GATE = ['getVerifiedEmail', 'users.findFirst', `tab tab:books for ${CALLER.id}`, 'entity setup'];
const SUB_AS_CALLERS = (id: string) => ({ id, userId: CALLER.id, account: { entity: { userId: CALLER.id } } });
const SUB_AS_CALLERS_FULL = (id: string) => ({ id, userId: CALLER.id, account: { userId: CALLER.id, entity: { userId: CALLER.id } } });
/** A TYPE as the sub-accounts GET answers it. */
const typeAnswer = (world: World, id: string) => {
  const s = world.subs.find((x) => x.id === id) ?? assert.fail(id);
  const a = world.accounts.find((x) => x.id === s.account_id) ?? assert.fail(s.account_id);
  return { id: s.id, accountId: s.account_id, accountCode: a.code, entityId: a.entity_id, code: s.code, name: s.name, is_archived: s.is_archived, whatsappGroupLink: s.whatsapp_group_link };
};
const itemAnswer = (i: Item) => ({ id: i.id, subAccountId: i.sub_account_id, code: i.code, name: i.name, is_archived: i.is_archived });
const usesTideSuppers = (world: World) => {
  world.routines.push({ id: 'routine-made-up-1', user_id: CALLER.id, entity_id: BOOK, name: 'Week Meals', coa_code: null, start_date: null, end_date: null }, { id: 'routine-made-up-2', user_id: CALLER.id, entity_id: BOOK, name: 'Tide Suppers', coa_code: 'P-7350', start_date: null, end_date: null });
  world.steps.push({ id: 'step-made-up-1', user_id: CALLER.id, routine_id: 'routine-made-up-1', activity: 'tide suppers', items: 'Kelp Broth', coa_code: '7350', is_active: true });
};

test('O5 THE ROUTES (RUN on a stand-in prisma) — the sub-accounts PATCH with `archived`: its own path behind the route’s gate; true or false, else 400; with the link, 400; the TYPE read as the caller’s, else 404; a retire refused while the caller’s plans in its book use it; a restore refused under a retired account; the same again writes nothing; the one column by its id AND the caller, ONE audit row; answered as GET answers it — and a body without `archived` takes the link’s path as before', async () => {
  const PATCH = (world: World, body: unknown) => routeOf(world, SUB_ROUTE).PATCH(bodyOf(body));
  // THE GATE, IN ORDER — nothing of the TYPE read.
  const closed = worldOf(); closed.email = null;
  assert.deepEqual([(await PATCH(closed, { id: SUB_10, archived: true })).status, closed.calls], [401, ['getVerifiedEmail']]);
  const stranger = worldOf(); stranger.email = 'nobody@made-up.example';
  assert.deepEqual([(await PATCH(stranger, { id: SUB_10, archived: true })).status, stranger.calls], [404, ['getVerifiedEmail', 'users.findFirst']]);
  for (const step of ['tab', 'setup'] as const) {
    const gated = worldOf();
    const refusal: Answer = { status: step === 'tab' ? 403 : 412, body: { error: `made-up ${step} refusal` } };
    gated[step] = refusal;
    assert.deepEqual(await PATCH(gated, { id: SUB_10, archived: true }), refusal);
    assert.deepEqual(gated.calls, step === 'tab' ? GATE.slice(0, 3) : GATE, `${step}: tab:books before the read`);
  }
  // BOTH KEYS, AND NOT A BOOLEAN — 400, nothing read.
  for (const [body, answer] of [
    [{ id: SUB_10, archived: true, whatsappGroupLink: 'https://chat.whatsapp.com/MadeUpCode01' }, { error: 'send archived or whatsappGroupLink, one at a time' }],
    [{ id: SUB_10, archived: false, whatsappGroupLink: null }, { error: 'send archived or whatsappGroupLink, one at a time' }],
    [{ id: SUB_10, archived: 'true' }, { error: 'archived is true or false', field: 'archived' }],
    [{ id: SUB_10, archived: 1 }, { error: 'archived is true or false', field: 'archived' }],
    [{ id: SUB_10, archived: null }, { error: 'archived is true or false', field: 'archived' }],
  ] as const) {
    const world = worldOf();
    assert.deepEqual(await PATCH(world, body), { status: 400, body: answer }, JSON.stringify(body));
    assert.deepEqual([world.calls, world.written, world.audits], [GATE, [], []]);
  }
  // ANOTHER USER'S TYPE, ONE IN ANOTHER USER'S BOOK, NONE — the defensive 404; nothing written.
  for (const id of [uuid(30), uuid(99)]) {
    const world = worldOf();
    assert.deepEqual(await PATCH(world, { id, archived: true }), { status: 404, body: { error: 'Sub-account not found' } });
    assert.deepEqual([world.calls, world.asked], [[...GATE, 'subs.findFirst'], [['subs.findFirst', SUB_AS_CALLERS(id)]]]);
    assert.deepEqual([world.written, world.audits], [[], []]);
  }
  const elsewhere = worldOf(); elsewhere.accounts[0].entity.userId = OTHER.id;
  assert.deepEqual((await PATCH(elsewhere, { id: SUB_10, archived: true })).status, 404, 'its account’s book another user’s');
  // NO `archived` — the link's path, as before: the link written, never is_archived; no plan read.
  const linked = worldOf();
  assert.equal((await PATCH(linked, { id: SUB_10, whatsappGroupLink: 'https://chat.whatsapp.com/MadeUpCode01' })).status, 200);
  assert.deepEqual([linked.calls, linked.written], [[...GATE, 'subs.findFirst', 'subs.update', 'audit'], [['chart_of_sub_accounts', { where: { id: SUB_10, userId: CALLER.id }, data: { whatsapp_group_link: 'https://chat.whatsapp.com/MadeUpCode01' } }]]]);
  const bare = worldOf(); bare.subs[0].whatsapp_group_link = 'https://chat.whatsapp.com/MadeUpCode01';
  await PATCH(bare, { id: SUB_10 });
  assert.deepEqual(bare.written, [['chart_of_sub_accounts', { where: { id: SUB_10, userId: CALLER.id }, data: { whatsapp_group_link: null } }]], '{ id } alone removes the link, as it did');
  // A RETIRE WHILE USED — the count, the caller's plans in the account's book; nothing written.
  const used = worldOf(); usesTideSuppers(used);
  assert.deepEqual(await PATCH(used, { id: SUB_10, archived: true }), { status: 409, body: { error: '2 plans and one-offs on the time sheet use P-7350-10 Tide Suppers — change them there first' } });
  assert.deepEqual(used.calls, [...GATE, 'subs.findFirst', 'routines.findMany', 'steps.findMany'], 'no vendor row read for a subcategory');
  assert.deepEqual(used.asked.slice(1), [['routines.findMany', { user_id: CALLER.id, entity_id: BOOK }], ['steps.findMany', { user_id: CALLER.id, routine_id: { in: ['routine-made-up-1', 'routine-made-up-2'] } }]], 'the caller’s plans, in the account’s book');
  assert.deepEqual([used.written, used.audits, used.subs[0].is_archived], [[], [], false]);
  // A RETIRE UNUSED — the one column, by its id and the caller; ONE audit row; answered as GET answers it.
  const free = worldOf();
  const route = routeOf(free, SUB_ROUTE);
  const out = await route.PATCH(bodyOf({ id: SUB_10, archived: true }));
  assert.deepEqual(free.calls, [...GATE, 'subs.findFirst', 'routines.findMany', 'steps.findMany', 'subs.update', 'audit']);
  assert.deepEqual(free.written, [['chart_of_sub_accounts', { where: { id: SUB_10, userId: CALLER.id }, data: { is_archived: true } }]]);
  assert.deepEqual(free.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
    action: { type: 'system_other', description: 'retired P-7350-10 Tide Suppers' },
    target: { table: 'chart_of_sub_accounts', id: SUB_10 },
    payload: { before: { is_archived: false }, after: { is_archived: true } },
  }]);
  assert.deepEqual(out, { status: 200, body: { subAccount: typeAnswer(free, SUB_10) } });
  const read = await route.GET({ url: `http://localhost/api/chart-of-accounts/sub-accounts?entity_id=${BOOK}&include_archived=true` });
  assert.deepEqual((read.body.subAccounts as Row[]).find((s) => s.id === SUB_10), out.body.subAccount, 'answered as GET answers it');
  // A RESTORE UNDER A RETIRED ACCOUNT — refused, no plan read; under an active one — written, audited.
  const under = worldOf(); under.accounts[0].is_archived = true;
  assert.deepEqual(await PATCH(under, { id: SUB_20, archived: false }), { status: 409, body: { error: 'P-7350 Tide Fund is retired — restore it first' } });
  assert.deepEqual([under.calls, under.written, under.audits], [[...GATE, 'subs.findFirst'], [], []]);
  const back = worldOf();
  assert.deepEqual(await PATCH(back, { id: SUB_20, archived: false }), { status: 200, body: { subAccount: { ...typeAnswer(back, SUB_20), is_archived: false } } });
  assert.deepEqual([back.written, (back.audits[0].action as Row).description, back.audits.length], [[['chart_of_sub_accounts', { where: { id: SUB_20, userId: CALLER.id }, data: { is_archived: false } }]], 'restored P-7350-20 Salt Lunches', 1]);
  // THE SAME AGAIN — nothing read past the TYPE, nothing written, nothing audited.
  for (const [id, archived] of [[SUB_20, true], [SUB_10, false]] as const) {
    const again = worldOf();
    assert.deepEqual(await PATCH(again, { id, archived }), { status: 200, body: { subAccount: typeAnswer(again, id) } });
    assert.deepEqual([again.calls, again.written, again.audits], [[...GATE, 'subs.findFirst'], [], []]);
  }
  // THE CODE: the path dispatched before the link's read; its write owned; its own fault line.
  const src = code(SUB_ROUTE);
  assert.ok(flat(src).includes("if (Object.prototype.hasOwnProperty.call(sent, 'archived')) return archiveType(sent, id, user, userEmail);"), 'a body holding archived is the retire’s path');
  assert.ok(src.indexOf("return archiveType(sent, id, user, userEmail);") < src.indexOf('const select = { id: true, account_id: true, code: true, name: true, is_archived: true, whatsapp_group_link: true, account: { select: { code: true, entity_id: true,'), 'before the link’s read');
  assert.deepEqual(judgeWrites(src).filter((v) => v.fn === 'archiveType').map((v) => [`${v.site.model}.${v.site.op}`, v.ok]), [['chart_of_sub_accounts.update', true]]);
  assert.match(flat(src), /return failClosedResponse\('COA sub-account retire', 'Failed to retire or restore the sub-account', error\);/);
});

test('O5 THE ROUTES (RUN on a stand-in prisma) — the items route: the route’s gate on all three, tab:books before any read; GET the caller’s subcategories first, then the caller’s items under them alone, by subcategory then code; POST under a subcategory of the caller’s, else 400 or the defensive 404, the rule’s refusals, 201; PATCH the item as the caller’s, else 404, the one rule, the one column by its id AND the caller, ONE audit row; not JSON 400', async () => {
  const handlers = (world: World) => routeOf(world, ITEM_ROUTE);
  const GET_URL = { url: `http://localhost/api/chart-of-accounts/items?entity_id=${BOOK}` };
  const ALL_URL = { url: `http://localhost/api/chart-of-accounts/items?entity_id=${BOOK}&include_archived=true` };
  // THE GATE, IN ORDER, ON ALL THREE — nothing read before it.
  for (const call of [(r: ReturnType<typeof handlers>) => r.GET(GET_URL), (r: ReturnType<typeof handlers>) => r.POST(bodyOf({ subAccountId: SUB_10, name: 'Reef Tea' })), (r: ReturnType<typeof handlers>) => r.PATCH(bodyOf({ id: ITEM_A, archived: true }))]) {
    const closed = worldOf(); closed.email = null;
    assert.deepEqual([(await call(handlers(closed))).status, closed.calls], [401, ['getVerifiedEmail']]);
    const stranger = worldOf(); stranger.email = 'nobody@made-up.example';
    assert.deepEqual([(await call(handlers(stranger))).status, stranger.calls], [404, ['getVerifiedEmail', 'users.findFirst']]);
    for (const step of ['tab', 'setup'] as const) {
      const gated = worldOf();
      const refusal: Answer = { status: step === 'tab' ? 403 : 412, body: { error: `made-up ${step} refusal` } };
      gated[step] = refusal;
      assert.deepEqual(await call(handlers(gated)), refusal);
      assert.deepEqual(gated.calls, step === 'tab' ? GATE.slice(0, 3) : GATE, `${step}: tab:books before the read`);
    }
  }
  // GET — the caller's subcategories of the book first, then the caller's items under those alone. Another user's item never answered,
  // even one planted under the caller's subcategory.
  const reading = worldOf();
  const all = await handlers(reading).GET(ALL_URL);
  assert.deepEqual(reading.asked, [
    ['subs.findMany', { userId: CALLER.id, account: { userId: CALLER.id, entity: { userId: CALLER.id }, entity_id: BOOK } }],
    ['items.findMany', { userId: CALLER.id, sub_account_id: { in: [SUB_10, SUB_20] } }],
  ]);
  assert.deepEqual(all, { status: 200, body: { items: [reading.items[1], reading.items[0], reading.items[2]].map(itemAnswer) } }, 'by subcategory, then code — retired ones too');
  const active = worldOf();
  assert.deepEqual(await handlers(active).GET(GET_URL), { status: 200, body: { items: [itemAnswer(active.items[0])] } }, 'active items under active subcategories of active accounts');
  assert.deepEqual(active.asked, [
    ['subs.findMany', { userId: CALLER.id, account: { userId: CALLER.id, entity: { userId: CALLER.id }, entity_id: BOOK, is_archived: false }, is_archived: false }],
    ['items.findMany', { userId: CALLER.id, sub_account_id: { in: [SUB_10] }, is_archived: false }],
  ]);
  // POST — not JSON, no subAccountId: 400, nothing read; not a uuid, another user's, one in another user's book, none: the defensive 404.
  for (const [request, answer] of [[notJson, { status: 400, body: { error: stopRecord.BODY_NOT_JSON_WORDS } }], [bodyOf({ name: 'Reef Tea' }), { status: 400, body: { error: 'subAccountId is required', field: 'subAccountId' } }], [bodyOf([SUB_10]), { status: 400, body: { error: 'subAccountId is required', field: 'subAccountId' } }], [bodyOf({ subAccountId: 'sub-made-up-not-a-uuid', name: 'Reef Tea' }), { status: 404, body: { error: 'Sub-account not found' } }]] as const) {
    const world = worldOf();
    assert.deepEqual(await handlers(world).POST(request), answer);
    assert.deepEqual([world.calls, world.written], [GATE, []]);
  }
  for (const id of [uuid(30), uuid(99)]) {
    const world = worldOf();
    assert.deepEqual(await handlers(world).POST(bodyOf({ subAccountId: id, name: 'Reef Tea' })), { status: 404, body: { error: 'Sub-account not found' } });
    assert.deepEqual([world.asked, world.written], [[['subs.findFirst', SUB_AS_CALLERS_FULL(id)]], []]);
  }
  const foreignBook = worldOf(); foreignBook.accounts[0].entity.userId = OTHER.id;
  assert.equal((await handlers(foreignBook).POST(bodyOf({ subAccountId: SUB_10, name: 'Reef Tea' }))).status, 404);
  // The rule's refusals, verbatim at their status.
  const underRetired = worldOf();
  assert.deepEqual(await handlers(underRetired).POST(bodyOf({ subAccountId: SUB_20, name: 'Reef Tea' })), { status: 409, body: { error: 'P-7350-20 Salt Lunches is retired — restore it before adding an item under it', field: 'subAccountId' } });
  assert.deepEqual(underRetired.written, []);
  assert.deepEqual(await handlers(worldOf()).POST(bodyOf({ subAccountId: SUB_10, name: 'sea bread' })), { status: 409, body: { error: 'P-7350-10-10 Sea Bread is retired — it keeps its name', field: 'name' } });
  // ADDED — the caller's, the next code over every code the subcategory's items of the caller hold; 201.
  const adding = worldOf();
  const added = await handlers(adding).POST(bodyOf({ subAccountId: SUB_10, name: ' Reef  Tea ' }));
  assert.deepEqual(added, { status: 201, body: { success: true, item: itemAnswer(adding.items[adding.items.length - 1]) } });
  assert.deepEqual((added.body.item as Row).code, '30', 'above 10 and 20 — the caller’s; another user’s planted 30 is not read');
  assert.deepEqual(adding.calls, [...GATE, 'subs.findFirst', 'items.findMany', 'items.create']);
  assert.deepEqual(adding.asked.slice(1), [['items.findMany', { userId: CALLER.id, sub_account_id: SUB_10 }]]);
  assert.deepEqual(adding.written, [['chart_of_items', { data: { userId: CALLER.id, sub_account_id: SUB_10, code: '30', name: 'Reef Tea', created_by: CALLER.email } }]]);
  // PATCH — not JSON, a bad id, a bad archived: 400, nothing read.
  for (const [request, answer] of [[notJson, { error: stopRecord.BODY_NOT_JSON_WORDS }], [bodyOf({ archived: true }), { error: 'id is required', field: 'id' }], [bodyOf({ id: 'item-made-up-not-a-uuid', archived: true }), { error: 'id is required', field: 'id' }], [bodyOf({ id: ITEM_A, archived: 'yes' }), { error: 'archived is true or false', field: 'archived' }], [bodyOf({ id: ITEM_A }), { error: 'archived is true or false', field: 'archived' }]] as const) {
    const world = worldOf();
    assert.deepEqual(await handlers(world).PATCH(request), { status: 400, body: answer }, JSON.stringify(answer));
    assert.deepEqual([world.calls, world.written], [GATE, []]);
  }
  // Another user's item — or one under a subcategory not the caller's — the defensive 404.
  const foreign = worldOf();
  assert.deepEqual(await handlers(foreign).PATCH(bodyOf({ id: uuid(104), archived: true })), { status: 404, body: { error: 'Item not found' } });
  assert.deepEqual([foreign.asked, foreign.written, foreign.audits], [[['items.findFirst', { id: uuid(104), userId: CALLER.id }]], [], []]);
  const astray = worldOf(); astray.subs[0].userId = OTHER.id;
  assert.deepEqual(await handlers(astray).PATCH(bodyOf({ id: ITEM_A, archived: true })), { status: 404, body: { error: 'Item not found' } });
  assert.deepEqual(astray.asked, [['items.findFirst', { id: ITEM_A, userId: CALLER.id }], ['subs.findFirst', SUB_AS_CALLERS_FULL(SUB_10)]]);
  // A RETIRE WHILE USED — the caller's plans in the book, with their vendor rows; nothing written.
  const used = worldOf(); usesTideSuppers(used); used.vendors.push({ user_id: CALLER.id, routine_id: 'routine-made-up-2', step_id: null, items: 'kelp broth' });
  assert.deepEqual(await handlers(used).PATCH(bodyOf({ id: ITEM_A, archived: true })), { status: 409, body: { error: '2 plans and one-offs on the time sheet use P-7350-10-20 Kelp Broth — change them there first' } });
  assert.deepEqual(used.calls, [...GATE, 'items.findFirst', 'subs.findFirst', 'routines.findMany', 'steps.findMany', 'vendors.findMany']);
  assert.deepEqual(used.asked[4], ['vendors.findMany', { user_id: CALLER.id, OR: [{ routine_id: { in: ['routine-made-up-1', 'routine-made-up-2'] } }, { step_id: { in: ['step-made-up-1'] } }] }]);
  assert.deepEqual([used.written, used.audits], [[], []]);
  // A RETIRE UNUSED — the one column, by its id and the caller; ONE audit row; { item }.
  const free = worldOf();
  assert.deepEqual(await handlers(free).PATCH(bodyOf({ id: ITEM_A, archived: true })), { status: 200, body: { item: { ...itemAnswer(free.items[0]), is_archived: true } } });
  assert.deepEqual(free.written, [['chart_of_items', { where: { id: ITEM_A, userId: CALLER.id }, data: { is_archived: true } }]]);
  assert.deepEqual(free.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
    action: { type: 'system_other', description: 'retired P-7350-10-20 Kelp Broth' },
    target: { table: 'chart_of_items', id: ITEM_A },
    payload: { before: { is_archived: false }, after: { is_archived: true } },
  }]);
  // A RESTORE UNDER A RETIRED SUBCATEGORY — refused; under active ones — written.
  const under = worldOf(); under.items[2].is_archived = true;
  assert.deepEqual(await handlers(under).PATCH(bodyOf({ id: uuid(103), archived: false })), { status: 409, body: { error: 'P-7350-20 Salt Lunches is retired — restore it first' } });
  assert.deepEqual([under.written, under.audits], [[], []]);
  const back = worldOf();
  assert.equal((await handlers(back).PATCH(bodyOf({ id: ITEM_B, archived: false }))).status, 200);
  assert.deepEqual([back.written, back.audits.length, (back.audits[0].action as Row).description], [[['chart_of_items', { where: { id: ITEM_B, userId: CALLER.id }, data: { is_archived: false } }]], 1, 'restored P-7350-10-10 Sea Bread']);
  // THE SAME AGAIN — nothing written, nothing audited, no plan read.
  const again = worldOf();
  assert.deepEqual(await handlers(again).PATCH(bodyOf({ id: ITEM_B, archived: true })), { status: 200, body: { item: itemAnswer(again.items[1]) } });
  assert.deepEqual([again.calls, again.written, again.audits], [[...GATE, 'items.findFirst', 'subs.findFirst'], [], []]);
  // A FAULT — the fixed line.
  const faulty = worldOf(); faulty.failWrite = true;
  const fault = await handlers(faulty).PATCH(bodyOf({ id: ITEM_A, archived: true }));
  assert.deepEqual([fault.status, fault.body, faulty.audits], [500, { error: 'Failed to retire or restore the item', label: 'COA item retire' }, []], 'nothing audited');
  // THE CODE: three handlers the ownership law reads; the PATCH proves who is asking before it writes; its one write owned; no 403, no paid call.
  const src = code(ITEM_ROUTE);
  assert.deepEqual(exportedMethods(src).map((m) => `${m.method}:${m.form}`), ['GET:function', 'POST:function', 'PATCH:function']);
  const patch = handlerIdentity(src).find((h) => h.method === 'PATCH') ?? assert.fail('the law reads the PATCH');
  assert.ok(patch.identityAt !== null && patch.firstWriteAt !== null && patch.identityAt < patch.firstWriteAt);
  assert.deepEqual(judgeWrites(src).map((v) => [v.fn, `${v.site.model}.${v.site.op}`, v.ok]), [['PATCH', 'chart_of_items.update', true]]);
  assert.doesNotMatch(src, /status: 403/);
  assert.doesNotMatch(src, /\bfetch\s*\(|anthropic|openai|stripe/i, 'no paid call');
  assert.equal(src.split('return failClosedResponse(').length - 1, 3, 'each handler’s fault, the fixed line');
});

// ── O6 · THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────

type TypesProps = Parameters<typeof AccountTypes>[0];
type Levels = TypesProps['levels'];
const ACCOUNT: TypesProps['account'] = { id: 'acct-made-up-7350', code: '7350', name: 'Tide Fund', accountType: 'expense', balanceType: 'D', subType: null, settledBalance: '0', pendingBalance: '0', entityId: BOOK, entityType: 'personal', is_archived: false };
const TYPES: TypesProps['types'] = [
  { id: 'sub-made-up-10', accountId: ACCOUNT.id, code: '10', name: 'Tide Suppers', is_archived: false, whatsappGroupLink: null },
  { id: 'sub-made-up-20', accountId: ACCOUNT.id, code: '20', name: 'Salt Lunches', is_archived: true, whatsappGroupLink: null },
];
const ITEMS: TypesProps['items'] = [
  { id: 'item-made-up-1', subAccountId: 'sub-made-up-10', code: '20', name: 'Kelp Broth', is_archived: false },
  { id: 'item-made-up-2', subAccountId: 'sub-made-up-10', code: '30', name: 'Sea Bread', is_archived: true },
  { id: 'item-made-up-3', subAccountId: 'sub-made-up-20', code: '10', name: 'Brine Tea', is_archived: false },
  { id: 'item-made-up-4', subAccountId: 'sub-made-up-other', code: '10', name: 'Elsewhere Soup', is_archived: false },
];
const levelsOf = (over: Partial<Levels> = {}): Levels => ({ itemFormId: null, itemName: '', itemSaving: false, itemError: null, itemDone: null, onOpenItem: nothing, onItemNameChange: nothing, onCancelItem: nothing, onSubmitItem: nothing, busyId: null, refused: null, onRetireType: nothing, onRetireItem: nothing, ...over });
const propsOf = (over: Partial<TypesProps> = {}): TypesProps => ({
  account: ACCOUNT, typeCodeOf: (t) => deriveAccountString({ entityType: 'personal', code: ACCOUNT.code, subType: t.code }), types: TYPES, isAdding: false, typeName: '', typeSaving: false, typeError: null, typeDone: null,
  onOpen: nothing, onNameChange: nothing, onCancel: nothing, onSubmit: nothing,
  linkBox: { openId: null, draft: '', saving: false, error: null, done: null, onOpen: nothing, onDraftChange: nothing, onSave: nothing, onCancel: nothing },
  items: ITEMS, itemCodeOf: (t, item) => itemCodeOf({ entityType: 'personal', accountCode: ACCOUNT.code, subCode: t.code, itemCode: item.code }), levels: levelsOf(), ...over,
});
const tableHtml = (props: TypesProps): string => renderToStaticMarkup(React.createElement('table', null, React.createElement('tbody', null, React.createElement(AccountTypes, props))));
/** The rows of the drawn table, each its own markup. */
const rowsOf = (html: string): string[] => html.match(/<tr\b[\s\S]*?<\/tr>/g) ?? [];
const BUTTON = 'px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-muted rounded hover:bg-bg-row disabled:opacity-50';
/** Every element of a React tree, in its order — the handlers are read off it and called. */
function reactElements(node: React.ReactNode): React.ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(reactElements);
  if (!React.isValidElement(node)) return [];
  const props = node.props as { children?: React.ReactNode };
  return [node, ...reactElements(props.children)];
}

test('O6 THE PAGE (RENDERED, its handlers CALLED): "+ add a subcategory", its box "Subcategory name"; under each subcategory its items with their four-part codes, a retired one marked; "+ add an item" under an active subcategory of an active account alone; Retire / Restore at the right of each subcategory row after its WhatsApp cell and of each item row, in the account row’s button classes; a refusal in red on its row; the items read once beside the types, a failed read the page’s failure line; done — the types and the items read again', () => {
  const html = tableHtml(propsOf());
  const rows = rowsOf(html);
  // The subcategory rows, each followed by its items, then its "+ add an item" when it takes one.
  assert.deepEqual(rows.map((r) => (/data-type="(\d+)"/.exec(r)?.[0] ?? /data-item="(\d+)"/.exec(r)?.[0] ?? /data-item-add="(\d+)"/.exec(r)?.[0] ?? /data-add-type/.exec(r)?.[0] ?? '?')), [
    'data-type="10"', 'data-item="20"', 'data-item="30"', 'data-item-add="10"', 'data-type="20"', 'data-item="10"', 'data-add-type',
  ], 'each subcategory, its items, its "+ add an item" — none under the retired one; another subcategory’s item nowhere');
  assert.ok(!html.includes('Elsewhere Soup'));
  // An item's row: its four-part code and its name; a retired one marked and dimmed.
  const [, kelp, sea] = rows;
  assert.match(kelp, /<td class="px-3 py-1 pl-12 font-mono text-\[11px\] text-text-secondary">P-7350-10-20<\/td>/);
  assert.match(kelp, /<span>Kelp Broth<\/span>/);
  assert.match(sea, /^<tr class="bg-white opacity-70" data-item="30" data-retired="true">/);
  assert.match(sea, /Sea Bread<span class="ml-2 rounded border border-amber-300 bg-amber-50 px-1\.5 py-0\.5 text-\[9px\] font-mono uppercase tracking-wider text-amber-700">retired<\/span>/);
  // Retire, or Restore when retired — in the account row's button classes; on the subcategory's row after its WhatsApp cell.
  const retireOf = (row: string): string | undefined => /<button type="button" class="([^"]*)" data-level-retire="(retire|restore)">(Retire|Restore)<\/button>/.exec(row)?.slice(1).join(' | ');
  assert.deepEqual([rows[0], kelp, sea, rows[4], rows[5]].map(retireOf), [`${BUTTON} | retire | Retire`, `${BUTTON} | retire | Retire`, `${BUTTON} | restore | Restore`, `${BUTTON} | restore | Restore`, `${BUTTON} | retire | Retire`]);
  assert.ok(rows[0].indexOf('+ WhatsApp group link') > -1 && rows[0].indexOf('+ WhatsApp group link') < rows[0].indexOf('data-level-retire'), 'after the WhatsApp cell');
  // "+ add an item" — its words, under the active subcategory; "+ add a subcategory" — its words.
  assert.match(rows[3], /<button type="button" class="text-\[10px\] text-text-muted hover:text-brand-purple-deep" data-add-item="true">\+ add an item<\/button>/);
  assert.match(rows[6], />\+ add a subcategory<\/button>/);
  assert.equal(ADD_TYPE_WORDS, '+ add a subcategory');
  // Under a retired account: no "+ add an item" at all — Restore still on each row.
  const retiredHtml = tableHtml(propsOf({ account: { ...ACCOUNT, is_archived: true } }));
  assert.ok(!retiredHtml.includes('data-item-add') && !retiredHtml.includes('+ add an item'));
  assert.equal(rowsOf(retiredHtml).filter((r) => r.includes('data-level-retire')).length, 5);
  // The boxes: "Subcategory name"; "Item name" with Add and Cancel, its refusal in red; the answer on the subcategory.
  assert.match(tableHtml(propsOf({ isAdding: true })), /aria-label="Subcategory name"/);
  const open = rowsOf(tableHtml(propsOf({ levels: levelsOf({ itemFormId: 'sub-made-up-10', itemName: 'Reef Tea', itemError: 'made-up refusal' }) })));
  const form = open.find((r) => r.includes('data-item-form="10"')) ?? assert.fail('the box under Tide Suppers');
  assert.match(form, /<input type="text" aria-label="Item name" placeholder="name" class="[^"]*" autofocus="" data-item-name="true" value="Reef Tea"\/>/);
  assert.match(form, />Add<\/button>/);
  assert.match(form, />Cancel<\/button>/);
  assert.match(form, /<div class="text-xs text-red-500" role="alert" data-item-error="true">made-up refusal<\/div>/);
  assert.ok(!open.some((r) => r.includes('data-item-add="10"')), 'the box in place of "+ add an item"');
  const done = rowsOf(tableHtml(propsOf({ levels: levelsOf({ itemDone: { id: 'sub-made-up-10', words: itemAddedWords('Reef Tea', 'P-7350-10', 'Tide Suppers', '40') } }) })));
  assert.match(done[3], /<span class="ml-2 text-\[11px\] text-emerald-700" data-item-done="true">Reef Tea added under P-7350-10 Tide Suppers as 40<\/span>/);
  // A refusal in red on its own row, and on no other.
  const refusedRows = rowsOf(tableHtml(propsOf({ levels: levelsOf({ refused: { id: 'item-made-up-1', words: '1 plans and one-offs on the time sheet use P-7350-10-20 Kelp Broth — change them there first' } }) })));
  assert.deepEqual(refusedRows.map((r) => r.includes('data-level-refused')), [false, true, false, false, false, false, false]);
  assert.match(refusedRows[1], /<div class="text-\[11px\] text-red-500" role="alert" data-level-refused="true">1 plans and one-offs on the time sheet use P-7350-10-20 Kelp Broth — change them there first<\/div>/);
  assert.match(rowsOf(tableHtml(propsOf({ levels: levelsOf({ busyId: 'sub-made-up-10' }) })))[0], /<button type="button" disabled="" class="[^"]*" data-level-retire="retire">\.\.\.<\/button>/, 'in flight');
  // THE HANDLERS, CALLED.
  const seen: unknown[] = [];
  const tree = AccountTypes(propsOf({ levels: levelsOf({ onRetireType: (t, archived) => seen.push(['type', t.id, archived]), onRetireItem: (item, archived) => seen.push(['item', item.id, archived]), onOpenItem: (t) => seen.push(['open', t.id]) }) }));
  for (const el of reactElements(tree)) {
    const props = el.props as { onClick?: () => void; 'data-add-item'?: boolean };
    if (el.type !== TypeWhatsAppCell && typeof props.onClick === 'function' && (props['data-add-item'] === true || 'retired' in props)) props.onClick();
  }
  assert.deepEqual(seen, [['type', 'sub-made-up-10', true], ['item', 'item-made-up-1', true], ['item', 'item-made-up-2', false], ['open', 'sub-made-up-10'], ['type', 'sub-made-up-20', false], ['item', 'item-made-up-3', true]]);
  const submitted: unknown[] = [];
  const formTree = AccountTypes(propsOf({ levels: levelsOf({ itemFormId: 'sub-made-up-10', onSubmitItem: (t, typeCode) => submitted.push([t.id, typeCode]) }) }));
  const formEl = reactElements(formTree).find((el) => el.type === 'form' && (el.props as { onSubmit?: unknown }).onSubmit !== undefined && reactElements((el.props as { children: React.ReactNode }).children).some((c) => (c.props as Row)['data-item-name'] === true)) ?? assert.fail('the item form');
  let prevented = false;
  (formEl.props as { onSubmit: (e: { preventDefault: () => void }) => void }).onSubmit({ preventDefault: () => { prevented = true; } });
  assert.deepEqual([submitted, prevented], [[['sub-made-up-10', 'P-7350-10']], true]);
  // THE PAGE'S OWN LINES: the items read once beside the types, every one; a failed read the failure line; the add, the retire.
  const page = flat(code(TABLE));
  assert.match(page, /const res = await fetch\(`\/api\/chart-of-accounts\/items\?entity_id=\$\{encodeURIComponent\(entityId\)\}&include_archived=true`\); if \(!res\.ok\) throw new Error\(await failureText\(res, 'Failed to fetch the items'\)\); const data = await res\.json\(\); if \(!Array\.isArray\(data\?\.items\)\) throw new Error\('the items came back with no list'\); setItems\(data\.items\); \} catch \(err\) \{ setError\(messageOf\(err\)\); \}/);
  assert.match(page, /useEffect\(\(\) => \{ fetchItems\(\); \}, \[fetchItems\]\);/);
  assert.match(page, /setItemDone\(\{ id: type\.id, words: itemAddedWords\(data\.item\.name, typeCode, type\.name, data\.item\.code\) \}\); setItemFormId\(null\); setItemName\(''\); await fetchItems\(\);/);
  assert.match(page, /const res = await fetch\(`\/api\/chart-of-accounts\/\$\{route\}`, \{ method: 'PATCH', headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(\{ id, archived \}\), \}\); if \(!res\.ok\) throw new Error\(await failureText\(res, archived \? 'Failed to retire' : 'Failed to restore'\)\); await fetchTypes\(\); await fetchItems\(\); \} catch \(err\) \{ setLevelRefused\(\{ id, words: messageOf\(err\) \}\); \}/);
  assert.match(page, /onRetireType: \(type, archived\) => setLevelRetired\('sub-accounts', type\.id, archived\), onRetireItem: \(item, archived\) => setLevelRetired\('items', item\.id, archived\),/);
  assert.match(page, /itemCodeOf=\{\(t, item\) => \(digits === null \? BLANK : itemCodeOf\(\{ entityType, accountCode: digits, subCode: t\.code, itemCode: item\.code \}\)\)\}/, 'the four parts as the type’s code reads its three');
  assert.match(page, /aria-label="Subcategory name"/);
});

// ── O7 · THE MIGRATION AND THE MODEL ─────────────────────────────────────────────────────────────────────────────

test('O7 THE MIGRATION AND THE MODEL: one file — the table created empty, its CHECKs, its two uniques, its index, its two foreign keys; no row read or changed; its header; the model after the schema’s last model, scalars only, its uniques and index and the check-constraints line — this step’s lines where it put them, so no line above them moved; the client holds it', () => {
  assert.deepEqual(readdirSync(MIGRATION_DIR), ['migration.sql'], 'its one file');
  const statements = code(MIGRATION).split(';').map(flat).filter((s) => s !== '');
  assert.deepEqual(statements, [
    'CREATE TABLE "chart_of_items" ("id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" TEXT NOT NULL, "sub_account_id" UUID NOT NULL, "code" VARCHAR(2) NOT NULL, "name" VARCHAR(100) NOT NULL, "is_archived" BOOLEAN NOT NULL DEFAULT false, "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(6) NOT NULL, "created_by" TEXT, CONSTRAINT "chart_of_items_pkey" PRIMARY KEY ("id"), CONSTRAINT "chart_of_items_code_two_digits" CHECK ("code" ~ \'^[0-9]{2}$\'), CONSTRAINT "chart_of_items_name_not_blank" CHECK (length(btrim("name")) > 0))',
    'CREATE UNIQUE INDEX "chart_of_items_sub_account_id_code_key" ON "chart_of_items"("sub_account_id", "code")',
    'CREATE UNIQUE INDEX "chart_of_items_sub_account_id_name_key" ON "chart_of_items"("sub_account_id", "name")',
    'CREATE INDEX "chart_of_items_userId_idx" ON "chart_of_items"("userId")',
    'ALTER TABLE "chart_of_items" ADD CONSTRAINT "chart_of_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE',
    'ALTER TABLE "chart_of_items" ADD CONSTRAINT "chart_of_items_sub_account_id_fkey" FOREIGN KEY ("sub_account_id") REFERENCES "chart_of_sub_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE',
  ]);
  assert.doesNotMatch(code(MIGRATION), /\bUPDATE\s+"|\bDELETE\s+FROM\b|\bDROP\b|\bINSERT\b|\bTRIGGER\b|\bSELECT\b/i, 'no row read, touched or added; nothing dropped');
  const said = comments(MIGRATION);
  assert.match(said, /^-- ONELIST-01 \(Alex, 2026-12-22\) — A TABLE: THE CHART'S ITEMS\./);
  for (const words of ['chart_of_items — NEW.', 'code is never typed: it is the next by the one code rule (src/lib/coa/subAccounts.ts nextSubCode', 'nextSubCode', 'ON DELETE RESTRICT', 'src/lib/coa/chartItems.ts', 'the table\'s one writer', 'NO BACKFILL. The table is created empty. No existing row of any table is read, updated or deleted.', 'AUTHORED, NOT APPLIED', 'scripts/migrate-gate.ts']) assert.ok(said.includes(words), words);
  // The model — this step's lines, where it put them: after the schema's last model, :5057 to :5087.
  const lines = whole(SCHEMA).split('\n');
  assert.equal(lines[5056], '', ':5057 — the blank line after the model that stood last');
  assert.match(lines[5057], /^\/\/\/ ONELIST-01 \(Alex, 2026-12-22\): an ITEM \/ SERVICE — a two-digit code and a name under ONE sub-account, the chart's fourth level:$/, ':5058 — its note');
  assert.match(lines[5062], /live in the migration \(20261222050000_onelist_01_chart_items\)/, 'the note names its migration');
  assert.equal(lines[5065], "/// It stands after the schema's last model.");
  assert.equal(lines[5066], '/// This table contains check constraints and requires additional setup for migrations. Visit https://pris.ly/d/check-constraints for more info.', ':5067 — the check-constraints line');
  assert.deepEqual(lines.slice(5067, 5087).filter((l) => !l.trimStart().startsWith('///')).map((l) => l.trim().split(/\s+/).join(' ')), [
    'model chart_of_items {',
    'id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid',
    'userId String',
    'sub_account_id String @db.Uuid',
    'code String @db.VarChar(2)',
    'name String @db.VarChar(100)',
    'is_archived Boolean @default(false)',
    'created_at DateTime @default(now()) @db.Timestamptz(6)',
    'updated_at DateTime @updatedAt @db.Timestamptz(6)',
    'created_by String?',
    '',
    '@@unique([sub_account_id, code])',
    '@@unique([sub_account_id, name])',
    '@@index([userId])',
    '}',
  ], ':5068 to :5087 — scalars only, no relation');
  assert.equal(lines[5067], 'model chart_of_items {', ':5068');
  assert.equal(lines[5086], '}', ':5087 — its close');
  assert.equal(code(SCHEMA).split('chart_of_items').length - 1, 1, 'named in no other block — no relation, no back-relation: no line above moved');
  assert.deepEqual(Object.keys(Prisma.Chart_of_itemsScalarFieldEnum), ['id', 'userId', 'sub_account_id', 'code', 'name', 'is_archived', 'created_at', 'updated_at', 'created_by'], 'the client holds it');
  assert.match(code(SCHEMA), /\n {2}system_other\n/, 'system_other, the audit type both writes use, already stands in the enum');
});
