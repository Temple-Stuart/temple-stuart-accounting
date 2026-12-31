/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — THE SENDER OF AN ORDER'S LETTERS, on src/lib/requestMail.ts's model. Their words are
 * src/lib/orders/orderWords.ts's; here a letter is greeted, closed, drawn as text and html, and sent.
 *
 * TWO READERS. A client, at the address their request was sent from, with SERVICES_EMAIL as its reply-to; and the owner, at SERVICES_EMAIL.
 * SERVICES_EMAIL is the address of the services, and OWNER_EMAIL, the owner's sign-in address, is not read. Where a name a letter
 * needs is not set, that letter does not go, and the log names it.
 *
 * WHAT A STRANGER TYPED IS NEVER REPEATED TO A CLIENT, but for a name's first word, and that only where it is letters: a name can hold
 * a web address, and these are signed Alex. Every value is escaped in the html, and a subject is one line.
 *
 * I GOT YOUR REQUEST is a visitor's doing and not the owner's, so it has a limit of its own (rateLimit under client-mail, thirty an hour for
 * the whole site), and the caller sends it once for a request.
 *
 * ONE ATTEMPT, five seconds at the most. A letter that is not sent is DECLARED, logged with its error's class and the order's id, and never
 * thrown: what it tells of is kept already, and what is handed back says that it did not go out.
 */

import type { MailSendResult } from '@/lib/auth/verification';
import type { RenderedEmail } from '@/lib/auth/welcomeEmail';
import { sendTransactionalEmail, type TransactionalEmailInput } from '@/lib/email';
import { frontService } from '@/lib/frontServices';
import type { Sender } from '@/lib/lapseMail';
import type { FrontNeed } from '@/lib/proposalNeeds';
import { rateLimit } from '@/lib/rateLimit';
import { LETTER_WAIT_MS } from '@/lib/requestMail';
import { SERVICE_TERMS_PATH } from '@/lib/serviceTerms';
import { newsLetter, requestLetter, type CardNamed, type Letter, type OrderNews, type Sums } from './orderWords';
import { OrderError } from './orders';

/** I got your request, at the most in an hour. */
export const CLIENT_LETTERS_AN_HOUR = 30;

/** Who a letter goes to: the order it is about, and its request's name and email. */
export interface Client {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

/** What a test hands in: the sender, the log, and how long a letter may take. */
export interface Ways {
  readonly send?: Sender;
  readonly log?: (message: string, detail: Record<string, unknown>) => void;
  readonly wait?: number;
}

/** Whether the app has every name it needs to send mail about services. */
export const mailIsSet = (): boolean => [process.env.SERVICES_EMAIL, process.env.RESEND_API_KEY, process.env.EMAIL_FROM].every(Boolean);

function servicesAddress(): string {
  const address = process.env.SERVICES_EMAIL;
  if (!address) throw new OrderError('SERVICES_EMAIL is not configured');
  return address;
}
/** A page of this site by its whole address, from the deployment's own origin. */
function pageAt(path: string): string {
  const origin = process.env.NEXT_PUBLIC_APP_URL;
  if (!origin) throw new OrderError('NEXT_PUBLIC_APP_URL is not configured');
  return `${origin.replace(/\/+$/, '')}${path}`;
}

// ── A LETTER, DRAWN ──────────────────────────────────────────────────────────

/** A name's first word, where it is letters alone, an apostrophe and a hyphen among them, and thirty characters at the most. */
export function greetingOf(name: string): string {
  const [first] = name.trim().split(/\s+/);
  return first.length <= 30 && /^\p{L}[\p{L}\p{M}]*(?:['’-]\p{L}[\p{L}\p{M}]*)*$/u.test(first) ? `Hi ${first},` : 'Hi,';
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WRAP_OPEN = '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#1f1b2e;max-width:560px">';

function drawn({ subject, paragraphs }: Letter): RenderedEmail {
  return {
    subject: subject.replace(/\s+/g, ' ').trim(),
    text: paragraphs.map(({ words, link }) => [words, link].filter((part) => part).join(' ')).join('\n\n'),
    html: [
      WRAP_OPEN,
      ...paragraphs.map(({ words, link }) => `<p>${[esc(words), ...(link === undefined ? [] : [`<a href="${esc(link)}">${esc(link)}</a>`])].filter((part) => part).join(' ')}</p>`),
      '</div>',
    ].join(''),
  };
}

// ── A LETTER, SENT ───────────────────────────────────────────────────────────

async function sent(to: 'client' | 'owner', order: string, letter: () => Promise<TransactionalEmailInput>, ways: Ways): Promise<MailSendResult> {
  const { send = sendTransactionalEmail, log = console.error, wait = LETTER_WAIT_MS } = ways;
  let clock: ReturnType<typeof setTimeout> | undefined;
  let over = false;
  try {
    const late = new Promise<never>((_, reject) => {
      clock = setTimeout(() => { over = true; reject(new OrderError(`no answer in ${wait} ms`)); }, wait);
    });
    const going = async () => {
      const input = await letter();
      // It was said not to have gone, so it does not go now.
      if (over) throw new OrderError('not made in time');
      return send(input);
    };
    const { id } = await Promise.race([going(), late]);
    return { sent: true, id };
  } catch (err) {
    const errorClass = err instanceof Error ? err.name : 'UnknownError';
    const message = err instanceof Error ? err.message : String(err);
    // Declared, not swallowed: the class and the words reach the log, with the order they are about. What it tells of stands.
    log(`[orders] a letter to the ${to} was NOT sent — what it tells of stands:`, { errorClass, message, order });
    return { sent: false, error: errorClass };
  } finally {
    clearTimeout(clock);
  }
}

/** A LETTER TO A CLIENT. It is made in the sender's own time, so that one that cannot be made is declared like one that cannot be sent. */
export async function emailClient(client: Client, letter: () => Letter | Promise<Letter>, ways: Ways = {}): Promise<MailSendResult> {
  return sent('client', client.id, async () => {
    const replyTo = servicesAddress();
    const { subject, paragraphs } = await letter();
    return { to: client.email, replyTo, ...drawn({ subject, paragraphs: [{ words: greetingOf(client.name) }, ...paragraphs, { words: 'Alex' }] }) };
  }, ways);
}

/** I GOT YOUR REQUEST: a card was saved with it. */
export async function emailRequest(client: Client, { need, sums, card }: { readonly need: FrontNeed; readonly sums: Sums; readonly card: CardNamed }, ways: Ways = {}): Promise<MailSendResult> {
  return emailClient(client, async () => {
    const letter = requestLetter({ need, sums, card, terms: pageAt(`${SERVICE_TERMS_PATH}#${frontService(need).terms}`) });
    await rateLimit('client-mail', { limit: CLIENT_LETTERS_AN_HOUR, windowSeconds: 3600 });
    return letter;
  }, ways);
}

/** A LETTER TO THE OWNER, of Stripe's own news. It closes with the address of the CRM. */
export async function emailOwner(news: OrderNews, clientEmailed: boolean, ways: Ways = {}): Promise<MailSendResult> {
  return sent('owner', news.order.id, async () => {
    const to = servicesAddress();
    const { subject, paragraphs } = newsLetter(news, clientEmailed);
    return { to, ...drawn({ subject, paragraphs: [...paragraphs, { words: '', link: pageAt('/crm') }] }) };
  }, ways);
}
