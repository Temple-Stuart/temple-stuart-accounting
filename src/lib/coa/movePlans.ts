/**
 * TIDY-01 (Alex, 2026-11-29 — "we need to make COA bigger, then at some point remove some of the obsolete fields") — AN ACCOUNT'S PLANS MOVE TO
 * ANOTHER ACCOUNT, THEN IT RETIRES.
 *
 * The chart-of-accounts [id] PATCH takes { movePlansTo: code } alone, or { archived } alone as it always has (readMoveBody). The move's target is
 * decided here, pure: an ACTIVE account of the source's own book, of its own family, and not the source itself — anything else is refused in these
 * words before any write (movePlansTarget). The route then reads, in ONE transaction, every routine and every line of the caller in that book whose
 * coa_code is the source's code (plansWhere — the same filter the retire's count reads); checks each by the money rule, its own amount with the
 * target account against the account's book (planMoney — Alex, 2026-11-30: the move is a writer of a plan's money, intake01's W9), any refusal
 * refusing the whole move by name, nothing written (moveRefusedWords); and writes each one's coa_code to the rule's answer, nothing else; it audits
 * every row's code before → after. Postings in Books are not moved here — reclassify moves a balance (reclassify.ts).
 *
 * A retire ({ archived: true }) is refused while any routine or line of the caller in that book names the code (RETIRE_PLANS_WORDS); restore is
 * unchanged. "Plans and one-offs" count routines: a routine whose own code, or any of its lines' codes, names the account counts once (plansNaming).
 * Every routine and line is read — an inactive routine and an archived line included — so the move leaves none behind for the retire to find.
 */

/** Any PATCH body but { archived } alone or { movePlansTo } alone (Alex's words). */
export const MOVE_BODY_WORDS = 'send archived, or movePlansTo — one, alone';
/** { archived } alone, but not a boolean — the route's words as they always were. */
export const ARCHIVED_WORDS = 'archived must be true or false';
/** The target is no active account of the source's book. */
export const noActiveAccountWords = (code: string): string => `no active account ${code} in this book`;
/** The target is of another family than the source — its family, then the source's own. */
export const otherFamilyWords = (code: string, family: string, own: string): string => `${code} is ${family} — a plan moves to an account of its own family, ${own}`;
/** The target is the source itself. */
export const SAME_ACCOUNT_WORDS = 'a plan moves to another account';
/** Nothing to move — an answer, not a refusal; nothing is written. */
export const noPlansWords = (code: string): string => `no plan or one-off uses ${code}`;
/** A retire while plans and one-offs still name the code — the route's 409. */
export const RETIRE_PLANS_WORDS = (n: number, code: string, name: string): string => `${n} plans and one-offs on the time sheet use ${code} ${name} — move them to another account first`;
/** TIDY-01 (Alex, 2026-11-30): the move refused by the money rule — each refused row's name (a routine's name, a line's activity) and the rule's words (planMoney). */
export const moveRefusedWords = (rows: readonly { readonly name: string; readonly words: string }[]): string => rows.map((r) => `"${r.name}": ${r.words}`).join(' · ');
/** The move's answer, said on the account's row. */
export const movedPlansWords = (n: number, from: Pick<MoveAccount, 'code' | 'name'>, to: Pick<MoveAccount, 'code' | 'name'>): string => `${n} plans and one-offs moved from ${from.code} ${from.name} to ${to.code} ${to.name}`;

/** The PATCH's body, read: a retire or a restore, or a move to the account of a code. */
export type MoveBody = { readonly kind: 'archived'; readonly archived: boolean } | { readonly kind: 'move'; readonly code: string };

/**
 * The PATCH's body — exactly one key: `archived`, a boolean (refused in ARCHIVED_WORDS, field archived, as it always was), or `movePlansTo`, a code
 * (a string, trimmed, not blank). Anything else — no key, two keys, another key, a code that is no text — is refused in MOVE_BODY_WORDS.
 */
export function readMoveBody(raw: unknown): { readonly ok: true; readonly body: MoveBody } | { readonly ok: false; readonly words: string; readonly field: string | null } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, words: MOVE_BODY_WORDS, field: null };
  const keys = Object.keys(raw);
  if (keys.length !== 1) return { ok: false, words: MOVE_BODY_WORDS, field: null };
  const value = (raw as Record<string, unknown>)[keys[0]];
  if (keys[0] === 'archived') return typeof value === 'boolean' ? { ok: true, body: { kind: 'archived', archived: value } } : { ok: false, words: ARCHIVED_WORDS, field: 'archived' };
  if (keys[0] === 'movePlansTo' && typeof value === 'string' && value.trim() !== '') return { ok: true, body: { kind: 'move', code: value.trim() } };
  return { ok: false, words: MOVE_BODY_WORDS, field: null };
}

/** An account as the move reads it. */
export interface MoveAccount {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly account_type: string;
}

/**
 * The move's target, or the refusal, in order: the source's own code (SAME_ACCOUNT_WORDS); a code no account of `active` holds — the source book's
 * ACTIVE accounts, as the route reads them (noActiveAccountWords); an account of another family (otherFamilyWords). Pure.
 */
export function movePlansTarget(source: MoveAccount, code: string, active: readonly MoveAccount[]): { readonly ok: true; readonly target: MoveAccount } | { readonly ok: false; readonly words: string } {
  if (code === source.code) return { ok: false, words: SAME_ACCOUNT_WORDS };
  const target = active.find((a) => a.code === code);
  if (target === undefined) return { ok: false, words: noActiveAccountWords(code) };
  if (target.account_type !== source.account_type) return { ok: false, words: otherFamilyWords(code, target.account_type, source.account_type) };
  return { ok: true, target };
}

/** The rows that name an account: the caller's, in the account's book, on its code — both tables carry all three columns; the move's reads and the retire's count use this one filter. */
export const plansWhere = (userId: string, account: { readonly entity_id: string; readonly code: string }): { readonly user_id: string; readonly entity_id: string; readonly coa_code: string } =>
  ({ user_id: userId, entity_id: account.entity_id, coa_code: account.code });

/** How many plans and one-offs name the account — each routine once, by its own code or any of its lines'. */
export const plansNaming = (routines: readonly { readonly id: string }[], lines: readonly { readonly routine_id: string }[]): number =>
  new Set([...routines.map((r) => r.id), ...lines.map((l) => l.routine_id)]).size;
