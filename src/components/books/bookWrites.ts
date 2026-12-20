/**
 * bookWrites — the Chart of accounts page's write of a book's own name (BOOKNAME-01, 2026-12-20).
 *
 *   · PATCH /api/entities { id, name }   renameBook — the name of one of the caller's books
 *
 * Its answer is read the one way the house reads a write's answer (stops/journalWrites.ts answerOf and
 * ledger/ledgerWrites.ts request read theirs so, each with its own signed-out words): ok, or words — a
 * redirect or a 401 is signed out, by name; a request that never reached the route, or an answer that is
 * not JSON, says so; a refusal is the route's own words — its message, else its error, else its status.
 * Nothing is filled in, nothing is retried. This is the one screen file that sends PATCH to /api/entities.
 */

export type RenameAnswer = { readonly ok: true } | { readonly ok: false; readonly words: string };

export const RENAME_SIGNED_OUT_WORDS = 'You are signed out — sign in to rename a book.';

/** A refusal's words: the route's message, else its error, else its status — read off an answer that may be no object at all. */
function refusalWordsOf(answer: unknown, status: number): string {
  if (typeof answer === 'object' && answer !== null) {
    const { message, error } = answer as { readonly message?: unknown; readonly error?: unknown };
    if (typeof message === 'string') return message;
    if (typeof error === 'string') return error;
  }
  return `the route answered ${status}`;
}

/** The book's new name, sent as typed — the route reads it by the one name rule (src/lib/entities/setup.ts entityNameOf). */
export async function renameBook(id: string, name: string): Promise<RenameAnswer> {
  let res: Response;
  try {
    res = await fetch('/api/entities', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, name }), redirect: 'manual' });
  } catch (error) {
    return { ok: false, words: `the request did not reach the server: ${error instanceof Error ? error.message : String(error)}` };
  }
  if (res.type === 'opaqueredirect' || res.status === 401) return { ok: false, words: RENAME_SIGNED_OUT_WORDS };
  const type = res.headers.get('content-type');
  if (type === null || !type.includes('application/json')) return { ok: false, words: `the route answered ${res.status} with no JSON` };
  let answer: unknown;
  try {
    answer = await res.json();
  } catch (error) {
    return { ok: false, words: `the answer could not be read: ${error instanceof Error ? error.message : String(error)}` };
  }
  if (res.ok) return { ok: true };
  return { ok: false, words: refusalWordsOf(answer, res.status) };
}
