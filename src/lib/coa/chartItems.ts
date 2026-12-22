import { ValidationError } from '@/lib/errors/ValidationError';
import { deriveAccountString } from '@/lib/accountString';
import { readsAs } from '@/lib/operations/planMoney';
import { plansNaming } from '@/lib/coa/movePlans';
import { SUB_CODES_USED_UP_WORDS, nextSubCode, parseSubName, subAccountNameKey, subAccountWords } from '@/lib/coa/subAccounts';

/**
 * ONELIST-01 (Alex, 2026-12-22) — THE CHART'S FOURTH LEVEL, AND THE ONE RULE THAT RETIRES AND RESTORES ITS TWO LOWER LEVELS.
 *
 * The chart reads entity · category · subcategory · item: the book's letter, the account's code, the sub-account's code and the
 * item's — the shape L-AAAA-SS-II (src/lib/accountString.ts deriveAccountString, objectCode its fourth segment). An ITEM / SERVICE is a
 * two-digit code and a name under ONE sub-account (prisma/schema.prisma chart_of_items). Over a small port (ChartItemDb), as
 * subAccounts.ts is over SubAccountDb: the policy runs hermetically in node:test and the route binds it to Prisma
 * (prismaChartItemDb.ts). Every refusal is a ValidationError the route answers verbatim at its status (failClosed); a thing that
 * cannot be is thrown by name, never read as something else.
 *
 *   add — the name by the one name rule (subAccounts.ts parseSubName); nothing is added under a retired subcategory, nor under a
 *         subcategory whose account is retired (the refusal names the one that is); the name stands ONCE under its subcategory by
 *         its key (subAccountNameKey), a retired one keeping its name; the code is the next by the one code rule (nextSubCode) over
 *         every code the subcategory's items hold, retired ones too. No code is ever typed.
 *   retire / restore — ONE rule for a subcategory and an item (setLevelArchived): a retire waits for the plans — refused while any
 *         plan or one-off on the time sheet uses it (plansUsing); a restore waits for what it sits under — refused while that is
 *         retired; a retire of what is retired, or a restore of what is active, writes nothing and answers it as it stands.
 *   None is deleted, renamed or re-coded here.
 */

export interface ChartItemRow {
  id: string;
  userId: string;
  sub_account_id: string;
  code: string;
  name: string;
  is_archived: boolean;
}

export interface NewChartItem {
  userId: string;
  sub_account_id: string;
  code: string;
  name: string;
  created_by: string | null;
}

export interface ChartItemDb {
  /** Every item of ONE subcategory of this user — retired ones too. */
  listOfSubAccount(userId: string, subAccountId: string): Promise<ChartItemRow[]>;
  insert(row: NewChartItem): Promise<ChartItemRow>;
}

/** The account a subcategory sits under, as the two rules need it. */
export interface LevelAccount {
  readonly code: string;
  readonly name: string;
  readonly is_archived: boolean;
}

/** A subcategory as the two rules need it: its own row, its account, and its book's entity type (the letter). */
export interface ItemParent {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly is_archived: boolean;
  readonly account: LevelAccount;
  readonly entityType: string;
}

// ── THE WORDS ─────────────────────────────────────────────────────────────────

/** The Chart of accounts page's "+ add an item" under an active subcategory of an active account — a NAME; the code is given (nextSubCode). */
export const ADD_ITEM_WORDS = '+ add an item';

/** An item's code, the four parts: the book's letter, the account's code, the subcategory's, its own — the shape L-AAAA-SS-II. */
export interface ItemCodeParts {
  readonly entityType: string | null;
  readonly accountCode: string;
  readonly subCode: string;
  readonly itemCode: string;
}
export const itemCodeOf = (parts: ItemCodeParts): string =>
  deriveAccountString({ entityType: parts.entityType, code: parts.accountCode, subType: parts.subCode, objectCode: parts.itemCode });

/** An item in words: its four-part code and its name. */
export const itemWords = (parts: ItemCodeParts, name: string): string => `${itemCodeOf(parts)} ${name}`;

/** "+ add an item"'s answer, said on its subcategory: the name, the subcategory's code and name, the code the item took. */
export const itemAddedWords = (name: string, subRendered: string, subName: string, code: string): string => `${name} added under ${subRendered} ${subName} as ${code}`;

/** An account in words: its code as the chart renders it, and its name. */
export const accountLevelWords = (entityType: string | null, account: Pick<LevelAccount, 'code' | 'name'>): string =>
  `${deriveAccountString({ entityType, code: account.code })} ${account.name}`;

/** A subcategory in words: its code as the chart renders it (the book's letter, its account's code, its own) and its name. */
export const subLevelWords = (parent: Pick<ItemParent, 'code' | 'name' | 'account' | 'entityType'>): string =>
  subAccountWords({ rendered: deriveAccountString({ entityType: parent.entityType, code: parent.account.code }) }, parent.code, parent.name);

/** An item of this subcategory in words. */
export const itemOfWords = (parent: Pick<ItemParent, 'code' | 'account' | 'entityType'>, item: { readonly code: string; readonly name: string }): string =>
  itemWords({ entityType: parent.entityType, accountCode: parent.account.code, subCode: parent.code, itemCode: item.code }, item.name);

/** A body's `archived` that is not true or false — the route's 400. */
export const ARCHIVED_IS_BOOLEAN_WORDS = 'archived is true or false';
/** The sub-accounts PATCH: a body holding both `archived` and `whatsappGroupLink` — the route's 400. */
export const ARCHIVE_OR_LINK_WORDS = 'send archived or whatsappGroupLink, one at a time';
/** A retire refused while plans and one-offs on the time sheet use it — the route's 409. */
export const RETIRE_USED_WORDS = (n: number, words: string): string => `${n} plans and one-offs on the time sheet use ${words} — change them there first`;
/** A restore refused while what it sits under is retired — the route's 409. */
export const RESTORE_UNDER_RETIRED_WORDS = (above: string): string => `${above} is retired — restore it first`;
/** The audit row's description of a retire or a restore: what was done, then the code and the name. */
export const levelAuditWords = (archived: boolean, words: string): string => `${archived ? 'retired' : 'restored'} ${words}`;

// ── ADD ───────────────────────────────────────────────────────────────────────

export interface AddItemInput {
  userId: string;
  parent: ItemParent;
  name: unknown;
  createdBy: string | null;
}

export async function addItem(db: ChartItemDb, input: AddItemInput): Promise<ChartItemRow> {
  const { parent } = input;
  const name = parseSubName(input.name);
  if (parent.is_archived) {
    throw new ValidationError(`${subLevelWords(parent)} is retired — restore it before adding an item under it`, { status: 409, field: 'subAccountId' });
  }
  if (parent.account.is_archived) {
    throw new ValidationError(`${accountLevelWords(parent.entityType, parent.account)} is retired — restore it before adding an item under it`, { status: 409, field: 'subAccountId' });
  }
  const held = await db.listOfSubAccount(input.userId, parent.id);
  const key = subAccountNameKey(name);
  const named = held.find((item) => subAccountNameKey(item.name) === key);
  if (named !== undefined) {
    const words = itemOfWords(parent, named);
    throw new ValidationError(named.is_archived ? `${words} is retired — it keeps its name` : `${words} is already an item of ${parent.name}`, { status: 409, field: 'name' });
  }
  const code = nextSubCode(held.map((item) => item.code));
  if (code === null) throw new ValidationError(SUB_CODES_USED_UP_WORDS(subLevelWords(parent)), { status: 409 });
  return db.insert({ userId: input.userId, sub_account_id: parent.id, code, name, created_by: input.createdBy });
}

// ── WHICH PLANS USE ONE ───────────────────────────────────────────────────────

/** A plan of the caller's in the account's book: its id, its name, its own code as saved. */
export interface UsePlan {
  readonly id: string;
  readonly name: string;
  readonly coa_code: string | null;
}
/** A line of one of those plans: its words (the Subcategory a row of it shows), its items, its own code as saved, and whether it is active. */
export interface UseLine {
  readonly id: string;
  readonly routine_id: string;
  readonly activity: string;
  readonly items: string | null;
  readonly coa_code: string | null;
  readonly is_active: boolean;
}
/** A vendor row of one of those plans (routine_id) or of one of their lines (step_id), and its items. */
export interface UseVendor {
  readonly routine_id: string | null;
  readonly step_id: string | null;
  readonly items: string | null;
}
/** One book's plans as the rule reads them, and the book's entity type — the reader of a saved code (planMoney.ts readsAs) needs it. */
export interface BookPlans {
  readonly entityType: string;
  readonly routines: readonly UsePlan[];
  readonly lines: readonly UseLine[];
  readonly vendors: readonly UseVendor[];
}
/** What is asked about: a subcategory — its account's code as saved and its own name — or, with itemName, an item under it. */
export interface UseTarget {
  readonly accountCode: string;
  readonly subName: string;
  readonly itemName: string | null;
}

/** A saved code: trimmed, a blank one none — as a line's code is read (src/lib/operations/routineLines.ts routinePlanned). */
const savedCodeOf = (saved: string | null): string | null => (saved !== null && saved.trim() !== '' ? saved.trim() : null);

/**
 * HOW MANY PLANS AND ONE-OFFS USE A SUBCATEGORY OR AN ITEM — pure, each plan counted once (movePlans.ts plansNaming).
 *   · A row's Subcategory uses the subcategory when its code reads by readsAs, in the book's entity type, as the account's code does
 *     — '5100' and 'B-5100' alike in a business book — and its words are the subcategory's name by the one key (subAccountNameKey).
 *     An account code its own book cannot read is thrown by name, as the report's reader throws it (reportInputs.ts toReportAccount)
 *     — the plans that use it cannot be counted, so nothing is retired.
 *   · An ACTIVE line: its code its own, else its plan's; its words its activity. A removed line uses nothing.
 *   · A plan with no active line: its own code, its name.
 *   · An item: an active line whose Subcategory uses the subcategory and whose items are the item's name by the key; a vendor row
 *     whose items are, on a line — that line's Subcategory, the line active — or on the plan — the plan's code and its name.
 * A line or a vendor row of a plan not handed in, a vendor row of a line not handed in, or one of no plan at all, is the reader's
 * error, thrown by name.
 */
export function plansUsing(book: BookPlans, target: UseTarget): number {
  const want = readsAs(target.accountCode, book.entityType);
  if (want === null) throw new Error(`chartItems: the account code ${JSON.stringify(target.accountCode)} cannot be read in its own book (${book.entityType}) — the plans that use it cannot be counted`);
  const subKey = subAccountNameKey(target.subName);
  const itemKey = target.itemName === null ? null : subAccountNameKey(target.itemName);
  const plans = new Map(book.routines.map((plan) => [plan.id, plan]));
  const planOf = (id: string, what: string): UsePlan => {
    const plan = plans.get(id);
    if (plan === undefined) throw new Error(`chartItems: ${what} is of plan ${id}, which was not read — a plan's lines and vendor rows are read with it`);
    return plan;
  };
  const active = book.lines.filter((line) => line.is_active);
  const lineOf = new Map(book.lines.map((line) => [line.id, line]));
  const lined = new Set(active.map((line) => line.routine_id));
  const reads = (saved: string | null): boolean => {
    const code = savedCodeOf(saved);
    return code !== null && readsAs(code, book.entityType) === want;
  };
  const subUsed = (saved: string | null, words: string): boolean => reads(saved) && subAccountNameKey(words) === subKey;
  const lineUses = (line: UseLine): boolean => {
    const plan = planOf(line.routine_id, `line ${line.id}`);
    const own = savedCodeOf(line.coa_code);
    return subUsed(own !== null ? own : plan.coa_code, line.activity);
  };
  const planUses = (plan: UsePlan): boolean => subUsed(plan.coa_code, plan.name);
  const isItem = (items: string | null): boolean => itemKey !== null && items !== null && subAccountNameKey(items) === itemKey;

  const usingPlans: { readonly id: string }[] = [];
  const usingLines: { readonly routine_id: string }[] = [];
  for (const line of book.lines) planOf(line.routine_id, `line ${line.id}`);
  if (itemKey === null) {
    for (const line of active) if (lineUses(line)) usingLines.push(line);
    for (const plan of book.routines) if (!lined.has(plan.id) && planUses(plan)) usingPlans.push(plan);
  } else {
    for (const line of active) if (isItem(line.items) && lineUses(line)) usingLines.push(line);
    for (const vendor of book.vendors) {
      if (vendor.step_id !== null) {
        const line = lineOf.get(vendor.step_id);
        if (line === undefined) throw new Error(`chartItems: a vendor row is of line ${vendor.step_id}, which was not read — a line's vendor rows are read with it`);
        if (isItem(vendor.items) && line.is_active && lineUses(line)) usingLines.push(line);
      } else if (vendor.routine_id !== null) {
        const plan = planOf(vendor.routine_id, 'a vendor row');
        if (isItem(vendor.items) && planUses(plan)) usingPlans.push(plan);
      } else {
        throw new Error('chartItems: a vendor row of no plan and no line was read — a plan\'s vendor rows are of the plan or of its lines');
      }
    }
  }
  return plansNaming(usingPlans, usingLines);
}

// ── WHICH PLANS AN ACCOUNT HOLDS ──────────────────────────────────────────────

/** ONELIST-02 (Alex, 2026-12-22): a plan with its first and last day as saved (operations_routines.start_date, end_date — calendar days, or none). */
export interface DatedPlan extends UsePlan {
  readonly start_date: Date | null;
  readonly end_date: Date | null;
}
/** One book's plans with their days — what readBookPlans reads (prismaChartItemDb.ts). */
export interface DatedBookPlans extends BookPlans {
  readonly routines: readonly DatedPlan[];
}

/**
 * ONELIST-02 (Alex, 2026-12-22): THE PLANS AN ACCOUNT HOLDS — pure, each plan once and counted by plansNaming (movePlans.ts), as
 * plansUsing counts a subcategory's. An ACTIVE line names the account when its code — its own, else its plan's — reads by readsAs,
 * in the book's entity type, as the account's code does ('5100' and 'B-5100' alike in a business book); a plan with no active line
 * names it by its own code. A removed line names nothing. The plans come back in the order read, with their days. An account code
 * its own book cannot read, or a line of a plan not handed in, is thrown by name.
 */
export function plansOfAccount(book: DatedBookPlans, accountCode: string): { readonly plans: readonly DatedPlan[]; readonly count: number } {
  const want = readsAs(accountCode, book.entityType);
  if (want === null) throw new Error(`chartItems: the account code ${JSON.stringify(accountCode)} cannot be read in its own book (${book.entityType}) — the plans that name it cannot be counted`);
  const plans = new Map(book.routines.map((plan) => [plan.id, plan]));
  const reads = (saved: string | null): boolean => {
    const code = savedCodeOf(saved);
    return code !== null && readsAs(code, book.entityType) === want;
  };
  const active = book.lines.filter((line) => line.is_active);
  const lined = new Set(active.map((line) => line.routine_id));
  const namingLines = active.filter((line) => {
    const plan = plans.get(line.routine_id);
    if (plan === undefined) throw new Error(`chartItems: line ${line.id} is of plan ${line.routine_id}, which was not read — a plan's lines are read with it`);
    const own = savedCodeOf(line.coa_code);
    return reads(own !== null ? own : plan.coa_code);
  });
  const namingPlans = book.routines.filter((plan) => !lined.has(plan.id) && reads(plan.coa_code));
  const named = new Set([...namingPlans.map((plan) => plan.id), ...namingLines.map((line) => line.routine_id)]);
  return { plans: book.routines.filter((plan) => named.has(plan.id)), count: plansNaming(namingPlans, namingLines) };
}

// ── RETIRE AND RESTORE ────────────────────────────────────────────────────────

/** The words of the nearest retired level above — its subcategory, then its account — or null when every one above is active. */
export const retiredAboveOf = (above: readonly { readonly is_archived: boolean; readonly words: string }[]): string | null => {
  const retired = above.find((level) => level.is_archived);
  return retired === undefined ? null : retired.words;
};

export interface LevelPort<T> {
  /** How many plans and one-offs on the time sheet use it (plansUsing over the book's plans) — read only for a retire of an active one. */
  plansUsing(): Promise<number>;
  /** The one write: is_archived alone, by its id and the caller. */
  write(archived: boolean): Promise<T>;
}

/**
 * ONE RULE FOR BOTH LEVELS — a subcategory's retire or restore, and an item's. `row` as the caller read it; `archived` as sent; its own
 * words (its code and its name) and the words of the nearest retired level above it (retiredAboveOf), or null.
 *   · the same again — a retire of what is retired, a restore of what is active: nothing written, the row answered as it stands;
 *   · a retire: refused while any plan or one-off uses it (RETIRE_USED_WORDS, 409) — the plans read only then;
 *   · a restore: refused while what it sits under is retired (RESTORE_UNDER_RETIRED_WORDS, 409).
 */
export async function setLevelArchived<T extends { readonly is_archived: boolean }>(
  row: T,
  archived: boolean,
  words: { readonly own: string; readonly retiredAbove: string | null },
  port: LevelPort<T>,
): Promise<{ readonly row: T; readonly written: boolean }> {
  if (row.is_archived === archived) return { row, written: false };
  if (archived) {
    const n = await port.plansUsing();
    if (n > 0) throw new ValidationError(RETIRE_USED_WORDS(n, words.own), { status: 409 });
  } else if (words.retiredAbove !== null) {
    throw new ValidationError(RESTORE_UNDER_RETIRED_WORDS(words.retiredAbove), { status: 409 });
  }
  return { row: await port.write(archived), written: true };
}
