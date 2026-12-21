/**
 * STOPPAGE-01 (Alex, 2026-12-21) — A TYPE'S WHATSAPP GROUP LINK: THE ONE RULE.
 *
 * A TYPE (a sub-account — src/lib/coa/subAccounts.ts) may hold one WhatsApp group's invite link. Its owner sets it on the Chart of
 * accounts, on the TYPE's row (src/components/bookkeeping/COAManagementTable.tsx AccountTypes), through the sub-accounts route's PATCH
 * (src/app/api/chart-of-accounts/sub-accounts/route.ts), and every Join me card of that TYPE shows it to everyone, as a button beside
 * the join button (src/components/trip/LivePlaces.tsx). PURE: no prisma, nothing of next, no react, no clock.
 *
 *   whatsappLinkOf(raw)   absent, null, or empty once trimmed → { ok: true, link: null }: the link removed. Else the trimmed text must
 *                         be https://chat.whatsapp.com/ and the group's code — 8 to 40 letters and digits, nothing after it — and at most
 *                         WHATSAPP_LINK_MAX characters long: { ok: true, link }, the trimmed text as typed; else { ok: false, message },
 *                         the refusal in words. Nothing is rewritten, cut or filled in: no scheme added, nothing after the code dropped,
 *                         no letter's case changed.
 *   whatsappMoveOf(before, after)   what a write did — 'set', 'changed' or 'removed' — or null when the two are the same.
 *
 * The shape is the migration's CHECK too (prisma/migrations/20261221170000_stoppage_01_type_whatsapp_link/migration.sql,
 * chart_of_sub_accounts_whatsapp_group_link_shape): WHATSAPP_LINK_SOURCE is its pattern, letter for letter.
 */

/** chart_of_sub_accounts.whatsapp_group_link is VarChar(100). */
export const WHATSAPP_LINK_MAX = 100;

/** The link's one shape — the migration's CHECK's pattern, letter for letter. */
export const WHATSAPP_LINK_SOURCE = '^https://chat\\.whatsapp\\.com/[A-Za-z0-9]{8,40}$';
const WHATSAPP_LINK = new RegExp(WHATSAPP_LINK_SOURCE);

/** A link refused, in words — said beside the box. */
export const WHATSAPP_LINK_REFUSED = "paste the group's invite link: https://chat.whatsapp.com/ and its code, nothing after it";

export type WhatsappLinkRead = { readonly ok: true; readonly link: string | null } | { readonly ok: false; readonly message: string };

/** A typed link, read by the one rule: removed, kept as typed (trimmed), or refused in words. */
export function whatsappLinkOf(raw: unknown): WhatsappLinkRead {
  if (raw === undefined || raw === null) return { ok: true, link: null };
  if (typeof raw !== 'string') return { ok: false, message: WHATSAPP_LINK_REFUSED };
  const link = raw.trim();
  if (link === '') return { ok: true, link: null };
  if (link.length > WHATSAPP_LINK_MAX || !WHATSAPP_LINK.test(link)) return { ok: false, message: WHATSAPP_LINK_REFUSED };
  return { ok: true, link };
}

/** What a write of the link did: set (none held before), changed (another held before), removed (none held after) — or null: the same. */
export type WhatsappMove = 'set' | 'changed' | 'removed';
export function whatsappMoveOf(before: string | null, after: string | null): WhatsappMove | null {
  if (before === after) return null;
  if (after === null) return 'removed';
  return before === null ? 'set' : 'changed';
}

/** The audit row's description: the TYPE's code as the chart renders it (src/lib/coa/scheme.ts renderCode), then what was done. */
export const whatsappAuditWords = (rendered: string, move: WhatsappMove): string => `${rendered} WhatsApp group link ${move}`;

/** Every word the Chart of accounts' box on a TYPE's row says (COAManagementTable.tsx AccountTypes) — none is typed there. */
export const WHATSAPP_BOX_WORDS = {
  /** A TYPE with no link: what opens the box. */
  add: '+ WhatsApp group link',
  /** A TYPE with one: its word, the link shown short, its mark for a new tab — then what opens the box. */
  held: 'WhatsApp group',
  shown: 'chat.whatsapp.com/…',
  out: '↗',
  change: 'change',
  /** The box: its name for a screen reader, its hint, its two buttons. */
  box: 'WhatsApp group link',
  hint: 'https://chat.whatsapp.com/…',
  save: 'Save',
  saving: 'Saving…',
  cancel: 'Cancel',
  /** After a save, said on the row. */
  saved: 'WhatsApp link saved',
  removed: 'WhatsApp link removed',
  /** A save that failed with no words of the route's own (then its status follows), and an answer that came back without the link. */
  failed: 'Failed to save the WhatsApp link',
  unread: 'the type came back without its WhatsApp link',
} as const;
