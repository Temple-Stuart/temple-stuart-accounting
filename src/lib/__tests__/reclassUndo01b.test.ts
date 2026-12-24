/**
 * RECLASS-UNDO-01b (Alex, 2026-12-22): A REVERSED ENTRY READS "Reversed" ON BOOKS → JOURNAL ENTRIES. The panel read whether an entry
 * was reversed off `reversed_by_transaction_id`, a name /api/journal-transactions never sent — so no entry ever read Reversed there,
 * and none was struck through. Its status reads the wire's own column now, reversed_by_entry_id, as the General Ledger's does.
 *   S1 THE WORD · S2 THE WIRE · S3 THE LINE
 * The status RUNS on made-up rows. The journal route RUNS on a stand-in prisma (its code transpiled, every import handed in) and
 * the rows it sends — through JSON, as the wire carries them — are handed to the status as sent. This step's own lines are read
 * through the one reader (src/lib/sourceText.ts), and it pins those alone (PINS-01). No database, no browser, no network. Every
 * user, book, entry, account, code, name, amount, day and id here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { code, functionBody } from '../sourceText';
import { getDerivedStatus } from '@/components/dashboard/JournalEntryEngine';

const ENGINE = 'src/components/dashboard/JournalEntryEngine.tsx';
const JOURNAL_ROUTE = 'src/app/api/journal-transactions/route.ts';

type Row = Record<string, unknown>;
/** What the status reads of an entry — its own parameter, not retyped. */
type StatusFacts = Parameters<typeof getDerivedStatus>[0];

const count = (text: string, piece: string): number => text.split(piece).length - 1;
/** A made-up day at noon UTC — the same day in every zone a test may run in. */
const day = (iso: string): Date => new Date(`${iso}T12:00:00.000Z`);

// ── S1 THE WORD ──────────────────────────────────────────────────────────────

test('S1 THE WORD — an entry a reversal answers reads Reversed; a reversal reads Reversal, and first; every other entry reads Active — by is_reversal and reversed_by_entry_id, and nothing else', () => {
  assert.equal(getDerivedStatus({ is_reversal: false, reversed_by_entry_id: 'je-made-up-reversal' }), 'Reversed');
  assert.equal(getDerivedStatus({ is_reversal: false, reversed_by_entry_id: null }), 'Active');
  assert.equal(getDerivedStatus({ is_reversal: true, reversed_by_entry_id: null }), 'Reversal');
  assert.equal(getDerivedStatus({ is_reversal: true, reversed_by_entry_id: 'je-made-up-later' }), 'Reversal', 'a reversal first');

  // The name the panel used to read is read no more: a row that carries only it is Active.
  const oldNameOnly = { is_reversal: false, reversed_by_entry_id: null, reversed_by_transaction_id: 'je-made-up-old-name' };
  assert.equal(getDerivedStatus(oldNameOnly), 'Active', 'reversed_by_transaction_id decides nothing');
  // And the word follows the column the statements hold an entry out by — not the status text beside it.
  const textOnly = { is_reversal: false, reversed_by_entry_id: null, status: 'reversed' };
  assert.equal(getDerivedStatus(textOnly), 'Active', 'no reversal answers it — it still counts');
  const answered = { is_reversal: false, reversed_by_entry_id: 'je-made-up-reversal', status: 'posted' };
  assert.equal(getDerivedStatus(answered), 'Reversed', 'a reversal answers it — it no longer counts');
});

// ── S2 THE WIRE ──────────────────────────────────────────────────────────────

const CALLER = { id: 'user-made-up-tansy', email: 'tansy@made-up.example' };
const OTHER = { id: 'user-made-up-sorrel', email: 'sorrel@made-up.example' };
const LIVE = 'je-made-up-live';
const MOVE = 'je-made-up-move';
const REVERSAL = 'je-made-up-reversal';
const THEIRS = 'je-made-up-theirs';

/** A made-up entry as the database hands the journal route one: its own row, its two lines with their accounts, no document. */
const stored = (id: string, userId: string, on: string, over: Row): Row => ({
  id, userId, entity_id: 'book-made-up-tarn', date: day(on), description: `made-up entry ${id}`, source_type: 'manual', source_id: null, status: 'posted',
  is_reversal: false, reverses_entry_id: null, reversed_by_entry_id: null, metadata: null, created_at: day(on),
  document_reservation_id: null, document_money_event_id: null, document_reservation: null, document_money_event: null,
  ledger_entries: [
    { id: `${id}-debit`, account_id: 'acct-made-up-glaze', amount: BigInt(21_300), entry_type: 'D', account: { code: '6431', name: 'Glaze stock (made up)', account_type: 'expense' } },
    { id: `${id}-credit`, account_id: 'acct-made-up-kiln', amount: BigInt(21_300), entry_type: 'C', account: { code: '6417', name: 'Kiln fuel (made up)', account_type: 'expense' } },
  ],
  ...over,
});
/** The made-up journal: an entry that counts, a move a reversal answers, that reversal — and another user's entry. */
const STORED: Row[] = [
  stored(LIVE, CALLER.id, '2031-02-14', {}),
  stored(MOVE, CALLER.id, '2031-03-09', { source_type: 'reclass', status: 'reversed', reversed_by_entry_id: REVERSAL }),
  stored(REVERSAL, CALLER.id, '2031-05-17', { source_type: 'reversal', is_reversal: true, reverses_entry_id: MOVE }),
  stored(THEIRS, OTHER.id, '2031-03-11', { status: 'reversed', reversed_by_entry_id: 'je-made-up-their-reversal' }),
];

/** The journal route RUN: its own code, transpiled, with every import handed in — the caller's cookie, the Books tab, a stand-in prisma. */
async function journalAsSent(): Promise<{ status: number; body: Row }> {
  const prisma = {
    users: {
      findFirst: async ({ where }: { where: { email: string } }): Promise<Row | null> => // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
        [CALLER, OTHER].find((u) => u.email === where.email) ?? null,
    },
    journal_entries: {
      findMany: async ({ where }: { where: Row }): Promise<Row[]> => {
        assert.equal(typeof where.userId, 'string', 'the journal is asked for by its user');
        return STORED.filter((entry) => entry.userId === where.userId);
      },
    },
  };
  const hand = (name: string): unknown => {
    if (name === 'next/server') return { NextResponse: { json: (body: Row, init?: { status?: number }) => ({ status: init?.status ?? 200, body }) } };
    if (name === '@/lib/prisma') return { prisma };
    if (name === '@/lib/cookie-auth') return { getVerifiedEmail: async (): Promise<string> => CALLER.email };
    if (name === '@/lib/auth-helpers') return { requireTabAccess: async (): Promise<null> => null };
    return assert.fail(`the journal route imports ${name}, which this stand-in does not hand it`);
  };
  const js = ts.transpileModule(code(JOURNAL_ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: { GET?: () => Promise<{ status: number; body: Row }> } = {};
  new Function('require', 'exports', js)(hand, exported);
  const answer = await (exported.GET ?? assert.fail('the journal route exports no GET'))();
  // Through JSON, as the wire carries it: what cannot be sent is not there to be read.
  return { status: answer.status, body: JSON.parse(JSON.stringify(answer.body)) as Row };
}
/** A row the route sent, as the status reads one — the two columns checked for what they must hold, the row handed over whole. */
function asSent(row: Row): StatusFacts {
  assert.equal(typeof row.is_reversal, 'boolean', 'the route sends is_reversal');
  assert.ok(row.reversed_by_entry_id === null || typeof row.reversed_by_entry_id === 'string', 'the route sends reversed_by_entry_id — an id, or null');
  return row as StatusFacts;
}

test('S2 THE WIRE (the journal route RUN on a stand-in prisma) — the rows it sends, handed to the status as sent: the entry that counts reads Active, the move a reversal answers reads Reversed, its reversal reads Reversal — by the one name the route sends', async () => {
  const answer = await journalAsSent();
  assert.equal(answer.status, 200);
  const sent = answer.body.entries as Row[];
  assert.deepEqual(sent.map((row) => row.id).sort(), [LIVE, MOVE, REVERSAL].sort(), 'the caller’s journal, and no other user’s');
  const row = (id: string): Row => sent.find((r) => r.id === id) ?? assert.fail(`the route sent no ${id}`);

  // The name on the wire is the name the status reads — and the name it used to read is not on the wire at all.
  for (const r of sent) {
    assert.ok('reversed_by_entry_id' in r, `${String(r.id)}: reversed_by_entry_id is sent`);
    assert.ok(!('reversed_by_transaction_id' in r), `${String(r.id)}: reversed_by_transaction_id is not`);
  }
  assert.equal(row(MOVE).reversed_by_entry_id, REVERSAL);

  assert.equal(getDerivedStatus(asSent(row(LIVE))), 'Active');
  assert.equal(getDerivedStatus(asSent(row(MOVE))), 'Reversed', 'a move a reversal answers — the entry an undo leaves behind');
  assert.equal(getDerivedStatus(asSent(row(REVERSAL))), 'Reversal');
});

// ── S3 THE LINE ──────────────────────────────────────────────────────────────

test('S3 THE LINE — this step’s own lines: the status as it stands, whole — it reads reversed_by_entry_id and no reversed_by_transaction_id; one place says Reversed; the row type carries the wire’s name', () => {
  const engine = code(ENGINE);
  const status = functionBody(engine, 'getDerivedStatus') ?? assert.fail('the panel exports no getDerivedStatus');
  assert.equal(status, [
    'export function getDerivedStatus(txn: { is_reversal: boolean; reversed_by_entry_id: string | null }): string {',
    '  if (txn.is_reversal) return \'Reversal\';',
    '  if (txn.reversed_by_entry_id) return \'Reversed\';',
    '  return \'Active\';',
    '}',
  ].join('\n'));
  assert.doesNotMatch(status, /reversed_by_transaction_id/);
  assert.equal(count(engine, 'return \'Reversed\''), 1, 'one place says an entry is Reversed');
  assert.equal(count(engine, '  reversed_by_entry_id: string | null;\n'), 1, 'the row type carries the name the route sends');
});
