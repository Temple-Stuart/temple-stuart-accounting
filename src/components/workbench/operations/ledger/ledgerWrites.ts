/**
 * ledgerWrites — the ledger's "+ expense" writes (RETRO-01, Alex, 2026-10-16).
 *
 *   · POST /api/operations/routines              createOneOff   — the one-off stop with its one line (the routines' own create route)
 *   · GET  /api/operations/routines/[id]         readOneOffLine — the line's id, read back (the create answers the routine alone)
 *   · POST /api/operations/vendor-directory      addVendor      — a new vendor in the book (VENDOR-01's route)
 *   · POST /api/operations/plan-vendors          setVendor      — the vendor on the line's occurrence (VENDOR-01's route)
 *   · PATCH /api/operations/routines/steps/[id]  setLineMinutes — the line's minutes (the line's own route)
 *   · PATCH /api/operations/vendor-directory     setVendorTag   — a vendor's Instagram tag (the directory's own PATCH)
 *   · POST /api/chart-of-accounts/sub-accounts   addSubAccount  — a sub-account under an account of the chart (the chart's own route)
 *   · PATCH /api/operations/routines/[id]        patchRoutine   — a routine's own fields (the routine's own route)
 *   · PATCH /api/operations/routines/steps/[id]  patchLine      — a line's own fields (the line's own route)
 *   · DELETE /api/operations/plan-vendors        clearVendor    — the vendor at one address cleared (VENDOR-01's route)
 *   · GET  /api/operations/vendor-directory      readVendors    — the caller's vendors, each with its tag (the directory's own GET)
 *   · DELETE /api/operations/routines/[id]       deleteRoutine  — a routine deleted, every row of it with it (the routine's own route)
 *   · PATCH /api/operations/routines/[id]        removeDay      — ROW-01 (2026-11-29): a day of a repeating plan removed, or it and every day after (its remove)
 *   · POST /api/chart-of-accounts                addExpenseAccount — SHEET-03 (2026-11-29): an expense account added to a book's chart (CATEGORY's "+ add an account" — the Chart of accounts page's POST)
 *   · PATCH /api/operations/routines/[id]        splitDay       — ROW-02 (2026-11-30): a day of a repeating plan split off — this day only, or this day and every day after (its split)
 *   · POST /api/operations/hosted-events         setHostedEvent   — HOST-03 (2026-12-18): a row's hosted event set whole (HOST-02's route)
 *   · DELETE /api/operations/hosted-events       clearHostedEvent — HOST-03 (2026-12-18): the hosted event at one address cleared (HOST-02's route)
 *   · the record: stops/stopWrites.ts setStopRecord — the one writer of a stop's record
 *
 * PASTE-02 (Alex, 2026-11-27): the pasted rows are saved through these (src/lib/operations/pasteSave.ts runs them; ledger/PasteRows.tsx
 * hands them in). Three changes for it, and no other: the one helper takes the method (it was `post(url, body)` — still ONE request
 * in this file); setVendor takes a routine's address too (a plan that holds its own amount is a routine — ledger.ts LedgerAddress);
 * and setLineMinutes is new.
 *
 * COALEVELS-01 (Alex, 2026-11-27) — for the paste, which now carries TIMESHEET-04c: setVendor's body may carry the plan's items (sent as
 * it is handed; absent says nothing of them), and two writers are new, at the file's end — setVendorTag and addSubAccount. The file's
 * one request function is not touched.
 *
 * EDIT-01 (Alex, 2026-11-28) — for the time sheet's cells (ledger/cellSaves.ts runs them): three writers and one read are new, at the
 * file's end — patchRoutine, patchLine, clearVendor and readVendors (the directory's list read by the paste's own rule, pasteRows.ts
 * vendorsOf). The one helper takes DELETE too (no body is sent with it), and setVendor takes an instant of null — the plan's
 * every-occurrence row, whose planned items a cell sets at that grain. Still ONE request in this file. And for a row's ✕: deleteRoutine,
 * after them.
 *
 * Each answer is read the one way the vendor box reads its own
 * (budget/VendorBox.tsx answerOf): ok with the route's body, or the route's
 * own words — message, else error; signed out by name; a request that never
 * reached the route, or an answer that is not JSON, in words too. Nothing is
 * retried; nothing is rolled back; the form says each step by name.
 */
import type { RoutineForm } from '../routines/types';
import { readJson } from '../week/weekReads';
import { ROUTINE_NO_ID_WORDS, VENDOR_NO_ID_WORDS, lineCountWords, type DaySplitChange, type HostCellBody, type LedgerAddress, type PlanLineBody, type PlanRoutineBody, type PlanVendorAddress } from '@/lib/operations/ledger';
import { vendorsOf, vendorsUnreadWords, type PasteVendor } from '@/lib/operations/pasteRows';

export type WriteAnswer<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly words: string };

const SIGNED_OUT_WORDS = 'You are signed out — sign in to add an expense.';

/** A write read the one way: a redirect or a 401 is signed out; a refusal is the route's own message; no JSON is said as such. PASTE-02 (2026-11-27): it takes the method — `post(url, body)` until then. EDIT-01 (2026-11-28): and DELETE — its body undefined, none is sent. */
async function request(method: 'POST' | 'PATCH' | 'DELETE', url: string, body: unknown): Promise<{ readonly ok: true; readonly body: Record<string, unknown> } | { readonly ok: false; readonly words: string; readonly status: number | null; readonly field: string | null }> { // SHEET-02 (2026-11-29) (PART 3): the one request, its refusal's status and field said with its words — `send`, below, until then
  let res: Response;
  try {
    res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), redirect: 'manual' });
  } catch (error) {
    return { ok: false, words: `the request did not reach the server: ${error instanceof Error ? error.message : String(error)}`, status: null, field: null };
  }
  if (res.type === 'opaqueredirect' || res.status === 401) return { ok: false, words: SIGNED_OUT_WORDS, status: res.status, field: null };
  const type = res.headers.get('content-type');
  if (type === null || !type.includes('application/json')) return { ok: false, words: `the route answered ${res.status} with no JSON`, status: res.status, field: null };
  let answer: Record<string, unknown>;
  try {
    answer = await res.json();
  } catch (error) {
    return { ok: false, words: `the route's answer could not be read: ${error instanceof Error ? error.message : String(error)}`, status: res.status, field: null };
  }
  if (res.ok) return { ok: true, body: answer };
  const words = typeof answer.message === 'string' ? answer.message : typeof answer.error === 'string' ? answer.error : `the route answered ${res.status}`;
  return { ok: false, words, status: res.status, field: typeof answer.field === 'string' ? answer.field : null };
}
/** The write every writer but makePlan reads — the request's answer with its refusal in words alone, as it always was. */
async function send(method: 'POST' | 'PATCH' | 'DELETE', url: string, body: unknown): Promise<{ readonly ok: true; readonly body: Record<string, unknown> } | { readonly ok: false; readonly words: string }> {
  const answer = await request(method, url, body);
  return answer.ok ? answer : { ok: false, words: answer.words };
}

/** The one-off stop, created whole with its one line; the new routine's id. */
export async function createOneOff(body: RoutineForm): Promise<WriteAnswer<{ readonly routineId: string }>> {
  const answer = await send('POST', '/api/operations/routines', body);
  if (!answer.ok) return answer;
  const routine = answer.body.routine;
  if (typeof routine !== 'object' || routine === null || typeof (routine as { id?: unknown }).id !== 'string') return { ok: false, words: ROUTINE_NO_ID_WORDS };
  return { ok: true, value: { routineId: (routine as { id: string }).id } };
}

/** The line the create wrote, read back from the routine — exactly one, or said. */
export async function readOneOffLine(routineId: string): Promise<WriteAnswer<{ readonly lineId: string }>> {
  const read = await readJson(`/api/operations/routines/${routineId}`);
  if (!read.ok) return { ok: false, words: read.words };
  const routine = read.value.routine;
  const steps = typeof routine === 'object' && routine !== null ? (routine as { steps?: unknown }).steps : undefined;
  if (!Array.isArray(steps)) return { ok: false, words: lineCountWords(0) };
  if (steps.length !== 1 || typeof steps[0]?.id !== 'string') return { ok: false, words: lineCountWords(steps.length) };
  return { ok: true, value: { lineId: steps[0].id as string } };
}

/** A new vendor in the book, by name — the route answers the row itself ({ id, vendor_name, entity_id }); its refusals (a name the book already has) are its words. */
export async function addVendor(entityId: string, name: string): Promise<WriteAnswer<{ readonly vendorId: string }>> {
  const answer = await send('POST', '/api/operations/vendor-directory', { entityId, name });
  if (!answer.ok) return answer;
  if (typeof answer.body.id !== 'string') return { ok: false, words: VENDOR_NO_ID_WORDS };
  return { ok: true, value: { vendorId: answer.body.id } };
}

/** The vendor on the line's one occurrence — or, PASTE-02 (2026-11-27), on a routine's own (`kind: 'routine_line'` alone until then). COALEVELS-01 (2026-11-27): with the plan's items, when the caller hands any — sent as handed; a body without the key says nothing of them. EDIT-01 (2026-11-28): or on every occurrence — the instant null, as the route reads it (a string until then). */
export async function setVendor(body: { readonly kind: 'routine_line' | 'routine'; readonly id: string; readonly instant: string | null; readonly vendorId: string; readonly items?: string; readonly bookedViaId?: string | null; readonly why?: string | null }): Promise<WriteAnswer<{ readonly outcome: string }>> { // VIA-01 (2026-11-30): and the booked via — a vendor id sets it, null clears it, no key keeps it (the route's reading) · PLANWHY-01 (2026-12-04): and the why — a text sets it, null clears it, no key keeps it
  const answer = await send('POST', '/api/operations/plan-vendors', body);
  if (!answer.ok) return answer;
  return { ok: true, value: { outcome: typeof answer.body.outcome === 'string' ? answer.body.outcome : '' } };
}

/** PASTE-02 (2026-11-27): the line's minutes — a stop's planned length, from which the time sheet reads its END. The route answers the line; nothing of it is read back here. */
export async function setLineMinutes(lineId: string, minutes: number): Promise<WriteAnswer<null>> {
  const answer = await send('PATCH', `/api/operations/routines/steps/${lineId}`, { duration_minutes: minutes });
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** COALEVELS-01 (2026-11-27): a vendor's Instagram tag — the directory's PATCH, by the vendor's id. The route answers the vendor; nothing of it is read back here. */
export async function setVendorTag(vendorId: string, tag: string): Promise<WriteAnswer<null>> {
  const answer = await send('PATCH', '/api/operations/vendor-directory', { id: vendorId, instagramTag: tag });
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** COALEVELS-01 (2026-11-27): a sub-account under an account of the chart — its name and its two-digit code. The route answers the sub-account; nothing of it is read back here. */
export async function addSubAccount(accountId: string, name: string, code: string): Promise<WriteAnswer<null>> {
  const answer = await send('POST', '/api/chart-of-accounts/sub-accounts', { accountId, name, code });
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** EDIT-01 (2026-11-28): a routine's own fields — the routines PATCH, the body as handed (its name, its role, its start time, its Location). The route moves what its clock keys, or refuses by name; nothing of its answer is read back here. */
export async function patchRoutine(routineId: string, body: PlanRoutineBody): Promise<WriteAnswer<null>> {
  const answer = await send('PATCH', `/api/operations/routines/${routineId}`, body);
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** EDIT-01 (2026-11-28): a line's own fields — the line's PATCH, the body as handed (its TYPE, its minutes cleared, its account, its amount). The route answers the line; nothing of it is read back here. */
export async function patchLine(lineId: string, body: PlanLineBody): Promise<WriteAnswer<null>> {
  const answer = await send('PATCH', `/api/operations/routines/steps/${lineId}`, body);
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** EDIT-01 (2026-11-28): the vendor at exactly one address cleared — the plan-vendors DELETE, the address in the query (no instant: every occurrence). Nothing there is the route's refusal, in its words. */
export async function clearVendor(address: PlanVendorAddress): Promise<WriteAnswer<null>> {
  const query = new URLSearchParams(address.instant === null ? { kind: address.kind, id: address.id } : { kind: address.kind, id: address.id, instant: address.instant });
  const answer = await send('DELETE', `/api/operations/plan-vendors?${query.toString()}`, undefined);
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** EDIT-01 (2026-11-28): the caller's vendors as the directory lists them, read by the paste's own rule (pasteRows.ts vendorsOf) — each with the tag it carries. A read that fails is said in its words, never taken as none. */
export async function readVendors(): Promise<WriteAnswer<readonly PasteVendor[]>> {
  const listed = await readJson('/api/operations/vendor-directory');
  if (!listed.ok) return { ok: false, words: vendorsUnreadWords(listed.words) };
  const read = vendorsOf(listed.value);
  return read.ok ? { ok: true, value: read.vendors } : { ok: false, words: vendorsUnreadWords(read.words) };
}

/** EDIT-01 (2026-11-28): a routine deleted — the routines DELETE that stands; its lines, stop records, vendor plans and completions go with it, by their foreign keys. A posting linked in Books refuses it by name, and nothing is deleted: the route's words. */
export async function deleteRoutine(routineId: string): Promise<WriteAnswer<null>> {
  const answer = await send('DELETE', `/api/operations/routines/${routineId}`, undefined);
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** ROW-01 (2026-11-29): a day of a repeating plan removed — or that day and every day after, the plan ending the day before — the routines PATCH's remove, the body { remove: { day, after } } alone. What those days hold goes with them; a posting linked in Books refuses it by name, and nothing is removed: the route's words. */
export async function removeDay(routineId: string, day: string, after: boolean): Promise<WriteAnswer<null>> {
  const answer = await send('PATCH', `/api/operations/routines/${routineId}`, { remove: { day, after } });
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** SHEET-02 (2026-11-29) (PART 3) (Alex, 2026-11-29): a one-off made a plan — the routines PATCH with FREQUENCY's body (cadence_mode custom and its rule, the row's START and END TIME, no end, its TYPE). A name another plan holds — the route's 409 on `name` — is said apart (nameTaken), for the sheet to say by the row's TYPE; every other refusal is the route's own words. */
export async function makePlan(routineId: string, body: PlanRoutineBody): Promise<{ readonly ok: true } | { readonly ok: false; readonly words: string; readonly nameTaken: boolean }> {
  const answer = await request('PATCH', `/api/operations/routines/${routineId}`, body);
  if (!answer.ok) return { ok: false, words: answer.words, nameTaken: answer.status === 409 && answer.field === 'name' };
  return { ok: true };
}

/** SHEET-03 (2026-11-29) (PART 4): the words for an added account the route answers without its code. */
const ACCOUNT_NO_CODE_WORDS = 'the account came back without its code';

/** SHEET-03 (2026-11-29) (PART 4) (Alex, 2026-11-29): an expense account added to a book's chart — CATEGORY's "+ add an account" (routines/CoaSelect.tsx, handed this by ColumnBox). The chart's own POST, as the Chart of accounts page sends it; no route of its own — ADD-01 (Alex, 2026-11-30): { entityId, section, name }, the number and the family coming from the section ({ entityId, code, name, family: 'expense' } until then). The route answers the account — its code is read back, for CATEGORY to pick. A refusal (its gates, a section or a name it will not take, a section with no number left) is the route's own words, nothing added. */
export async function addExpenseAccount(entityId: string, section: string, name: string): Promise<WriteAnswer<{ readonly code: string }>> {
  const answer = await send('POST', '/api/chart-of-accounts', { entityId, section, name });
  if (!answer.ok) return answer;
  const account = answer.body.account;
  if (typeof account !== 'object' || account === null || typeof (account as { code?: unknown }).code !== 'string') return { ok: false, words: ACCOUNT_NO_CODE_WORDS };
  return { ok: true, value: { code: (account as { code: string }).code } };
}

/** ROW-02 (2026-11-30) (PART 2) (Alex, 2026-11-29): a day of a repeating plan split off — this day only, or this day and every day after — the routines PATCH's split, the body { split: { day, reach, change } } alone. The route makes the new routine and carries the day's rows to it, or refuses by name: the route's words; nothing of its answer is read back here. */
export async function splitDay(routineId: string, split: { readonly day: string; readonly reach: 'day' | 'after'; readonly change: DaySplitChange | null }): Promise<WriteAnswer<null>> {
  const answer = await send('PATCH', `/api/operations/routines/${routineId}`, { split });
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** HOST-03 (Alex, 2026-12-18): a row's hosted event set whole — HOST-02's route's POST, the body as the sheet's rule built it (ledger.ts hostCellWrite: the row's own address, the mode, and each of spots, rsvp_by and invite that is said). The route reads it again by the one rule, or refuses by name: the route's words; nothing of its answer is read back here. */
export async function setHostedEvent(body: HostCellBody): Promise<WriteAnswer<null>> {
  const answer = await send('POST', '/api/operations/hosted-events', body);
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}

/** HOST-03 (Alex, 2026-12-18): the hosted event at exactly one address cleared — HOST-02's route's DELETE, the address in the query, all three: kind, id and instant (an event is one occurrence's — no clear reaches every occurrence). Nothing there is the route's refusal, in its words. */
export async function clearHostedEvent(address: LedgerAddress): Promise<WriteAnswer<null>> {
  const query = new URLSearchParams({ kind: address.kind, id: address.id, instant: address.instant });
  const answer = await send('DELETE', `/api/operations/hosted-events?${query.toString()}`, undefined);
  if (!answer.ok) return answer;
  return { ok: true, value: null };
}
