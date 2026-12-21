import { ValidationError } from '@/lib/errors/ValidationError';

/**
 * COALEVELS-01 (Alex, 2026-11-27) — THE ONE RULE OF A SUB-ACCOUNT.
 *
 * A sub-account is a two-digit code and a name under ONE chart account: the account is the CATEGORY, the sub-account the TYPE
 * (prisma/schema.prisma chart_of_sub_accounts). A stop is tied to its sub-account by its NAME — subAccountOf, below — so no
 * plan row stores a sub-account's code, and a stop whose name is no sub-account's simply has none.
 *
 * Over a small port (SubAccountDb), as accounts.ts is over ChartDb: the policy runs hermetically in node:test and the route
 * binds it to Prisma (prismaSubAccountDb.ts). Every refusal is a ValidationError the route answers verbatim at its status
 * (failClosed); a thing that cannot be — a stored code that is not two digits, a name standing twice under one account — is
 * thrown by name, never read as something else.
 *
 *   add — the name is required, holds no control character and is at most SUB_NAME_MAX characters; it stands ONCE under its
 *         account by its key (subAccountNameKey), a retired one keeping its name; the code is two digits, free under the
 *         account — or, when none is sent, the next by the one code rule (nextSubCode: the lowest ten above every code the
 *         account holds; ONELIST-01, 2026-12-22: past 90, the lowest code not taken from 01 to 99). Nothing is added under a
 *         retired account. The chart page never sends a code.
 *   None is deleted, renamed or re-coded here: is_archived retires one. ONELIST-01 (Alex, 2026-12-22): a retire and a restore
 *         are written by the sub-accounts route's PATCH, by the one rule of both lower levels (chartItems.ts setLevelArchived) —
 *         this file writes none; until then no retirement was written at all.
 */

export interface SubAccountRow {
  id: string;
  userId: string;
  account_id: string;
  code: string;
  name: string;
  is_archived: boolean;
}

export interface NewSubAccount {
  userId: string;
  account_id: string;
  code: string;
  name: string;
  created_by: string | null;
}

export interface SubAccountDb {
  /** Every sub-account of ONE account of this user — retired ones too. */
  listOfAccount(userId: string, accountId: string): Promise<SubAccountRow[]>;
  insert(row: NewSubAccount): Promise<SubAccountRow>;
}

/** The account a sub-account sits under, as the rule needs it. */
export interface SubAccountParent {
  id: string;
  /** The account's code as the chart renders it — scheme.ts renderCode: the entity's letter and the digits. */
  rendered: string;
  name: string;
  is_archived: boolean;
}

/** chart_of_sub_accounts.name is VarChar(100). */
export const SUB_NAME_MAX = 100;
/** chart_of_sub_accounts.code is two digits — the table's own CHECK. */
export const SUB_CODE_RE = /^[0-9]{2}$/;
/** A code not sent is the next TEN: 10, 20, … */
export const SUB_CODE_STEP = 10;
/** … up to this one. */
export const SUB_CODE_LAST = 90;
/** ONELIST-01 (Alex, 2026-12-22): past the last ten, the lowest code not taken from this one … */
export const SUB_CODE_LOWEST = 1;
/** … to this one — so a level holds more than nine. */
export const SUB_CODE_HIGHEST = 99;
/** A code number as the chart keeps it: two digits. */
const twoDigits = (n: number): string => String(n).padStart(2, '0');

/** C0, DEL and C1. */
const CONTROL_RE = /[\u0000-\u001f\u007f-\u009f]/;

/** The ONE key a sub-account's name is matched by — and a stop's name against it: trimmed, inner whitespace one space, lower case. */
export const subAccountNameKey = (name: string): string => name.trim().replace(/\s+/g, ' ').toLowerCase();

export const SUB_NAME_REQUIRED_WORDS = 'name is required';
export const SUB_NAME_CONTROL_WORDS = 'name holds a control character — type it again without it';
export const SUB_NAME_LONG_WORDS = `name is longer than ${SUB_NAME_MAX} characters`;
export const SUB_CODE_SHAPE_WORDS = 'code is two digits — 10, 20, 35';
/** ONELIST-01 (Alex, 2026-12-22): every code taken — said of what is added under, by its code and its name: an account (a subcategory's), a subcategory (an item's). The tens alone, and "type a free two-digit code", until then. */
export const SUB_CODES_USED_UP_WORDS = (under: string): string => `every code from ${twoDigits(SUB_CODE_LOWEST)} to ${twoDigits(SUB_CODE_HIGHEST)} is taken under ${under}`;

/** A typed name → the name as the chart keeps it: trimmed, inner whitespace one space. The trimmed text is tested for a control character BEFORE its whitespace is collapsed — a tab or a line break inside a name is one. */
export function parseSubName(input: unknown): string {
  const trimmed = typeof input === 'string' ? input.trim() : '';
  if (trimmed === '') throw new ValidationError(SUB_NAME_REQUIRED_WORDS, { field: 'name' });
  if (CONTROL_RE.test(trimmed)) throw new ValidationError(SUB_NAME_CONTROL_WORDS, { field: 'name' });
  const name = trimmed.replace(/\s+/g, ' ');
  if (name.length > SUB_NAME_MAX) throw new ValidationError(SUB_NAME_LONG_WORDS, { field: 'name' });
  return name;
}

/** A typed code → two digits, or why not. */
export function parseSubCode(input: unknown): string {
  const code = typeof input === 'string' ? input.trim() : '';
  if (!SUB_CODE_RE.test(code)) throw new ValidationError(SUB_CODE_SHAPE_WORDS, { field: 'code' });
  return code;
}

/**
 * The code a sub-account takes when none is sent: the lowest ten above EVERY code taken — '10' with none, '30' after 10 and 25.
 * ONELIST-01 (Alex, 2026-12-22): ONE CODE RULE FOR BOTH LOWER LEVELS — a subcategory's under its account, an item's under its
 * subcategory (chartItems.ts addItem). Past SUB_CODE_LAST, the lowest two-digit code not taken, '01' to '99' (SUB_CODE_LOWEST to
 * SUB_CODE_HIGHEST), so a level holds more than nine; none left: null, and the caller says SUB_CODES_USED_UP_WORDS of what it adds
 * under. The chart page never sends a code. Past SUB_CODE_LAST it was null until then. A taken code that is not two digits is
 * thrown by name — a stored one cannot be (the table's CHECK).
 */
export function nextSubCode(taken: readonly string[]): string | null {
  let top = 0;
  for (const code of taken) {
    if (!SUB_CODE_RE.test(code)) throw new Error(`subAccounts: the taken code ${JSON.stringify(code)} is not two digits — a stored code always is`);
    top = Math.max(top, Number(code));
  }
  const next = (Math.floor(top / SUB_CODE_STEP) + 1) * SUB_CODE_STEP;
  if (next <= SUB_CODE_LAST) return String(next);
  for (let n = SUB_CODE_LOWEST; n <= SUB_CODE_HIGHEST; n += 1) {
    if (!taken.includes(twoDigits(n))) return twoDigits(n);
  }
  return null;
}

/** A sub-account in words: its account's rendered code, its own code, its name. */
export const subAccountWords = (parent: Pick<SubAccountParent, 'rendered'>, code: string, name: string): string => `${parent.rendered}-${code} ${name}`;

/** ADD-01 (Alex, 2026-11-30): the Chart of accounts page's "+ add a type" under an active account — a NAME, the code given (nextSubCode) — and its answer, said on that account. ONELIST-01 (Alex, 2026-12-22): it says "+ add a subcategory" — the chart's third level by its name; "+ add a type" until then. */
export const ADD_TYPE_WORDS = '+ add a subcategory';
export const typeAddedWords = (name: string, rendered: string, accountName: string, code: string): string => `${name} added under ${rendered} ${accountName} as ${code}`;

export interface AddSubAccountInput {
  userId: string;
  parent: SubAccountParent;
  name: unknown;
  /** Not sent (undefined): the next ten. */
  code?: unknown;
  createdBy: string | null;
}

export async function addSubAccount(db: SubAccountDb, input: AddSubAccountInput): Promise<SubAccountRow> {
  const { parent } = input;
  const name = parseSubName(input.name);
  if (parent.is_archived) {
    throw new ValidationError(`${parent.rendered} ${parent.name} is retired — restore it before adding a sub-account under it`, { status: 409, field: 'accountId' });
  }
  const held = await db.listOfAccount(input.userId, parent.id);
  const key = subAccountNameKey(name);
  const named = held.find((s) => subAccountNameKey(s.name) === key);
  if (named !== undefined) {
    const words = subAccountWords(parent, named.code, named.name);
    throw new ValidationError(named.is_archived ? `${words} is retired — it keeps its name` : `${words} is already a sub-account of ${parent.name}`, { status: 409, field: 'name' });
  }
  let code: string;
  if (input.code !== undefined) {
    code = parseSubCode(input.code);
    const holder = held.find((s) => s.code === code);
    if (holder !== undefined) {
      throw new ValidationError(`${subAccountWords(parent, holder.code, holder.name)} holds that code${holder.is_archived ? ' (retired)' : ''}`, { status: 409, field: 'code' });
    }
  } else {
    const next = nextSubCode(held.map((s) => s.code));
    if (next === null) throw new ValidationError(SUB_CODES_USED_UP_WORDS(`${parent.rendered} ${parent.name}`), { status: 409, field: 'code' });
    code = next;
  }
  return db.insert({ userId: input.userId, account_id: parent.id, code, name, created_by: input.createdBy });
}

/** A sub-account as a reader holds it: the account it sits under (by whatever key the reader names accounts with), its code, its name. */
export interface SubAccountRef {
  readonly accountId: string;
  readonly code: string;
  readonly name: string;
}

/**
 * THE JOIN OF A STOP TO ITS SUB-ACCOUNT: the one sub-account of that account whose key is the stop's name's — or null, when the
 * account holds none of that name. Two is thrown by name: a name stands once under an account, and one is never chosen between.
 * STOPPAGE-01 (Alex, 2026-12-21): the very one found is handed back, as the reader holds it — whatever more it holds (the time sheet's
 * TYPES hold their WhatsApp group link: src/lib/operations/ledger.ts typeLinkOf) comes with it; the three alone were typed until then.
 */
export function subAccountOf<T extends SubAccountRef>(subAccounts: readonly T[], accountId: string, stopName: string): T | null {
  const key = subAccountNameKey(stopName);
  const found = subAccounts.filter((s) => s.accountId === accountId && subAccountNameKey(s.name) === key);
  if (found.length > 1) {
    throw new Error(`subAccounts: account ${accountId} holds ${found.length} sub-accounts named ${JSON.stringify(stopName)} (${found.map((s) => s.code).join(', ')}) — a name stands once under an account`);
  }
  return found.length === 1 ? found[0] : null;
}
