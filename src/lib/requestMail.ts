import { sendTransactionalEmail } from '@/lib/email';
import type { RenderedEmail } from '@/lib/auth/welcomeEmail';
import type { MailSendResult } from '@/lib/auth/verification';
import { proposalRowsOf, type ProposalInput } from '@/lib/crm/crm';
import { dealWords } from '@/lib/frontServices';
import { keptAnswers } from '@/lib/frontRequests';
import type { Sender } from '@/lib/lapseMail';
import { FRONT_NEEDS, type FrontNeed } from '@/lib/proposalNeeds';
import { rateLimit } from '@/lib/rateLimit';

/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE LETTER TO THE OWNER when a request is in: a new one, a changed one that took
 * another's place, or a card saved to one. On src/lib/lapseMail.ts's model. Both public routes send it (src/app/api/proposals/route.ts and
 * its add/route.ts), after the write it tells of, and a request from the older form is told too.
 *
 * IT GOES TO SERVICES_EMAIL AND TO NO OTHER ADDRESS: the address of the services since SERVICE-PAY-02 (Alex, design canvas, 2026-12-29).
 * It went to OWNER_EMAIL until then, which is the owner's sign-in address, and is not read here any more: with SERVICES_EMAIL unset
 * no letter goes, and the log says so. The visitor's address is only its reply-to, so this letter makes no mail to an address a stranger
 * typed; the one that does, I got your request, is src/lib/orders/orderMail.ts's, under a limit of its own.
 *
 * WHAT IT SAYS IS WHAT THE CRM SAYS: its answers are proposalRowsOf's (src/lib/crm/crm.ts), each under its question's words; and over them
 * the deal in one line, from the same answers. Every value is escaped in the html, and the subject is one line.
 *
 * ONE ATTEMPT, five seconds at the most, thirty an hour for the whole site (rateLimit under request-mail), so that a flood of requests
 * cannot use up the mail that sign-ups need. A letter that is not sent is DECLARED, logged with the error's class and the request's id,
 * and never thrown: the request is kept, and it stands in the CRM.
 */

/** A request as the CRM reads one kept since its answers have a column: the older form's own columns are null. */
export type RequestTold = Pick<ProposalInput, 'id' | 'created_at' | 'name' | 'email' | 'business' | 'need' | 'referral_source' | 'answers'>;

/** A card saved to it, and what was agreed to: the sentence, and the day of the terms. */
export interface CardTold {
  readonly brand: string;
  readonly last4: string;
  readonly charge: string;
  readonly terms: string;
}

export interface RequestMail {
  readonly request: RequestTold;
  /** It took the place of the one before it, whose order is shut. */
  readonly changed?: boolean;
  readonly card?: CardTold;
}

export class RequestMailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RequestMailError';
  }
}

/** At the most: how long the letter may take, and how many go out in an hour. */
export const LETTER_WAIT_MS = 5000;
export const LETTERS_AN_HOUR = 30;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WRAP_OPEN = '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#1f1b2e;max-width:560px">';
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const isFront = (need: string): need is FrontNeed => (FRONT_NEEDS as readonly string[]).includes(need);

export function requestEmail({ request, changed, card }: RequestMail): RenderedEmail {
  const [row] = proposalRowsOf([{
    ...request, modules: null, start_window: null, budget_range: null, current_stack: null, hard_deadline: null, deadline_driver: null, links: null, team_size: null, notes_from_them: null,
  }]);
  const head = card !== undefined ? 'Card saved' : changed ? 'Changed request' : 'New request';
  const lines = [
    ...(isFront(row.need) ? [dealWords(row.need, keptAnswers(row.id, request.answers))] : []),
    ...(card === undefined ? [] : ['Nothing is charged. It waits for your approval.']),
    ...(changed ? ['It takes the place of the one they sent before.'] : []),
  ];
  const facts: readonly (readonly [string, string])[] = [
    ['Name', row.name],
    ['Email', row.email],
    ...(row.business === null ? [] : [['Business', row.business] as const]),
    ...(card === undefined ? [] : [['Card', `${card.brand}, ending ${card.last4}`] as const, ['They agreed to', card.charge] as const, ['The terms of', card.terms] as const]),
    ...(row.answers ?? []).map(({ question, answer }) => [question, answer] as const),
    ...(row.referral_source === null ? [] : [['Heard from', row.referral_source] as const]),
  ];
  const reply = `Reply to this letter and it goes to ${row.email}.`;
  const subject = oneLine(`${head}: ${row.need_words}, ${row.name}`);
  const text = [subject, ...lines, ...facts.map(([asked, answer]) => `${asked}\n${answer}`), reply].join('\n\n');
  const html = [
    WRAP_OPEN,
    `<p><strong>${esc(subject)}</strong></p>`,
    ...lines.map((line) => `<p>${esc(line)}</p>`),
    ...facts.map(([asked, answer]) => `<p><strong>${esc(asked)}</strong><br>${esc(answer).replace(/\r?\n/g, '<br>')}</p>`),
    `<p>${esc(reply)}</p>`,
    '</div>',
  ].join('');
  return { subject, html, text };
}

export async function sendRequestMail(
  mail: RequestMail,
  send: Sender = sendTransactionalEmail,
  log: (message: string, detail: Record<string, unknown>) => void = console.error,
  wait: number = LETTER_WAIT_MS,
): Promise<MailSendResult> {
  let clock: ReturnType<typeof setTimeout> | undefined;
  try {
    const owner = process.env.SERVICES_EMAIL;
    if (!owner) throw new RequestMailError('SERVICES_EMAIL is not configured');
    const { subject, html, text } = requestEmail(mail);
    const letter = async () => {
      await rateLimit('request-mail', { limit: LETTERS_AN_HOUR, windowSeconds: 3600 });
      return send({ to: owner, subject, html, text, replyTo: mail.request.email });
    };
    const late = new Promise<never>((_, reject) => {
      clock = setTimeout(() => reject(new RequestMailError(`no answer in ${wait} ms`)), wait);
    });
    const { id } = await Promise.race([letter(), late]);
    return { sent: true, id };
  } catch (err) {
    const errorClass = err instanceof Error ? err.name : 'UnknownError';
    const message = err instanceof Error ? err.message : String(err);
    // Declared, not swallowed: the class and the words reach the log, with the request they are about. The request stands.
    log('[proposals] the letter to the owner was NOT sent — the request stands:', { errorClass, message, request: mail.request.id });
    return { sent: false, error: errorClass };
  } finally {
    clearTimeout(clock);
  }
}
