/**
 * linkShares — ONE POSTING, SHARED ACROSS TIME ROWS: THE RULES AND THEIR WORDS (SPLIT-01, Alex, 2026-12-08).
 *
 * A link is the WHOLE posting (share_cents NULL), as every link before SPLIT-01 was, or a SHARE of it in cents on a Time
 * row — a routine's occurrence or its line's (SHARE_KINDS). The migration 20261208150000_split_01_link_shares holds the
 * rule in the database: a whole link stands alone; a share is above zero, sits on a Time row alone, one per posting per
 * occurrence; and the shares never pass the posting's one debit line — a trigger that locks the posting's row before it
 * reads, its every message tagged LINK_SHARES_TAG. This leaf says the same before the database has to refuse it:
 *
 *   · readShareCents — the links POST's shareCents: absent or null is a whole link, on any kind, as before; a whole
 *     number of cents above zero is a share, on a Time row alone; anything else is refused by its words.
 *   · linkRefusalOf — what the posting already holds against the link asked for: a whole link onto a whole link or onto
 *     shares; a share onto a whole link, a second share on one row, a posting without one debit line, shares past the
 *     posting — each refused by its words, in that order; null when the link may be written.
 *   · isLinkRace — the database refusing a write because another beat it to the posting (the trigger's tag, or a unique
 *     index's P2002): the route says LINK_CHANGED_WORDS and writes nothing.
 *   · the words the DELETE says when the posting alone is named and it holds several shares (sharedUnlinkWords).
 *   · unlinkQuery (SPLIT-02, 2026-12-08) — the DELETE's query: the posting, then the row it is unlinked from, so every
 *     unlink names its row and a shared posting loses that row's share alone.
 *   · heldSharesOf, openToShare and SHARES_ASK_WORDS (SPLIT-04, 2026-12-09) — the shares a posting already holds, as a
 *     candidate carries them; whether a posting is still open to share; the words a shares ask is refused by.
 *
 * A link's amount is postingAmount.ts linkAmountCentsOf and the posting's whole its amountCentsOf — read here, never
 * restated. Pure: no Prisma, no fetch, no React.
 */
import { formatCents } from '@/lib/budget/format';
import { amountCentsOf, type PostingLines } from '@/lib/calendar/postingAmount';

/** The kinds a share sits on — a Time row: a routine's occurrence, or its line's (the migration's planned_item_links_share_on_time_rows). */
export const SHARE_KINDS = ['routine', 'routine_line'] as const;

/** The tag every message of the migration's trigger starts with — the one writing route recognises it (isLinkRace). */
export const LINK_SHARES_TAG = 'LINK_SHARES';

export const SHARE_INPUT_WORDS = 'shareCents must be a whole number of cents above zero.';
export const SHARE_KIND_WORDS = 'Only a Time row — a routine’s occurrence or its line’s — takes a share of a posting.';
export const LINKED_WHOLE_WORDS = 'That posting is already linked to another item. A posting is linked whole to one item, or shared across Time rows — unlink it there first.';
export const SHARE_OF_WHOLE_WORDS = 'That posting is linked whole to another item — unlink it there to share it.';
export const SAME_ROW_SHARE_WORDS = 'This row already holds a share of that posting — unlink it to change the share.';
export const LINK_CHANGED_WORDS = 'That posting’s links changed while this was saved — read them again.';

const rowsWords = (rows: number): string => `${rows} row${rows === 1 ? '' : 's'}`;

/** A whole link asked of a posting that is shared. */
export const sharedWholeWords = (rows: number): string => `That posting is shared across ${rowsWords(rows)} — unlink its shares to link it whole.`;

/** A share asked of a posting that does not have exactly one debit line. */
export const debitLinesWords = (debits: number): string =>
  `That posting has ${debits} debit line${debits === 1 ? '' : 's'} — only a posting with one is shared.`;

/** A share that would take the shares past the posting — the share, what is left of the posting, and the posting, in dollars. */
export const shareOverWords = (shareCents: number, leftCents: number, wholeCents: number): string =>
  `That share is ${formatCents(shareCents)}; ${formatCents(leftCents)} of the posting’s ${formatCents(wholeCents)} is left to share.`;

/** An unlink that names the posting alone while it is shared. */
export const sharedUnlinkWords = (rows: number): string => `That posting is shared across ${rowsWords(rows)} — name the row whose share to unlink.`;

/** The POST's shareCents, read: a whole link (cents null), a share in cents, or the words it is refused by. */
export type ShareRead = { readonly ok: true; readonly cents: number | null } | { readonly ok: false; readonly words: string };

const isShareKind = (kind: string): boolean => (SHARE_KINDS as readonly string[]).includes(kind);

/** Absent or null → a whole link, on any kind, as before; a safe whole number of cents above zero → a share, on a Time row alone. */
export function readShareCents(input: unknown, kind: string): ShareRead {
  if (input === undefined || input === null) return { ok: true, cents: null };
  if (typeof input !== 'number' || !Number.isSafeInteger(input) || input <= 0) return { ok: false, words: SHARE_INPUT_WORDS };
  if (!isShareKind(kind)) return { ok: false, words: SHARE_KIND_WORDS };
  return { ok: true, cents: input };
}

/** A link the posting already holds, as the POST reads it (user-scoped). */
export interface HeldLink {
  readonly target_kind: string;
  readonly target_id: string;
  readonly target_instant: Date | null;
  readonly share_cents: bigint | null;
}

/** Where a link sits, as a refusal names it. */
export interface LinkedTo {
  readonly kind: string;
  readonly id: string;
  readonly instant: string | null;
}

/** The link asked for: what the posting holds, the share asked (null for a whole link), the item, and the posting's lines. */
export interface LinkAsked {
  readonly held: readonly HeldLink[];
  readonly shareCents: number | null;
  readonly target: { readonly kind: string; readonly id: string; readonly instant: Date | null };
  readonly posting: PostingLines;
}

export interface LinkRefusal {
  readonly words: string;
  readonly linkedTo: LinkedTo | null;
}

const linkedToOf = (l: HeldLink): LinkedTo => ({ kind: l.target_kind, id: l.target_id, instant: l.target_instant === null ? null : l.target_instant.toISOString() });

const sameInstant = (a: Date | null, b: Date | null): boolean => (a === null || b === null ? a === b : a.getTime() === b.getTime());

/**
 * What the posting already holds, against the link asked for — null when it may be written. A whole link: refused while the
 * posting is linked whole (where that link sits named) or shared. A share: refused while the posting is linked whole (where
 * named); while this occurrence already holds a share of it; while the posting has no single debit line to share; while
 * the shares held and this one would pass the posting. The shares held are summed from the ones that are set.
 */
export function linkRefusalOf(asked: LinkAsked): LinkRefusal | null {
  const { held, shareCents, target, posting } = asked;
  const whole = held.find((l) => l.share_cents === null);
  const shares = held.flatMap((l) => (l.share_cents === null ? [] : [{ link: l, cents: l.share_cents }]));
  if (shareCents === null) {
    if (whole !== undefined) return { words: LINKED_WHOLE_WORDS, linkedTo: linkedToOf(whole) };
    if (shares.length > 0) return { words: sharedWholeWords(shares.length), linkedTo: null };
    return null;
  }
  if (whole !== undefined) return { words: SHARE_OF_WHOLE_WORDS, linkedTo: linkedToOf(whole) };
  if (shares.some((s) => s.link.target_kind === target.kind && s.link.target_id === target.id && sameInstant(s.link.target_instant, target.instant))) {
    return { words: SAME_ROW_SHARE_WORDS, linkedTo: null };
  }
  const debits = posting.ledger_entries.filter((l) => l.entry_type === 'D').length;
  const wholeCents = amountCentsOf(posting);
  if (debits !== 1 || wholeCents === null) return { words: debitLinesWords(debits), linkedTo: null };
  const sharedCents = shares.reduce((sum, s) => sum + Number(s.cents), 0);
  if (sharedCents + shareCents > wholeCents) return { words: shareOverWords(shareCents, wholeCents - sharedCents, wholeCents), linkedTo: null };
  return null;
}

/**
 * Is this error the database refusing a link write because another beat it to the posting? The migration's trigger raises
 * with LINK_SHARES_TAG — looked for in the error's message and, for a client error that carries one, its meta, where the
 * driver puts the database's own words (planVendor.ts isGrainRefusal's reading) — and a partial unique index answers P2002.
 */
export function isLinkRace(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const meta = (error as { meta?: unknown }).meta;
  if (error.message.includes(LINK_SHARES_TAG) || (meta !== undefined && JSON.stringify(meta).includes(LINK_SHARES_TAG))) return true;
  return (error as { code?: unknown }).code === 'P2002';
}

/**
 * SPLIT-02 (Alex, 2026-12-08): the DELETE's query. A shared posting is unlinked one row at a time, so every unlink names its row:
 * the posting, then the item's kind, id and instant — the instant left out for a kind that carries none — in that order. The route's
 * DELETE reads the item by them (src/app/api/calendar/links/route.ts :298–:301) and takes that row's link alone.
 */
export const unlinkQuery = (journalEntryId: string, item: { readonly kind: string; readonly id: string; readonly instant: string | null }): string => {
  const q = new URLSearchParams({ journalEntryId, kind: item.kind, id: item.id });
  if (item.instant !== null) q.set('instant', item.instant);
  return q.toString();
};

/**
 * SPLIT-04 (Alex, 2026-12-09): A CHARGE SPLIT PART-WAY COMES BACK FOR WHAT IS LEFT. A Time row's link list asks the links GET for
 * its candidates with shares=1 (a routine's occurrence or its line's — SHARE_KINDS); the GET then offers, beside the postings no link
 * holds, a posting held by shares on other rows while they come to less than its whole — never one linked whole, never one this row
 * already holds a share of — each candidate carrying the shares its posting holds. Pure, as this leaf is.
 */
/** A share a posting holds, as a candidate carries it: the row it sits on — kind, id and instant, as the GET and the POST name a row — and its cents. */
export interface HeldShare { readonly kind: string; readonly id: string; readonly instant: string | null; readonly cents: number }

/** Each link as a HeldShare, in the order given — its instant as ISO text, or null. A whole link among them is thrown by name: the GET's where offers no posting linked whole, so it cannot be. */
export function heldSharesOf(links: readonly HeldLink[]): HeldShare[] {
  return links.map((l) => {
    if (l.share_cents === null) throw new Error(`heldSharesOf: the link of ${l.target_kind} ${l.target_id} is whole — the links GET offers no posting linked whole, so a candidate never holds one`);
    return { kind: l.target_kind, id: l.target_id, instant: l.target_instant === null ? null : l.target_instant.toISOString(), cents: Number(l.share_cents) };
  });
}

/** Is the posting still open to share? True when it holds no link; else while the shares it holds (heldSharesOf) come to less than its whole (amountCentsOf). A posting holding shares whose whole cannot be read is thrown by name — SPLIT-01's trigger shares a posting with one debit line alone. */
export function openToShare(posting: PostingLines, links: readonly HeldLink[]): boolean {
  if (links.length === 0) return true;
  const shared = heldSharesOf(links).reduce((sum, s) => sum + s.cents, 0);
  const whole = amountCentsOf(posting);
  if (whole === null) throw new Error(`openToShare: a posting holding ${links.length} share${links.length === 1 ? '' : 's'} has no whole that reads — SPLIT-01's trigger shares a posting with one debit line alone`);
  return shared < whole;
}

/** The links GET's refusal of a shares ask it cannot answer: `shares` other than 1, or without near, or on a kind that takes no share. */
export const SHARES_ASK_WORDS = 'shares=1 asks for a Time row’s candidates near its day — a routine’s occurrence or its line’s.';
